const router = require('express').Router();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { query, withTx } = require('../db/pool');
const { requireAuth, ADMIN_ROLES } = require('../middleware/auth');
const { HttpError } = require('../middleware/error');
const { writeAudit } = require('../services/audit');

const privateRoot = path.resolve(process.env.PRIVATE_UPLOAD_DIR || './private-uploads');
const privateDir = path.join(privateRoot, 'payment-proofs');
fs.mkdirSync(privateDir, { recursive: true });
const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
const upload = multer({
  dest: privateDir,
  limits: { fileSize: Number(process.env.MAX_PAYMENT_PROOF_MB || 8) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, allowedMime.has(file.mimetype)),
});

function number(value) {
  return Number(value || 0);
}

async function pricePlan(plan, userId, billingPeriod = 'monthly', db = query) {
  if (!['monthly', 'yearly'].includes(billingPeriod)) throw new HttpError(400, 'Invalid billing period');
  const originalPrice = billingPeriod === 'yearly' && number(plan.price_yearly) > 0
    ? number(plan.price_yearly)
    : number(plan.price_monthly);
  const firstSubscription = !(await db(
    `select 1 from subscriptions where user_id=$1 and plan_id=$2
     union all select 1 from subscription_payments where user_id=$1 and plan_id=$2 and status='approved' limit 1`,
    [userId, plan.id],
  )).rows[0];
  const { rows } = await db(
    `select * from subscription_discounts
     where plan_id=$1 and active=true
       and (start_date is null or start_date <= current_date)
       and (end_date is null or end_date >= current_date)
       and (new_users_only=false or $2=true)
       and (first_year_only=false or $2=true)
     order by created_at desc limit 1`,
    [plan.id, firstSubscription],
  );
  const discount = rows[0];
  let discountAmount = 0;
  if (discount) {
    discountAmount = discount.discount_type === 'percentage'
      ? originalPrice * Math.min(100, Math.max(0, number(discount.discount_value))) / 100
      : Math.min(originalPrice, Math.max(0, number(discount.discount_value)));
  }
  discountAmount = Math.round(discountAmount * 100) / 100;
  return {
    original_price: originalPrice,
    discount_amount: discountAmount,
    final_amount: Math.max(0, originalPrice - discountAmount),
    discount: discount ? {
      id: discount.id,
      label: discount.promotional_label,
      type: discount.discount_type,
      value: number(discount.discount_value),
    } : null,
  };
}

router.get('/plans', async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const { rows } = await query(
      `select p.*, coalesce(jsonb_agg(jsonb_build_object(
        'key', f.feature_key, 'value', f.feature_value, 'enabled', f.enabled
      )) filter (where f.id is not null), '[]'::jsonb) as configured_features
       from subscription_plans p
       left join subscription_plan_features f on f.plan_id=p.id
       where p.active=true group by p.id order by p.sort_order, p.price_monthly`,
    );
    const data = [];
    for (const plan of rows) {
      data.push({
        ...plan,
        quote: userId ? await pricePlan(plan, userId, String(req.query.billing_period || 'monthly')) : null,
      });
    }
    res.json({ ok: true, data });
  } catch (error) { next(error); }
});

router.use(requireAuth);

router.get('/me', async (req, res, next) => {
  try {
    const { rows } = await query(
      `select s.*, p.code as plan_code, p.name as plan_name, p.daily_scan_limit,
              p.amis_full_access, p.amis_export,
              greatest(0, ceil(extract(epoch from (s.ends_at-now()))/86400))::int as remaining_days
       from subscriptions s join subscription_plans p on p.id=s.plan_id
       where s.user_id=$1 and s.status='active' and (s.ends_at is null or s.ends_at>now())
       order by s.started_at desc limit 1`,
      [req.user.id],
    );
    const active = rows[0] || (await query(`select null::uuid as id, p.code as plan_code, p.name as plan_name,
      p.daily_scan_limit,p.amis_full_access,p.amis_export,null::int as remaining_days
      from subscription_plans p where p.code='free' limit 1`)).rows[0];
    const used = number((await query(
      `select count(*) from ai_usage_records where user_id=$1 and usage_date=current_date and usage_type='scan'
       and status in ('pending','success')`,
      [req.user.id],
    )).rows[0]?.count);
    const limit = active?.daily_scan_limit == null ? null : number(active.daily_scan_limit);
    res.json({
      ok: true,
      data: active,
      entitlement: {
        ai_scans_used: used,
        ai_scans_limit: limit,
        ai_scans_remaining: limit == null ? null : Math.max(0, limit - used),
      },
    });
  } catch (error) { next(error); }
});

router.get('/payment-methods', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `select id,name,method_type,account_title,account_number,iban,bank_name,branch_name,
              instructions,qr_code_url,display_order from payment_methods
       where active=true order by display_order,name`,
    );
    res.json({ ok: true, data: rows });
  } catch (error) { next(error); }
});

router.post('/quote', async (req, res, next) => {
  try {
    const plan = (await query('select * from subscription_plans where id=$1 and active=true', [req.body.plan_id])).rows[0];
    if (!plan) throw new HttpError(404, 'Plan not found');
    const quote = await pricePlan(plan, req.user.id, req.body.billing_period || 'monthly');
    res.json({ ok: true, data: { plan, ...quote } });
  } catch (error) { next(error); }
});

router.post('/payments', upload.single('screenshot'), async (req, res, next) => {
  try {
    if (!req.file) throw new HttpError(400, 'A JPEG, PNG, or WebP payment screenshot is required');
    const plan = (await query('select * from subscription_plans where id=$1 and active=true', [req.body.plan_id])).rows[0];
    if (!plan || plan.code === 'free') throw new HttpError(400, 'Select a paid subscription plan');
    const method = (await query('select * from payment_methods where id=$1 and active=true', [req.body.payment_method_id])).rows[0];
    if (!method) throw new HttpError(400, 'Payment method is unavailable');
    const required = ['transaction_ref', 'sender_account_name', 'sender_account_number', 'paid_amount', 'payment_date'];
    for (const field of required) if (!String(req.body[field] || '').trim()) throw new HttpError(400, `${field.replaceAll('_', ' ')} is required`);
    const quote = await pricePlan(plan, req.user.id, req.body.billing_period || 'monthly');
    const paid = number(req.body.paid_amount);
    if (paid <= 0) throw new HttpError(400, 'Paid amount must be greater than zero');
    const checksum = crypto.createHash('sha256').update(fs.readFileSync(req.file.path)).digest('hex');
    const duplicate = (await query(
      `select id from subscription_payments where transaction_ref=$1 and status not in ('rejected','cancelled','expired') limit 1`,
      [String(req.body.transaction_ref).trim()],
    )).rows[0];
    if (duplicate) throw new HttpError(409, 'This transaction ID has already been submitted');
    const { rows } = await query(
      `insert into subscription_payments
       (user_id,plan_id,payment_method_id,status,screenshot_url,protected_file_key,screenshot_checksum,transaction_ref,
        sender_account_name,sender_account_number,paid_amount,original_price,discount_amount,final_amount,
        required_amount,billing_period,payment_date,notes,resubmission_of)
       values ($1,$2,$3,'pending',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) returning *`,
      [req.user.id, plan.id, method.id, req.file.path, path.basename(req.file.path), checksum, String(req.body.transaction_ref).trim(),
        String(req.body.sender_account_name).trim(), String(req.body.sender_account_number).trim(), paid,
        quote.original_price, quote.discount_amount, quote.final_amount, quote.final_amount,
        req.body.billing_period || 'monthly', req.body.payment_date, req.body.notes || null, req.body.resubmission_of || null],
    );
    await writeAudit(req, { action: 'subscription.payment_submitted', entityType: 'subscription_payment', entityId: rows[0].id, after: { plan_id: plan.id, final_amount: quote.final_amount } });
    res.status(201).json({ ok: true, data: rows[0] });
  } catch (error) {
    if (req.file?.path && (!error.status || error.status >= 400)) fs.promises.unlink(req.file.path).catch(() => {});
    next(error);
  }
});

router.get('/payments', async (req, res, next) => {
  try {
    const { rows } = await query(
      `select sp.*, p.name as plan_name,p.code as plan_code,pm.name as payment_method_name
       from subscription_payments sp join subscription_plans p on p.id=sp.plan_id
       left join payment_methods pm on pm.id=sp.payment_method_id
       where sp.user_id=$1 order by sp.created_at desc`,
      [req.user.id],
    );
    res.json({ ok: true, data: rows });
  } catch (error) { next(error); }
});

router.get('/payments/:id/proof', async (req, res, next) => {
  try {
    const payment = (await query('select * from subscription_payments where id=$1', [req.params.id])).rows[0];
    if (!payment) throw new HttpError(404, 'Payment not found');
    if (payment.user_id !== req.user.id && !ADMIN_ROLES.includes(req.user.role)) throw new HttpError(403, 'Access denied');
    if (!payment.screenshot_url || !fs.existsSync(payment.screenshot_url)) throw new HttpError(404, 'Payment proof file not found');
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(path.resolve(payment.screenshot_url));
  } catch (error) { next(error); }
});

router.get('/history', async (req, res, next) => {
  try {
    const { rows } = await query(
      `select h.*,p.name as plan_name,p.code as plan_code from subscription_history h
       left join subscription_plans p on p.id=h.plan_id where h.user_id=$1 order by h.created_at desc`,
      [req.user.id],
    );
    res.json({ ok: true, data: rows });
  } catch (error) { next(error); }
});

router.post('/free', async (req, res, next) => {
  try {
    const subscription = await withTx(async (client) => {
      const plan = (await client.query(`select * from subscription_plans where code='free' and active=true for update`)).rows[0];
      if (!plan) throw new HttpError(404, 'Free plan is unavailable');
      await client.query(`update subscriptions set status='cancelled',cancelled_at=now(),cancellation_reason='Changed to Free' where user_id=$1 and status='active'`, [req.user.id]);
      const row = (await client.query(
        `insert into subscriptions(user_id,plan_id,status,started_at,ends_at)
         values ($1,$2,'active',now(),null) returning *`,
        [req.user.id, plan.id],
      )).rows[0];
      await client.query(
        `insert into subscription_history(subscription_id,user_id,plan_id,action,starts_at,metadata)
         values($1,$2,$3,'activated',now(),$4::jsonb)`,
        [row.id, req.user.id, plan.id, JSON.stringify({ source: 'self_service_free' })],
      );
      return row;
    });
    res.status(201).json({ ok: true, data: subscription });
  } catch (error) { next(error); }
});

router.post('/cancel', async (req, res, next) => {
  try {
    const reason = String(req.body.reason || '').trim();
    if (!reason) throw new HttpError(400, 'Cancellation reason is required');
    const { rows } = await query(
      `update subscriptions set status='cancelled',cancelled_at=now(),cancellation_reason=$2
       where user_id=$1 and status='active' returning *`,
      [req.user.id, reason],
    );
    if (!rows[0]) throw new HttpError(404, 'No active subscription found');
    await query(
      `insert into subscription_history(subscription_id,user_id,plan_id,action,starts_at,metadata)
       values($1,$2,$3,'cancelled',now(),$4::jsonb)`,
      [rows[0].id, req.user.id, rows[0].plan_id, JSON.stringify({ reason })],
    );
    res.json({ ok: true, data: rows[0] });
  } catch (error) { next(error); }
});

module.exports = router;

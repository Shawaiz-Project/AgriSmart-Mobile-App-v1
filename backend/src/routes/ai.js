const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { query, withTx } = require('../db/pool');
const { requireAuth, ADMIN_ROLES } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { aiChatSchema } = require('../validators/schemas');
const { HttpError } = require('../middleware/error');
const { chat, diagnoseImage } = require('../services/ai-provider');

const scanDir = path.resolve(process.env.PRIVATE_UPLOAD_DIR || './uploads/private', 'ai-scans');
fs.mkdirSync(scanDir, { recursive: true });
const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const upload = multer({
  dest: scanDir,
  limits: { fileSize: Number(process.env.MAX_UPLOAD_MB || 8) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, allowedMime.has(file.mimetype)),
});

async function reserveScan(userId, requestId) {
  return withTx(async (client) => {
    await client.query('select pg_advisory_xact_lock(hashtext($1))', [`ai-scan:${userId}`]);
    const active = (await client.query(
      `select p.* from subscriptions s join subscription_plans p on p.id=s.plan_id
       where s.user_id=$1 and s.status='active' and (s.ends_at is null or s.ends_at>now())
       order by s.started_at desc limit 1`,
      [userId],
    )).rows[0] || (await client.query(`select * from subscription_plans where code='free' limit 1`)).rows[0];
    if (!active) throw new HttpError(503, 'AI entitlement is unavailable');
    const used = Number((await client.query(
      `select count(*) from ai_usage_records where user_id=$1 and usage_type='scan'
       and usage_date=current_date and status in ('pending','success')`,
      [userId],
    )).rows[0].count);
    const configuredLimit = active.daily_scan_limit == null ? null : Number(active.daily_scan_limit);
    const abuseLimit = active.code === 'pro' ? Number(process.env.PRO_SCAN_FAIR_USE_PER_DAY || 500) : configuredLimit;
    if (abuseLimit != null && used >= abuseLimit) {
      throw new HttpError(429, active.code === 'pro'
        ? 'Daily fair-use threshold reached. Contact support if you need more capacity.'
        : `Daily AI scan limit reached for the ${active.name} plan.`);
    }
    const usage = (await client.query(
      `insert into ai_usage_records(user_id,usage_type,plan_code,usage_date,status,request_id)
       values($1,'scan',$2,current_date,'pending',$3) returning *`,
      [userId, active.code, requestId],
    )).rows[0];
    return {
      usage,
      plan: active,
      used: used + 1,
      remaining: configuredLimit == null ? null : Math.max(0, configuredLimit - used - 1),
    };
  });
}

router.use(requireAuth);

router.post('/scan', upload.single('image'), async (req, res, next) => {
  let entitlement;
  try {
    if (!req.file) throw new HttpError(400, 'A JPEG, PNG, WebP, HEIC, or HEIF image is required');
    const requestId = String(req.body.request_id || req.header('Idempotency-Key') || crypto.randomUUID());
    const existing = (await query(
      `select a.*,d.* from ai_usage_records a left join disease_scans d on d.id=a.scan_id
       where a.user_id=$1 and a.request_id=$2`,
      [req.user.id, requestId],
    )).rows[0];
    if (existing?.scan_id) {
      fs.promises.unlink(req.file.path).catch(() => {});
      return res.json({ ok: true, data: existing, meta: { idempotent_replay: true } });
    }
    entitlement = await reserveScan(req.user.id, requestId);
    let result;
    try {
      result = await diagnoseImage(req.file.path, req.file.mimetype, req.body.crop_name || '');
    } catch (error) {
      await query(`update ai_usage_records set status='failed',completed_at=now() where id=$1`, [entitlement.usage.id]);
      throw new HttpError(502, `AI image analysis failed: ${error.message}`);
    }
    const normalized = {
      disease: String(result.disease || 'Unable to determine'),
      confidence: Math.max(0, Math.min(100, Number(result.confidence || 0))),
      severity: ['low', 'moderate', 'high', 'unknown'].includes(result.severity) ? result.severity : 'unknown',
      symptoms: Array.isArray(result.symptoms) ? result.symptoms : [],
      treatment: Array.isArray(result.treatment) ? result.treatment : [],
      prevention: Array.isArray(result.prevention) ? result.prevention : [],
      organic_recommendations: Array.isArray(result.organic_recommendations) ? result.organic_recommendations : [],
      chemical_recommendations: Array.isArray(result.chemical_recommendations) ? result.chemical_recommendations : [],
      disclaimer: result.disclaimer || 'AI-assisted result. Confirm treatment with a qualified agronomist.',
    };
    const scan = await withTx(async (client) => {
      const row = (await client.query(
        `insert into disease_scans(user_id,crop_id,image_url,disease,confidence,severity,result_json)
         values($1,$2,$3,$4,$5,$6,$7::jsonb) returning *`,
        [req.user.id, req.body.crop_id || null, req.file.path, normalized.disease,
          normalized.confidence, normalized.severity, JSON.stringify(normalized)],
      )).rows[0];
      await client.query(
        `update ai_usage_records set scan_id=$2,status='success',completed_at=now() where id=$1`,
        [entitlement.usage.id, row.id],
      );
      return row;
    });
    res.json({
      ok: true,
      data: { ...scan, ...normalized, image_url: `/api/v1/ai/scans/${scan.id}/image` },
      entitlement: {
        plan: entitlement.plan.code,
        used_today: entitlement.used,
        remaining_today: entitlement.remaining,
      },
      meta: {
        provider: process.env.AI_PROVIDER || 'gemini',
        model: process.env.AI_PROVIDER === 'openai' ? process.env.OPENAI_MODEL : process.env.GEMINI_MODEL,
      },
    });
  } catch (error) {
    if (req.file?.path && (!entitlement || error.status >= 400)) fs.promises.unlink(req.file.path).catch(() => {});
    next(error);
  }
});

router.get('/scans', async (req, res, next) => {
  try {
    const { rows } = await query(
      `select id,crop_id,disease,confidence,severity,result_json,created_at,
              '/api/v1/ai/scans/' || id || '/image' as image_url
       from disease_scans where user_id=$1 order by created_at desc limit 50`,
      [req.user.id],
    );
    res.json({ ok: true, data: rows });
  } catch (error) { next(error); }
});

router.get('/scans/:id/image', async (req, res, next) => {
  try {
    const scan = (await query('select * from disease_scans where id=$1', [req.params.id])).rows[0];
    if (!scan) throw new HttpError(404, 'Scan not found');
    if (scan.user_id !== req.user.id && !ADMIN_ROLES.includes(req.user.role)) throw new HttpError(403, 'Access denied');
    if (!scan.image_url || !fs.existsSync(scan.image_url)) throw new HttpError(404, 'Scan image not found');
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(path.resolve(scan.image_url));
  } catch (error) { next(error); }
});

router.post('/chat', validate(aiChatSchema), async (req, res, next) => {
  try {
    let message;
    try { message = await chat(req.body.message, req.body.context || {}); }
    catch (error) { throw new HttpError(502, `AI advisor failed: ${error.message}`); }
    res.json({ ok: true, data: { message }, meta: { provider: process.env.AI_PROVIDER || 'gemini' } });
  } catch (error) { next(error); }
});

module.exports = router;

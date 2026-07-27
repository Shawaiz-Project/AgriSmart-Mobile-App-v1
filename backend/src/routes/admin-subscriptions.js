const router = require('express').Router();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { query, withTx } = require('../db/pool');
const { requirePermission } = require('../middleware/permissions');
const { HttpError } = require('../middleware/error');
const { writeAudit } = require('../services/audit');

const clean = (v) => String(v || '').trim();
function paging(req){const page=Math.max(1,Number(req.query.page)||1);const limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));return{page,limit,offset:(page-1)*limit};}
const qrDir=path.resolve(process.env.PUBLIC_UPLOAD_DIR||'./uploads/public','payment-methods');
fs.mkdirSync(qrDir,{recursive:true});
const qrUpload=multer({
  storage:multer.diskStorage({
    destination:(_req,_file,cb)=>cb(null,qrDir),
    filename:(_req,file,cb)=>cb(null,`${crypto.randomUUID()}${{'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}[file.mimetype]||''}`),
  }),
  limits:{fileSize:Number(process.env.MAX_QR_IMAGE_MB||4)*1024*1024},
  fileFilter:(_req,file,cb)=>/^image\/(jpeg|png|webp)$/i.test(file.mimetype)?cb(null,true):cb(new HttpError(400,'Only JPEG, PNG, and WebP QR images are supported')),
});

router.get('/subscription-plans', requirePermission('subscriptions:read'), async(_req,res,next)=>{
  try{const {rows}=await query(`select p.*,
    coalesce((select json_agg(f order by f.created_at) from subscription_plan_features f where f.plan_id=p.id),'[]') features_config,
    coalesce((select json_agg(d order by d.created_at desc) from subscription_discounts d where d.plan_id=p.id),'[]') discounts
    from subscription_plans p order by sort_order,price_monthly`);res.json({ok:true,data:rows});}catch(e){next(e);}
});

router.patch('/subscription-plans/:id', requirePermission('subscriptions:update'), async(req,res,next)=>{
  try{
    const before=(await query('select * from subscription_plans where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Plan not found');
    const b=req.body;
    const after=(await query(`update subscription_plans set
      name=coalesce($1,name),description=coalesce($2,description),price_monthly=coalesce($3,price_monthly),
      price_yearly=coalesce($4,price_yearly),daily_scan_limit=$5,amis_full_access=coalesce($6,amis_full_access),
      amis_export=coalesce($7,amis_export),features=coalesce($8::jsonb,features),active=coalesce($9,active),
      sort_order=coalesce($10,sort_order),updated_at=now() where id=$11 returning *`,
      [b.name,b.description,b.price_monthly,b.price_yearly,b.daily_scan_limit===undefined?before.daily_scan_limit:b.daily_scan_limit,
       typeof b.amis_full_access==='boolean'?b.amis_full_access:null,typeof b.amis_export==='boolean'?b.amis_export:null,
       b.features?JSON.stringify(b.features):null,typeof b.active==='boolean'?b.active:null,b.sort_order,req.params.id])).rows[0];
    await writeAudit(req,{action:'subscription_plan.update',entityType:'subscription_plan',entityId:after.id,reason:b.reason,before,after});
    res.json({ok:true,data:after});
  }catch(e){next(e);}
});

router.get('/discounts', requirePermission('subscriptions:read'), async(_req,res,next)=>{try{
  const {rows}=await query(`select d.*,p.name plan_name,p.code plan_code from subscription_discounts d join subscription_plans p on p.id=d.plan_id order by d.created_at desc`);
  res.json({ok:true,data:rows});}catch(e){next(e);}});

router.post('/discounts', requirePermission('subscriptions:update'), async(req,res,next)=>{try{
  const b=req.body;if(!['percentage','fixed'].includes(b.discount_type))throw new HttpError(400,'Invalid discount type');
  if(Number(b.discount_value)<0)throw new HttpError(400,'Discount cannot be negative');
  const row=(await query(`insert into subscription_discounts(plan_id,discount_type,discount_value,start_date,end_date,first_year_only,new_users_only,active,promotional_label)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,[b.plan_id,b.discount_type,b.discount_value,b.start_date||null,b.end_date||null,!!b.first_year_only,!!b.new_users_only,b.active!==false,b.promotional_label||null])).rows[0];
  await writeAudit(req,{action:'subscription_discount.create',entityType:'subscription_discount',entityId:row.id,reason:b.reason,after:row});
  res.status(201).json({ok:true,data:row});}catch(e){next(e);}});

router.patch('/discounts/:id', requirePermission('subscriptions:update'), async(req,res,next)=>{try{
  const before=(await query('select * from subscription_discounts where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Discount not found');
  const b=req.body;const after=(await query(`update subscription_discounts set discount_type=coalesce($1,discount_type),
    discount_value=coalesce($2,discount_value),start_date=$3,end_date=$4,first_year_only=coalesce($5,first_year_only),
    new_users_only=coalesce($6,new_users_only),active=coalesce($7,active),promotional_label=$8,updated_at=now()
    where id=$9 returning *`,[b.discount_type,b.discount_value,b.start_date??before.start_date,b.end_date??before.end_date,
    typeof b.first_year_only==='boolean'?b.first_year_only:null,typeof b.new_users_only==='boolean'?b.new_users_only:null,
    typeof b.active==='boolean'?b.active:null,b.promotional_label??before.promotional_label,req.params.id])).rows[0];
  await writeAudit(req,{action:'subscription_discount.update',entityType:'subscription_discount',entityId:after.id,reason:b.reason,before,after});
  res.json({ok:true,data:after});}catch(e){next(e);}});

router.get('/payment-methods', requirePermission('payments:read'), async(_req,res,next)=>{try{
  const {rows}=await query('select * from payment_methods order by display_order,name');res.json({ok:true,data:rows});}catch(e){next(e);}});

router.post('/payment-methods/qr', requirePermission('payments:update'), qrUpload.single('qr'), async(req,res,next)=>{try{
  if(!req.file)throw new HttpError(400,'Select a QR image');
  const url=`/media/payment-methods/${path.basename(req.file.path)}`;
  await writeAudit(req,{action:'payment_method.qr_uploaded',entityType:'payment_method_qr',entityId:req.user.id,after:{url}});
  res.status(201).json({ok:true,data:{url}});
}catch(e){if(req.file)fs.promises.unlink(req.file.path).catch(()=>{});next(e);}});

router.post('/payment-methods', requirePermission('payments:update'), async(req,res,next)=>{try{
  const b=req.body;if(!['jazzcash','easypaisa','bank_transfer'].includes(b.method_type))throw new HttpError(400,'Invalid payment method type');
  const row=(await query(`insert into payment_methods(name,method_type,account_title,account_number,iban,bank_name,branch_name,instructions,qr_code_url,active,display_order)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`,[b.name,b.method_type,b.account_title||null,b.account_number||null,b.iban||null,b.bank_name||null,b.branch_name||null,b.instructions||null,b.qr_code_url||null,b.active!==false,Number(b.display_order)||0])).rows[0];
  await writeAudit(req,{action:'payment_method.create',entityType:'payment_method',entityId:row.id,reason:b.reason,after:row});
  res.status(201).json({ok:true,data:row});}catch(e){next(e);}});

router.patch('/payment-methods/:id', requirePermission('payments:update'), async(req,res,next)=>{try{
  const before=(await query('select * from payment_methods where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Payment method not found');
  const b=req.body;const after=(await query(`update payment_methods set name=coalesce($1,name),account_title=$2,
    account_number=$3,iban=$4,bank_name=$5,branch_name=$6,instructions=$7,qr_code_url=$8,
    active=coalesce($9,active),display_order=coalesce($10,display_order),updated_at=now() where id=$11 returning *`,
    [b.name,b.account_title??before.account_title,b.account_number??before.account_number,b.iban??before.iban,
    b.bank_name??before.bank_name,b.branch_name??before.branch_name,b.instructions??before.instructions,
    b.qr_code_url??before.qr_code_url,typeof b.active==='boolean'?b.active:null,b.display_order,req.params.id])).rows[0];
  await writeAudit(req,{action:'payment_method.update',entityType:'payment_method',entityId:after.id,reason:b.reason,before,after});
  res.json({ok:true,data:after});}catch(e){next(e);}});

router.get('/subscriptions', requirePermission('subscriptions:read'), async(req,res,next)=>{try{
  const {page,limit,offset}=paging(req);const params=[];const where=['1=1'];
  if(req.query.q){params.push(`%${clean(req.query.q)}%`);where.push(`(u.name ilike $${params.length} or u.email ilike $${params.length})`);}
  if(req.query.plan){params.push(req.query.plan);where.push(`p.code=$${params.length}`);}
  if(req.query.status){params.push(req.query.status);where.push(`s.status=$${params.length}`);}
  const cp=[...params];params.push(limit,offset);const [rows,total,stats]=await Promise.all([
    query(`select s.*,u.name user_name,u.email,p.name plan_name,p.code plan_code from subscriptions s
      join users u on u.id=s.user_id join subscription_plans p on p.id=s.plan_id where ${where.join(' and ')}
      order by s.created_at desc limit $${params.length-1} offset $${params.length}`,params),
    query(`select count(*)::int total from subscriptions s join users u on u.id=s.user_id join subscription_plans p on p.id=s.plan_id where ${where.join(' and ')}`,cp),
    query(`select count(*) filter(where s.status='active' and (s.ends_at is null or s.ends_at>now()))::int active,
      count(*) filter(where p.code='premium' and s.status='active' and s.ends_at>now())::int premium,
      count(*) filter(where p.code='pro' and s.status='active' and s.ends_at>now())::int pro
      from subscriptions s join subscription_plans p on p.id=s.plan_id`)
  ]);res.json({ok:true,data:rows.rows,page,limit,total:total.rows[0].total,meta:stats.rows[0]});
}catch(e){next(e);}});

router.get('/subscriptions/:id', requirePermission('subscriptions:read'), async(req,res,next)=>{try{
  const subscription=(await query(`select s.*,u.name user_name,u.email,u.phone,p.name plan_name,p.code plan_code
    from subscriptions s join users u on u.id=s.user_id join subscription_plans p on p.id=s.plan_id where s.id=$1`,[req.params.id])).rows[0];
  if(!subscription)throw new HttpError(404,'Subscription not found');
  const [history,payments,audit]=await Promise.all([
    query(`select h.*,p.name plan_name,a.name actor_name from subscription_history h
      join subscription_plans p on p.id=h.plan_id left join users a on a.id=h.actor_id
      where h.user_id=$1 order by h.created_at desc`,[subscription.user_id]),
    query(`select sp.*,p.name plan_name,pm.name payment_method from subscription_payments sp
      join subscription_plans p on p.id=sp.plan_id left join payment_methods pm on pm.id=sp.payment_method_id
      where sp.user_id=$1 order by sp.created_at desc`,[subscription.user_id]),
    query(`select a.*,u.name actor_name from audit_logs a left join users u on u.id=a.actor_id
      where a.entity_type='subscription' and (a.entity_id=$1 or a.data->>'subscriptionId'=$1)
      order by a.created_at desc`,[String(subscription.id)])
  ]);
  res.json({ok:true,data:{...subscription,history:history.rows,payments:payments.rows,audit:audit.rows}});
}catch(e){next(e);}});

router.get('/subscription-payments', requirePermission('payments:read'), async(req,res,next)=>{try{
  const {page,limit,offset}=paging(req);const params=[];const where=['1=1'];
  if(req.query.q){params.push(`%${clean(req.query.q)}%`);where.push(`(u.name ilike $${params.length} or u.email ilike $${params.length} or sp.transaction_ref ilike $${params.length})`);}
  if(req.query.status){params.push(req.query.status);where.push(`sp.status=$${params.length}`);}
  if(req.query.plan){params.push(req.query.plan);where.push(`p.code=$${params.length}`);}
  const cp=[...params];params.push(limit,offset);const [rows,total]=await Promise.all([
    query(`select sp.*,u.name user_name,u.email,p.name plan_name,p.code plan_code,pm.name payment_method
      from subscription_payments sp join users u on u.id=sp.user_id join subscription_plans p on p.id=sp.plan_id
      left join payment_methods pm on pm.id=sp.payment_method_id where ${where.join(' and ')}
      order by sp.created_at desc limit $${params.length-1} offset $${params.length}`,params),
    query(`select count(*)::int total from subscription_payments sp join users u on u.id=sp.user_id join subscription_plans p on p.id=sp.plan_id where ${where.join(' and ')}`,cp)
  ]);res.json({ok:true,data:rows.rows,page,limit,total:total.rows[0].total});
}catch(e){next(e);}});

router.get('/subscription-payments/:id', requirePermission('payments:read'), async(req,res,next)=>{try{
  const row=(await query(`select sp.*,u.name user_name,u.email,u.phone,p.name plan_name,p.code plan_code,
    pm.name payment_method,pm.method_type,r.name reviewer_name from subscription_payments sp
    join users u on u.id=sp.user_id join subscription_plans p on p.id=sp.plan_id
    left join payment_methods pm on pm.id=sp.payment_method_id left join users r on r.id=sp.reviewed_by where sp.id=$1`,[req.params.id])).rows[0];
  if(!row)throw new HttpError(404,'Payment request not found');
  const history=(await query('select * from subscription_history where user_id=$1 order by created_at desc',[row.user_id])).rows;
  res.json({ok:true,data:{...row,history,proof_url:`/api/v1/admin/subscription-payments/${row.id}/proof`}});
}catch(e){next(e);}});

router.post('/subscription-payments/:id/review', requirePermission('payments:update'), async(req,res,next)=>{try{
  const row=(await query(`update subscription_payments set status='under_review',reviewed_by=$1,reviewed_at=now(),updated_at=now()
    where id=$2 and status='pending' returning *`,[req.user.id,req.params.id])).rows[0];if(!row)throw new HttpError(409,'Payment is not pending');
  await writeAudit(req,{action:'subscription_payment.review',entityType:'subscription_payment',entityId:row.id,reason:req.body.reason,after:row});
  res.json({ok:true,data:row});}catch(e){next(e);}});

router.post('/subscription-payments/:id/approve', requirePermission('payments:update'), async(req,res,next)=>{try{
  const reason=clean(req.body.reason)||'Payment proof approved';
  const result=await withTx(async client=>{
    const db=(sql,p)=>client.query(sql,p);
    const payment=(await db(`select sp.*,u.id as confirmed_user_id from subscription_payments sp
      join users u on u.id=sp.user_id where sp.id=$1 for update of sp,u`,[req.params.id])).rows[0];
    if(!payment)throw new HttpError(404,'Payment request not found');
    if(!['pending','under_review'].includes(payment.status))throw new HttpError(409,'Payment request has already been processed');
    // Use the locked, joined user ID rather than a client value. This makes an
    // approval impossible to apply to an orphaned payment and prevents FK errors.
    const subscriberId=payment.confirmed_user_id;
    const plan=(await db('select * from subscription_plans where id=$1 and active=true',[payment.plan_id])).rows[0];
    if(!plan)throw new HttpError(409,'Plan is unavailable');
    const paid=Number(req.body.approved_amount ?? payment.paid_amount);
    if(!Number.isFinite(paid)||paid<0)throw new HttpError(400,'Approved amount is invalid');
    await db(`update subscriptions set status='cancelled',cancelled_at=now(),cancellation_reason='Replaced by approved plan',updated_at=now()
      where user_id=$1 and status='active'`,[subscriberId]);
    const start=new Date();const end=new Date(start);end.setMonth(end.getMonth()+(payment.billing_period==='yearly'?12:1));
    const sub=(await db(`insert into subscriptions(user_id,plan_id,status,started_at,ends_at,billing_cycle,payment_id,approved_by,approved_at,discount_amount,paid_amount)
      values($1,$2,'active',$3,$4,$5,$6,$7,now(),$8,$9) returning *`,
      [subscriberId,payment.plan_id,start,end,payment.billing_period||'monthly',payment.id,req.user.id,payment.discount_amount||0,paid])).rows[0];
    const approved=(await db(`update subscription_payments set status='approved',reviewed_by=$1,reviewed_at=now(),
      approved_amount=$2,updated_at=now() where id=$3 returning *`,[req.user.id,paid,payment.id])).rows[0];
    await db(`insert into subscription_history(subscription_id,user_id,plan_id,action,starts_at,ends_at,amount,discount_amount,actor_id,reason,metadata)
      values($1,$2,$3,'approved',$4,$5,$6,$7,$8,$9,$10::jsonb)`,[sub.id,subscriberId,payment.plan_id,start,end,paid,payment.discount_amount||0,req.user.id,reason,JSON.stringify({paymentId:payment.id})]);
    await db(`insert into notifications(user_id,type,title,body,data) values($1,'subscription','Subscription approved',$2,$3::jsonb)`,
      [subscriberId,`${plan.name} access is now active until ${end.toLocaleDateString()}`,JSON.stringify({subscriptionId:sub.id,paymentId:payment.id})]);
    await writeAudit(req,{action:'subscription_payment.approve',entityType:'subscription_payment',entityId:payment.id,reason,before:payment,after:approved,data:{subscriptionId:sub.id},db});
    return {payment:approved,subscription:sub};
  });res.json({ok:true,data:result});
}catch(e){next(e);}});

router.post('/subscription-payments/:id/reject', requirePermission('payments:update'), async(req,res,next)=>{try{
  const reason=clean(req.body.reason);if(!reason)throw new HttpError(400,'Rejection reason is required');
  const before=(await query('select * from subscription_payments where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Payment request not found');
  if(!['pending','under_review'].includes(before.status))throw new HttpError(409,'Payment request has already been processed');
  const after=(await query(`update subscription_payments set status='rejected',rejection_reason=$1,reviewed_by=$2,reviewed_at=now(),updated_at=now() where id=$3 returning *`,[reason,req.user.id,before.id])).rows[0];
  await query(`insert into notifications(user_id,type,title,body,data) values($1,'subscription','Payment proof rejected',$2,$3::jsonb)`,[before.user_id,reason,JSON.stringify({paymentId:before.id})]);
  await writeAudit(req,{action:'subscription_payment.reject',entityType:'subscription_payment',entityId:before.id,reason,before,after});
  res.json({ok:true,data:after});
}catch(e){next(e);}});

router.post('/subscriptions/:userId/grant', requirePermission('subscriptions:update'), async(req,res,next)=>{try{
  const reason=clean(req.body.reason);if(!reason)throw new HttpError(400,'Reason is required');
  const result=await withTx(async client=>{const db=(s,p)=>client.query(s,p);
    const recipient=(await db('select id from users where id=$1 for key share',[req.params.userId])).rows[0];if(!recipient)throw new HttpError(404,'User not found');
    const plan=(await db('select * from subscription_plans where id=$1 or code=$2',[req.body.plan_id||null,req.body.plan_code||null])).rows[0];if(!plan)throw new HttpError(404,'Plan not found');
    const days=Math.min(730,Math.max(1,Number(req.body.days)||30));const start=new Date();const end=new Date(Date.now()+days*86400000);
    await db(`update subscriptions set status='cancelled',cancelled_at=now(),cancellation_reason=$2,updated_at=now() where user_id=$1 and status='active'`,[recipient.id,'Replaced by admin grant']);
    const sub=(await db(`insert into subscriptions(user_id,plan_id,status,started_at,ends_at,billing_cycle,approved_by,approved_at,complimentary)
      values($1,$2,'active',$3,$4,'manual',$5,now(),true) returning *`,[recipient.id,plan.id,start,end,req.user.id])).rows[0];
    await db(`insert into subscription_history(subscription_id,user_id,plan_id,action,starts_at,ends_at,actor_id,reason) values($1,$2,$3,'complimentary',$4,$5,$6,$7)`,[sub.id,recipient.id,plan.id,start,end,req.user.id,reason]);
    await writeAudit(req,{action:'subscription.grant',entityType:'subscription',entityId:sub.id,reason,after:sub,db});return sub;});
  res.status(201).json({ok:true,data:result});
}catch(e){next(e);}});

router.post('/subscriptions/:id/extend', requirePermission('subscriptions:update'), async(req,res,next)=>{try{
  const reason=clean(req.body.reason);if(!reason)throw new HttpError(400,'Reason is required');const days=Math.min(730,Math.max(1,Number(req.body.days)||30));
  const before=(await query('select * from subscriptions where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Subscription not found');
  const after=(await query(`update subscriptions set ends_at=greatest(coalesce(ends_at,now()),now())+($1||' days')::interval,updated_at=now() where id=$2 returning *`,[days,req.params.id])).rows[0];
  await query(`insert into subscription_history(subscription_id,user_id,plan_id,action,starts_at,ends_at,actor_id,reason) values($1,$2,$3,'extended',$4,$5,$6,$7)`,[after.id,after.user_id,after.plan_id,after.started_at,after.ends_at,req.user.id,reason]);
  await writeAudit(req,{action:'subscription.extend',entityType:'subscription',entityId:after.id,reason,before,after});res.json({ok:true,data:after});
}catch(e){next(e);}});

router.post('/subscriptions/:id/cancel', requirePermission('subscriptions:update'), async(req,res,next)=>{try{
  const reason=clean(req.body.reason);if(!reason)throw new HttpError(400,'Cancellation reason is required');
  const before=(await query('select * from subscriptions where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Subscription not found');
  const after=(await query(`update subscriptions set status='cancelled',cancelled_at=now(),cancellation_reason=$1,updated_at=now() where id=$2 returning *`,[reason,req.params.id])).rows[0];
  await query(`insert into subscription_history(subscription_id,user_id,plan_id,action,starts_at,ends_at,actor_id,reason) values($1,$2,$3,'cancelled',$4,$5,$6,$7)`,[after.id,after.user_id,after.plan_id,after.started_at,after.ends_at,req.user.id,reason]);
  await writeAudit(req,{action:'subscription.cancel',entityType:'subscription',entityId:after.id,reason,before,after});res.json({ok:true,data:after});
}catch(e){next(e);}});

router.get('/support/tickets', requirePermission('support:read'), async(req,res,next)=>{try{
  const {page,limit,offset}=paging(req);const params=[];const where=['1=1'];
  if(req.query.q){params.push(`%${clean(req.query.q)}%`);where.push(`(t.subject ilike $${params.length} or u.name ilike $${params.length} or u.email ilike $${params.length})`);}
  if(req.query.status){params.push(req.query.status);where.push(`t.status=$${params.length}`);}
  if(req.query.priority){params.push(req.query.priority);where.push(`t.priority=$${params.length}`);}
  const countParams=[...params];params.push(limit,offset);const {rows}=await query(`select t.*,u.name user_name,u.email,
    (select count(*)::int from support_messages m where m.ticket_id=t.id) message_count
    from support_tickets t join users u on u.id=t.user_id where ${where.join(' and ')}
    order by t.created_at desc limit $${params.length-1} offset $${params.length}`,params);
  const total=(await query(`select count(*)::int total from support_tickets t join users u on u.id=t.user_id
    where ${where.join(' and ')}`,countParams)).rows[0].total;res.json({ok:true,data:rows,page,limit,total});
}catch(e){next(e);}});

router.get('/support/tickets/:id', requirePermission('support:read'), async(req,res,next)=>{try{
  const ticket=(await query(`select t.*,u.name user_name,u.email from support_tickets t join users u on u.id=t.user_id where t.id=$1`,[req.params.id])).rows[0];if(!ticket)throw new HttpError(404,'Ticket not found');
  const messages=(await query(`select m.*,u.name author_name,u.role author_role from support_messages m join users u on u.id=m.author_id where m.ticket_id=$1 order by m.created_at`,[ticket.id])).rows;
  res.json({ok:true,data:{...ticket,messages}});
}catch(e){next(e);}});

router.patch('/support/tickets/:id', requirePermission('support:update'), async(req,res,next)=>{try{
  const before=(await query('select * from support_tickets where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Ticket not found');
  const after=(await query(`update support_tickets set status=coalesce($1,status),priority=coalesce($2,priority),
    assigned_to=coalesce($3,assigned_to),updated_at=now() where id=$4 returning *`,[req.body.status,req.body.priority,req.body.assigned_to,req.params.id])).rows[0];
  if(clean(req.body.reply)){await query(`insert into support_messages(ticket_id,author_id,body) values($1,$2,$3)`,[after.id,req.user.id,clean(req.body.reply)]);await query(`insert into notifications(user_id,type,title,body,data) values($1,'support','Support ticket updated',$2,$3::jsonb)`,[after.user_id,clean(req.body.reply),JSON.stringify({ticketId:after.id})]);}
  await writeAudit(req,{action:'support_ticket.update',entityType:'support_ticket',entityId:after.id,reason:req.body.reason,before,after});
  res.json({ok:true,data:after});
}catch(e){next(e);}});

router.post('/notifications/broadcast', requirePermission('notifications:update'), async(req,res,next)=>{try{
  const title=clean(req.body.title);if(!title)throw new HttpError(400,'Title is required');
  const users=await query(req.body.role?'select id from users where role=$1 and active=true and deleted_at is null':'select id from users where active=true and deleted_at is null',req.body.role?[req.body.role]:[]);
  await withTx(async client=>{for(const u of users.rows)await client.query(`insert into notifications(user_id,type,title,body,data) values($1,$2,$3,$4,$5::jsonb)`,[u.id,req.body.type||'system',title,clean(req.body.body)||null,JSON.stringify(req.body.data||{})]);});
  await writeAudit(req,{action:'notification.broadcast',entityType:'notification',reason:req.body.reason,data:{role:req.body.role||'all',delivered:users.rows.length,title}});
  res.status(201).json({ok:true,delivered:users.rows.length});
}catch(e){next(e);}});

module.exports = router;

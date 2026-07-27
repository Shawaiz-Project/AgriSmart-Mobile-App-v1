const router = require('express').Router();
const { query, withTx } = require('../db/pool');
const { requirePermission } = require('../middleware/permissions');
const { HttpError } = require('../middleware/error');
const { writeAudit } = require('../services/audit');
const { assertTransition, TRANSITIONS } = require('../services/order-state');

function paging(req) {
  const page=Math.max(1,Number(req.query.page)||1);
  const limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));
  return {page,limit,offset:(page-1)*limit};
}
const text = (value) => String(value || '').trim();

router.get('/users', requirePermission('users:read'), async (req,res,next)=>{
  try {
    const {page,limit,offset}=paging(req); const params=[]; const where=['u.deleted_at is null'];
    if(req.query.q){params.push(`%${text(req.query.q)}%`);where.push(`(u.name ilike $${params.length} or u.email ilike $${params.length} or u.phone ilike $${params.length})`);}
    if(req.query.role){params.push(req.query.role);where.push(`u.role=$${params.length}`);}
    if(req.query.verified!==''){ if(req.query.verified!=null){params.push(req.query.verified==='true');where.push(`u.email_verified=$${params.length}`);} }
    if(req.query.active!==''){ if(req.query.active!=null){params.push(req.query.active==='true');where.push(`u.active=$${params.length}`);} }
    const countParams=[...params]; params.push(limit,offset);
    const [rows,total]=await Promise.all([
      query(`select u.id,u.name,u.email,u.role,u.phone,u.address,u.avatar_url,u.locale,u.email_verified,u.active,u.created_at,
                    count(distinct f.id)::int farm_count,count(distinct o.id)::int order_count
             from users u left join farms f on f.user_id=u.id and f.deleted_at is null
             left join orders o on o.buyer_id=u.id or o.seller_id=u.id
             where ${where.join(' and ')} group by u.id order by u.created_at desc
             limit $${params.length-1} offset $${params.length}`,params),
      query(`select count(*)::int total from users u where ${where.join(' and ')}`,countParams)
    ]);
    res.json({ok:true,data:rows.rows,page,limit,total:total.rows[0].total});
  }catch(e){next(e);}
});

router.get('/users/:id', requirePermission('users:read'), async(req,res,next)=>{
  try{
    const user=(await query(`select id,name,email,role,phone,address,avatar_url,locale,email_verified,active,created_at,updated_at
      from users where id=$1 and deleted_at is null`,[req.params.id])).rows[0];
    if(!user)throw new HttpError(404,'User not found');
    const [farms,orders,subscriptions,usage,audit]=await Promise.all([
      query('select * from farms where user_id=$1 and deleted_at is null order by created_at desc',[user.id]),
      query('select id,order_number,status,total,created_at from orders where buyer_id=$1 or seller_id=$1 order by created_at desc limit 20',[user.id]),
      query(`select s.*,p.name plan_name,p.code plan_code from subscriptions s join subscription_plans p on p.id=s.plan_id where s.user_id=$1 order by s.created_at desc`,[user.id]),
      query(`select usage_type,usage_date,status,count(*)::int uses from ai_usage_records where user_id=$1 group by 1,2,3 order by usage_date desc limit 30`,[user.id]),
      query(`select * from audit_logs where entity_type='user' and entity_id=$1 order by created_at desc limit 30`,[user.id])
    ]);
    res.json({ok:true,data:{...user,farms:farms.rows,orders:orders.rows,subscriptions:subscriptions.rows,usage:usage.rows,audit:audit.rows}});
  }catch(e){next(e);}
});

router.patch('/users/:id', requirePermission('users:update'), async(req,res,next)=>{
  try{
    const allowed={role:req.body.role,active:req.body.active,email_verified:req.body.email_verified};
    if(allowed.role && !['farmer','buyer','admin','super_admin','moderator','support','analyst'].includes(allowed.role))throw new HttpError(400,'Invalid role');
    const before=(await query('select id,name,email,role,active,email_verified from users where id=$1',[req.params.id])).rows[0];
    if(!before)throw new HttpError(404,'User not found');
    const after=(await query(`update users set role=coalesce($1,role),active=coalesce($2,active),
      email_verified=coalesce($3,email_verified),updated_at=now() where id=$4
      returning id,name,email,role,active,email_verified,created_at`,
      [allowed.role,typeof allowed.active==='boolean'?allowed.active:null,typeof allowed.email_verified==='boolean'?allowed.email_verified:null,req.params.id])).rows[0];
    await writeAudit(req,{action:'user.update',entityType:'user',entityId:after.id,reason:req.body.reason,before,after});
    res.json({ok:true,data:after});
  }catch(e){next(e);}
});

router.delete('/users/:id', requirePermission('users:delete'), async(req,res,next)=>{
  try{
    if(req.params.id===req.user.id)throw new HttpError(400,'You cannot delete your own account');
    const before=(await query('select id,name,email,role,active from users where id=$1 and deleted_at is null',[req.params.id])).rows[0];
    if(!before)throw new HttpError(404,'User not found');
    await query('update users set active=false,deleted_at=now(),updated_at=now() where id=$1',[req.params.id]);
    await writeAudit(req,{action:'user.delete',entityType:'user',entityId:req.params.id,reason:req.body?.reason,before});
    res.json({ok:true});
  }catch(e){next(e);}
});

router.get('/farms', requirePermission('farms:read'), async(req,res,next)=>{
  try{const {page,limit,offset}=paging(req);const params=[];const where=['f.deleted_at is null'];
    if(req.query.q){params.push(`%${text(req.query.q)}%`);where.push(`(f.name ilike $${params.length} or u.name ilike $${params.length} or f.address ilike $${params.length})`);}
    if(req.query.active!=null&&req.query.active!==''){params.push(req.query.active==='true');where.push(`f.active=$${params.length}`);}
    const cp=[...params];params.push(limit,offset);
    const [r,c]=await Promise.all([query(`select f.*,u.name owner_name,u.email owner_email,count(cr.id)::int crop_count
      from farms f join users u on u.id=f.user_id left join crops cr on cr.farm_id=f.id and cr.deleted_at is null
      where ${where.join(' and ')} group by f.id,u.id order by f.created_at desc limit $${params.length-1} offset $${params.length}`,params),
      query(`select count(*)::int total from farms f join users u on u.id=f.user_id where ${where.join(' and ')}`,cp)]);
    res.json({ok:true,data:r.rows,page,limit,total:c.rows[0].total});
  }catch(e){next(e);}
});

router.get('/farms/:id', requirePermission('farms:read'), async(req,res,next)=>{
  try{
    const farm=(await query(`select f.*,u.name owner_name,u.email owner_email,u.phone owner_phone
      from farms f join users u on u.id=f.user_id where f.id=$1 and f.deleted_at is null`,[req.params.id])).rows[0];
    if(!farm)throw new HttpError(404,'Farm not found');
    const [crops,audit]=await Promise.all([
      query(`select id,name,variety,health_status,planted_at,expected_harvest_at,active,created_at
        from crops where farm_id=$1 and deleted_at is null order by created_at desc`,[farm.id]),
      query(`select a.*,u.name actor_name from audit_logs a left join users u on u.id=a.actor_id
        where a.entity_type='farm' and a.entity_id=$1 order by a.created_at desc limit 50`,[String(farm.id)])
    ]);
    res.json({ok:true,data:{...farm,crops:crops.rows,audit:audit.rows}});
  }catch(e){next(e);}
});

router.get('/crops', requirePermission('crops:read'), async(req,res,next)=>{
  try{const {page,limit,offset}=paging(req);const params=[];const where=['c.deleted_at is null'];
    if(req.query.q){params.push(`%${text(req.query.q)}%`);where.push(`(c.name ilike $${params.length} or c.variety ilike $${params.length} or f.name ilike $${params.length})`);}
    if(req.query.health){params.push(req.query.health);where.push(`c.health_status=$${params.length}`);}
    const cp=[...params];params.push(limit,offset);
    const [r,cnt]=await Promise.all([query(`select c.*,f.name farm_name,u.name owner_name,u.email owner_email
      from crops c join farms f on f.id=c.farm_id join users u on u.id=c.user_id where ${where.join(' and ')}
      order by c.created_at desc limit $${params.length-1} offset $${params.length}`,params),
      query(`select count(*)::int total from crops c join farms f on f.id=c.farm_id where ${where.join(' and ')}`,cp)]);
    res.json({ok:true,data:r.rows,page,limit,total:cnt.rows[0].total});
  }catch(e){next(e);}
});

router.get('/crops/:id', requirePermission('crops:read'), async(req,res,next)=>{
  try{
    const crop=(await query(`select c.*,f.name farm_name,f.address farm_address,u.name owner_name,u.email owner_email
      from crops c join farms f on f.id=c.farm_id join users u on u.id=c.user_id
      where c.id=$1 and c.deleted_at is null`,[req.params.id])).rows[0];
    if(!crop)throw new HttpError(404,'Crop not found');
    const [scans,audit]=await Promise.all([
      query(`select id,disease_name,confidence,status,created_at from disease_scans
        where crop_id=$1 order by created_at desc limit 30`,[crop.id]),
      query(`select a.*,u.name actor_name from audit_logs a left join users u on u.id=a.actor_id
        where a.entity_type='crop' and a.entity_id=$1 order by a.created_at desc limit 50`,[String(crop.id)])
    ]);
    res.json({ok:true,data:{...crop,scans:scans.rows,audit:audit.rows}});
  }catch(e){next(e);}
});

router.get('/listings', requirePermission('marketplace:read'), async(req,res,next)=>{
  try{const {page,limit,offset}=paging(req);const params=[];const where=['1=1'];
    if(req.query.q){params.push(`%${text(req.query.q)}%`);where.push(`(l.title ilike $${params.length} or u.name ilike $${params.length})`);}
    if(req.query.category){params.push(req.query.category);where.push(`l.category=$${params.length}`);}
    if(req.query.seller){params.push(`%${text(req.query.seller)}%`);where.push(`u.name ilike $${params.length}`);}
    if(req.query.status){params.push(req.query.status);where.push(`l.status=$${params.length}`);}
    if(req.query.from){params.push(req.query.from);where.push(`l.created_at >= $${params.length}::date`);}
    if(req.query.to){params.push(req.query.to);where.push(`l.created_at < ($${params.length}::date + interval '1 day')`);}
    const cp=[...params];params.push(limit,offset);
    const [r,c]=await Promise.all([query(`select l.*,u.name seller_name,u.email seller_email,u.email_verified seller_verified,
      (select count(*)::int from listing_reports lr where lr.listing_id=l.id and lr.status='pending') report_count
      from listings l join users u on u.id=l.seller_id where ${where.join(' and ')}
      order by l.created_at desc limit $${params.length-1} offset $${params.length}`,params),
      query(`select count(*)::int total from listings l join users u on u.id=l.seller_id where ${where.join(' and ')}`,cp)]);
    res.json({ok:true,data:r.rows,page,limit,total:c.rows[0].total});
  }catch(e){next(e);}
});

router.get('/listings/:id', requirePermission('marketplace:read'), async(req,res,next)=>{
  try{const listing=(await query(`select l.*,u.name seller_name,u.email seller_email,u.phone seller_phone,
    u.avatar_url seller_avatar,u.email_verified seller_verified,u.address seller_address,u.created_at seller_member_since
    from listings l join users u on u.id=l.seller_id where l.id=$1`,[req.params.id])).rows[0];
    if(!listing)throw new HttpError(404,'Listing not found');
    const [reports,audit]=await Promise.all([query(`select r.*,u.name reporter_name from listing_reports r join users u on u.id=r.reporter_id where r.listing_id=$1 order by r.created_at desc`,[listing.id]),query(`select a.*,u.name actor_name from audit_logs a left join users u on u.id=a.actor_id where a.entity_type='listing' and a.entity_id=$1 order by a.created_at desc`,[listing.id])]);
    res.json({ok:true,data:{...listing,reports:reports.rows,audit:audit.rows}});
  }catch(e){next(e);}
});

router.patch('/listings/:id/moderate', requirePermission('marketplace:update'), async(req,res,next)=>{
  try{const status=req.body.status;if(!['active','inactive','rejected'].includes(status))throw new HttpError(400,'Invalid moderation status');
    if(status==='rejected'&&!text(req.body.reason))throw new HttpError(400,'Moderation reason is required');
    const before=(await query('select * from listings where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Listing not found');
    const after=(await query(`update listings set status=$1,active=$2,moderation_reason=$3,moderated_by=$4,
      moderated_at=now(),updated_at=now() where id=$5 returning *`,[status,status==='active',text(req.body.reason)||null,req.user.id,req.params.id])).rows[0];
    await writeAudit(req,{action:`listing.${status}`,entityType:'listing',entityId:after.id,reason:req.body.reason,before,after});
    res.json({ok:true,data:after});
  }catch(e){next(e);}
});

router.delete('/listings/:id', requirePermission('marketplace:delete'), async(req,res,next)=>{
  try{const before=(await query('select * from listings where id=$1 and deleted_at is null',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Listing not found');
    await query(`update listings set status='deleted',active=false,deleted_at=now(),moderation_reason=$1,moderated_by=$2,moderated_at=now(),updated_at=now() where id=$3`,[text(req.body?.reason)||null,req.user.id,req.params.id]);
    await writeAudit(req,{action:'listing.delete',entityType:'listing',entityId:req.params.id,reason:req.body?.reason,before});
    res.json({ok:true});
  }catch(e){next(e);}
});

router.post('/listings/:id/restore', requirePermission('marketplace:delete'), async(req,res,next)=>{
  try{const before=(await query('select * from listings where id=$1 and deleted_at is not null',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Deleted listing not found');
    const after=(await query(`update listings set status='inactive',active=false,deleted_at=null,moderation_reason=$1,moderated_by=$2,moderated_at=now(),updated_at=now() where id=$3 returning *`,[text(req.body?.reason)||'Restored',req.user.id,req.params.id])).rows[0];
    await writeAudit(req,{action:'listing.restore',entityType:'listing',entityId:after.id,reason:req.body?.reason,before,after});
    res.json({ok:true,data:after});
  }catch(e){next(e);}
});

router.get('/orders', requirePermission('orders:read'), async(req,res,next)=>{
  try{const {page,limit,offset}=paging(req);const params=[];const where=['1=1'];
    if(req.query.q){params.push(`%${text(req.query.q)}%`);where.push(`(o.order_number ilike $${params.length} or b.name ilike $${params.length} or s.name ilike $${params.length} or l.title ilike $${params.length})`);}
    if(req.query.status){params.push(req.query.status);where.push(`o.status=$${params.length}`);}
    if(req.query.from){params.push(req.query.from);where.push(`o.created_at >= $${params.length}::date`);}
    if(req.query.to){params.push(req.query.to);where.push(`o.created_at < ($${params.length}::date + interval '1 day')`);}
    const cp=[...params];params.push(limit,offset);
    const [r,c]=await Promise.all([query(`select o.*,l.title listing_title,l.images listing_images,l.unit,
      b.name buyer_name,b.email buyer_email,s.name seller_name,s.email seller_email
      from orders o join listings l on l.id=o.listing_id join users b on b.id=o.buyer_id join users s on s.id=o.seller_id
      where ${where.join(' and ')} order by o.created_at desc limit $${params.length-1} offset $${params.length}`,params),
      query(`select count(*)::int total from orders o join listings l on l.id=o.listing_id join users b on b.id=o.buyer_id join users s on s.id=o.seller_id where ${where.join(' and ')}`,cp)]);
    res.json({ok:true,data:r.rows,page,limit,total:c.rows[0].total});
  }catch(e){next(e);}
});

router.get('/orders/:id', requirePermission('orders:read'), async(req,res,next)=>{
  try{const order=(await query(`select o.*,l.title listing_title,l.images listing_images,l.unit,l.quantity listing_quantity,
      b.name buyer_name,b.email buyer_email,b.phone buyer_phone,s.name seller_name,s.email seller_email,s.phone seller_phone
      from orders o join listings l on l.id=o.listing_id join users b on b.id=o.buyer_id join users s on s.id=o.seller_id where o.id=$1`,[req.params.id])).rows[0];
    if(!order)throw new HttpError(404,'Order not found');
    const [timeline,inventory,notes,notifications,audit]=await Promise.all([
      query(`select h.*,u.name changed_by_name from order_status_history h left join users u on u.id=h.changed_by where h.order_id=$1 order by h.created_at`,[order.id]),
      query(`select e.*,u.name actor_name from inventory_events e left join users u on u.id=e.actor_id where e.order_id=$1 order by e.created_at`,[order.id]),
      query(`select n.*,u.name author_name from order_internal_notes n join users u on u.id=n.author_id where n.order_id=$1 order by n.created_at`,[order.id]),
      query(`select * from notifications where data->>'orderId'=$1 order by created_at`,[String(order.id)]),
      query(`select a.*,u.name actor_name from audit_logs a left join users u on u.id=a.actor_id where a.entity_type='order' and a.entity_id=$1 order by a.created_at`,[String(order.id)])
    ]);
    res.json({ok:true,data:{...order,timeline:timeline.rows,inventory:inventory.rows,internal_notes:notes.rows,notifications:notifications.rows,audit:audit.rows,next_statuses:TRANSITIONS[order.status]||[]}});
  }catch(e){next(e);}
});

router.patch('/orders/:id/status', requirePermission('orders:update'), async(req,res,next)=>{
  try{const reason=text(req.body.reason);if(!reason)throw new HttpError(400,'Reason is required');
    const result=await withTx(async client=>{
      const db=(sql,p)=>client.query(sql,p);const before=(await db('select * from orders where id=$1 for update',[req.params.id])).rows[0];
      if(!before)throw new HttpError(404,'Order not found');assertTransition(before.status,req.body.status);
      if(['cancelled','rejected'].includes(req.body.status)&&!before.inventory_restored_at){
        await db('update listings set quantity=quantity+$1,updated_at=now() where id=$2',[before.quantity,before.listing_id]);
        await db(`insert into inventory_events(listing_id,order_id,event_type,quantity,actor_id,reason) values($1,$2,'restore',$3,$4,$5) on conflict do nothing`,[before.listing_id,before.id,before.quantity,req.user.id,reason]);
      }
      const after=(await db(`update orders set status=$1,cancellation_reason=case when $1='cancelled' then $2 else cancellation_reason end,
        rejection_reason=case when $1='rejected' then $2 else rejection_reason end,
        inventory_restored_at=case when $1 in ('cancelled','rejected') then coalesce(inventory_restored_at,now()) else inventory_restored_at end,
        updated_at=now() where id=$3 returning *`,[req.body.status,reason,before.id])).rows[0];
      await db(`insert into order_status_history(order_id,from_status,to_status,changed_by,reason,metadata) values($1,$2,$3,$4,$5,$6::jsonb)`,[before.id,before.status,after.status,req.user.id,reason,JSON.stringify({admin:true})]);
      await db(`insert into notifications(user_id,type,title,body,data) values($1,'order',$2,$3,$4::jsonb),($5,'order',$2,$3,$4::jsonb)`,
        [before.buyer_id,`Order ${after.status}`,`Order ${after.order_number} is now ${after.status}`,JSON.stringify({orderId:after.id,status:after.status}),before.seller_id]);
      await writeAudit(req,{action:'order.status_update',entityType:'order',entityId:after.id,reason,before,after,db});
      return after;
    });res.json({ok:true,data:result});
  }catch(e){next(e);}
});

router.post('/orders/:id/notes', requirePermission('orders:update'), async(req,res,next)=>{
  try{const body=text(req.body.body);if(!body)throw new HttpError(400,'Note is required');
    const row=(await query(`insert into order_internal_notes(order_id,author_id,body) values($1,$2,$3) returning *`,[req.params.id,req.user.id,body])).rows[0];
    await writeAudit(req,{action:'order.note_add',entityType:'order',entityId:req.params.id,after:row});res.status(201).json({ok:true,data:row});
  }catch(e){next(e);}
});

router.get('/ai-usage', requirePermission('ai:read'), async(req,res,next)=>{
  try{const {page,limit,offset}=paging(req);const params=[];const where=["a.usage_type='scan'"];
    if(req.query.q){params.push(`%${text(req.query.q)}%`);where.push(`(u.name ilike $${params.length} or u.email ilike $${params.length})`);}
    if(req.query.status){params.push(req.query.status);where.push(`a.status=$${params.length}`);}
    if(req.query.from){params.push(req.query.from);where.push(`a.usage_date >= $${params.length}::date`);}
    if(req.query.to){params.push(req.query.to);where.push(`a.usage_date <= $${params.length}::date`);}
    const countParams=[...params];params.push(limit,offset);const [rows,total,stats]=await Promise.all([
    query(`select a.*,u.name user_name,u.email,p.code plan_code from ai_usage_records a join users u on u.id=a.user_id
      left join subscriptions s on s.user_id=u.id and s.status='active' and (s.ends_at is null or s.ends_at>now())
      left join subscription_plans p on p.id=s.plan_id where ${where.join(' and ')}
      order by a.created_at desc limit $${params.length-1} offset $${params.length}`,params),
    query(`select count(*)::int total from ai_usage_records a join users u on u.id=a.user_id where ${where.join(' and ')}`,countParams),
    query(`select count(*)::int total_scans,count(distinct user_id)::int users,
      count(*) filter(where usage_date=current_date)::int today from ai_usage_records where usage_type='scan'`)
  ]);res.json({ok:true,data:rows.rows,page,limit,total:total.rows[0].total,meta:stats.rows[0]});
  }catch(e){next(e);}
});

router.get('/audit-logs', requirePermission('audit:read'), async(req,res,next)=>{
  try{const {page,limit,offset}=paging(req);const params=[];const where=['1=1'];
    if(req.query.q){params.push(`%${text(req.query.q)}%`);where.push(`(a.action ilike $${params.length} or a.entity_type ilike $${params.length} or u.name ilike $${params.length})`);}
    if(req.query.action){params.push(req.query.action);where.push(`a.action=$${params.length}`);}
    if(req.query.entity_type){params.push(req.query.entity_type);where.push(`a.entity_type=$${params.length}`);}
    if(req.query.from){params.push(req.query.from);where.push(`a.created_at >= $${params.length}::date`);}
    if(req.query.to){params.push(req.query.to);where.push(`a.created_at < ($${params.length}::date + interval '1 day')`);}
    const cp=[...params];params.push(limit,offset);const [r,c]=await Promise.all([
      query(`select a.*,u.name actor_name,u.email actor_email from audit_logs a left join users u on u.id=a.actor_id where ${where.join(' and ')} order by a.created_at desc limit $${params.length-1} offset $${params.length}`,params),
      query(`select count(*)::int total from audit_logs a left join users u on u.id=a.actor_id where ${where.join(' and ')}`,cp)
    ]);res.json({ok:true,data:r.rows,page,limit,total:c.rows[0].total});
  }catch(e){next(e);}
});

router.get('/settings', requirePermission('settings:read'), async(_req,res,next)=>{try{const {rows}=await query('select * from app_settings order by key');res.json({ok:true,data:rows});}catch(e){next(e);}});
router.patch('/settings/:key', requirePermission('settings:update'), async(req,res,next)=>{try{
  if(!Object.prototype.hasOwnProperty.call(req.body,'value'))throw new HttpError(400,'Setting value is required');
  const before=(await query('select * from app_settings where key=$1',[req.params.key])).rows[0]||null;
  const {rows}=await query(`insert into app_settings(key,value,description,public,updated_by,updated_at)
    values($1,$2,$3,$4,$5,now()) on conflict(key) do update set value=excluded.value,
    description=coalesce(excluded.description,app_settings.description),public=excluded.public,
    updated_by=excluded.updated_by,updated_at=now() returning *`,
    [req.params.key,String(req.body.value),req.body.description||null,Boolean(req.body.public),req.user.id]);
  await writeAudit(req,{action:'setting.updated',entityType:'app_setting',entityId:req.params.key,before,after:rows[0],reason:req.body.reason||null});
  res.json({ok:true,data:rows[0]});
}catch(e){next(e);}});
router.put('/settings/:key', requirePermission('settings:update'), async(req,res,next)=>{try{
  const before=(await query('select * from app_settings where key=$1',[req.params.key])).rows[0]||null;
  const after=(await query(`insert into app_settings(key,value,description,public,updated_by) values($1,$2,$3,$4,$5)
    on conflict(key) do update set value=excluded.value,description=excluded.description,public=excluded.public,updated_by=excluded.updated_by,updated_at=now() returning *`,
    [req.params.key,String(req.body.value??''),req.body.description||null,!!req.body.public,req.user.id])).rows[0];
  await writeAudit(req,{action:'settings.update',entityType:'setting',entityId:req.params.key,reason:req.body.reason,before,after});
  res.json({ok:true,data:after});
}catch(e){next(e);}});

module.exports = router;

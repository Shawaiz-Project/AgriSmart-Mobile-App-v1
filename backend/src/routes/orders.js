const router=require('express').Router();
const {query,withTx}=require('../db/pool');
const {requireAuth}=require('../middleware/auth');
const {validate}=require('../middleware/validate');
const {orderCreateSchema,orderStatusSchema}=require('../validators/schemas');
const {HttpError}=require('../middleware/error');
const {assertTransition,nextForActor}=require('../services/order-state');

router.use(requireAuth);
const orderSelect=`select o.*,l.title listing_title,l.images listing_images,l.unit,l.status listing_status,
  b.name buyer_name,b.email buyer_email,b.phone buyer_phone,s.name seller_name,s.email seller_email,s.phone seller_phone
  from orders o join listings l on l.id=o.listing_id join users b on b.id=o.buyer_id join users s on s.id=o.seller_id`;
async function list(req,res,next,role){try{
  const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(60,Math.max(1,Number(req.query.limit)||20)),ps=[req.user.id],w=[role==='selling'?'o.seller_id=$1':'o.buyer_id=$1'];
  if(req.query.status){ps.push(req.query.status);w.push(`o.status=$${ps.length}`);}const cp=[...ps];ps.push(limit,(page-1)*limit);
  const [rows,total]=await Promise.all([query(`${orderSelect} where ${w.join(' and ')} order by o.created_at desc limit $${ps.length-1} offset $${ps.length}`,ps),query(`select count(*)::int total from orders o where ${w.join(' and ')}`,cp)]);
  res.json({ok:true,data:rows.rows,page,limit,total:total.rows[0].total});
}catch(e){next(e);}}
router.get('/',(req,res,next)=>list(req,res,next,req.query.role==='seller'?'selling':'buying'));
router.get('/buying',(req,res,next)=>list(req,res,next,'buying'));
router.get('/selling',(req,res,next)=>list(req,res,next,'selling'));

router.get('/:id',async(req,res,next)=>{try{
  const order=(await query(`${orderSelect} where o.id=$1 and (o.buyer_id=$2 or o.seller_id=$2)`,[req.params.id,req.user.id])).rows[0];if(!order)throw new HttpError(404,'Order not found');
  const [timeline,inventory]=await Promise.all([query(`select h.*,u.name changed_by_name from order_status_history h left join users u on u.id=h.changed_by where h.order_id=$1 order by h.created_at`,[order.id]),query(`select * from inventory_events where order_id=$1 order by created_at`,[order.id])]);
  res.json({ok:true,data:{...order,timeline:timeline.rows,inventory:inventory.rows,next_actions:nextForActor(order,req.user)}});
}catch(e){next(e);}});

router.post('/',validate(orderCreateSchema),async(req,res,next)=>{try{
  const b=req.body;const result=await withTx(async client=>{
    const existing=(await client.query('select * from orders where buyer_id=$1 and idempotency_key=$2',[req.user.id,b.idempotency_key])).rows[0];if(existing)return{order:existing,replayed:true};
    const listing=(await client.query('select * from listings where id=$1 for update',[b.listing_id])).rows[0];
    if(!listing||listing.deleted_at)throw new HttpError(404,'Listing not found');
    if(!listing.active||listing.status!=='active')throw new HttpError(409,'Listing is unavailable');
    if(listing.seller_id===req.user.id)throw new HttpError(400,'You cannot order your own listing');
    const qty=Number(b.quantity),stock=Number(listing.quantity),minimum=Number(listing.minimum_order_quantity||1);
    if(qty<=0)throw new HttpError(400,'Quantity must be greater than zero');
    if(qty<minimum)throw new HttpError(400,`Minimum order quantity is ${minimum}`);
    if(qty>stock)throw new HttpError(409,'Requested quantity exceeds available stock');
    const unitPrice=Number(listing.price),subtotal=Number((unitPrice*qty).toFixed(2)),delivery=Number(listing.delivery_charge||0),total=Number((subtotal+delivery).toFixed(2));
    const sequence=(await client.query(`select nextval('order_number_seq') value`)).rows[0].value;const orderNumber=`AGR-${new Date().getFullYear()}-${String(sequence).padStart(6,'0')}`;
    const order=(await client.query(`insert into orders(order_number,buyer_id,seller_id,listing_id,quantity,unit_price,subtotal,delivery_charges,total,status,
      shipping_name,shipping_phone,shipping_province,shipping_district,shipping_city,shipping_address,buyer_note,notes,idempotency_key)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending',$10,$11,$12,$13,$14,$15,$16,$16,$17) returning *`,
      [orderNumber,req.user.id,listing.seller_id,listing.id,qty,unitPrice,subtotal,delivery,total,b.shipping_name,b.shipping_phone,b.shipping_province,b.shipping_district,b.shipping_city,b.shipping_address,b.buyer_note||null,b.idempotency_key])).rows[0];
    await client.query('update listings set quantity=quantity-$1,updated_at=now() where id=$2',[qty,listing.id]);
    await client.query(`insert into inventory_reservations(listing_id,order_id,quantity,status) values($1,$2,$3,'reserved')`,[listing.id,order.id,qty]);
    await client.query(`insert into inventory_events(listing_id,order_id,event_type,quantity,actor_id,reason) values($1,$2,'reserve',$3,$4,'Order placed')`,[listing.id,order.id,qty,req.user.id]);
    await client.query(`insert into order_status_history(order_id,from_status,to_status,changed_by,reason) values($1,null,'pending',$2,'Order placed')`,[order.id,req.user.id]);
    await client.query(`insert into notifications(user_id,type,title,body,data) values($1,'order','New order received',$2,$3::jsonb)`,[listing.seller_id,`${orderNumber} for ${listing.title}`,JSON.stringify({orderId:order.id,orderNumber,status:'pending'})]);
    return{order,replayed:false};
  });const complete=(await query(`${orderSelect} where o.id=$1`,[result.order.id])).rows[0];res.status(result.replayed?200:201).json({ok:true,data:complete,replayed:result.replayed});
}catch(e){next(e);}});

async function changeStatus(req,res,next,forcedStatus=null){try{
  const requested=forcedStatus||req.body.status;const result=await withTx(async client=>{
    const order=(await client.query('select * from orders where id=$1 for update',[req.params.id])).rows[0];if(!order)throw new HttpError(404,'Order not found');
    const allowed=nextForActor(order,req.user);if(!allowed.includes(requested))throw new HttpError(403,'This status action is not available to you');
    assertTransition(order.status,requested);const reason=String(req.body.reason||'').trim();
    if(['rejected','cancelled'].includes(requested)&&!reason)throw new HttpError(400,'Reason is required');
    if(requested==='shipped'&&(!String(req.body.courier||'').trim()||!String(req.body.tracking_number||'').trim()))throw new HttpError(400,'Courier and tracking number are required');
    if(['rejected','cancelled'].includes(requested)&&!order.inventory_restored_at){
      await client.query('update listings set quantity=quantity+$1,updated_at=now() where id=$2',[order.quantity,order.listing_id]);
      await client.query(`insert into inventory_events(listing_id,order_id,event_type,quantity,actor_id,reason) values($1,$2,'restore',$3,$4,$5) on conflict do nothing`,[order.listing_id,order.id,order.quantity,req.user.id,reason]);
      await client.query(`update inventory_reservations set status='released',released_at=now() where order_id=$1 and status='reserved'`,[order.id]);
    }
    if(requested==='completed')await client.query(`update inventory_reservations set status='committed' where order_id=$1 and status='reserved'`,[order.id]);
    const updated=(await client.query(`update orders set status=$1,
      rejection_reason=case when $1='rejected' then $2 else rejection_reason end,
      cancellation_reason=case when $1='cancelled' then $2 else cancellation_reason end,
      seller_note=coalesce($3,seller_note),courier=coalesce($4,courier),tracking_number=coalesce($5,tracking_number),
      inventory_restored_at=case when $1 in ('rejected','cancelled') then coalesce(inventory_restored_at,now()) else inventory_restored_at end,updated_at=now()
      where id=$6 returning *`,[requested,reason||null,req.body.seller_note||null,req.body.courier||null,req.body.tracking_number||null,order.id])).rows[0];
    await client.query(`insert into order_status_history(order_id,from_status,to_status,changed_by,reason,metadata) values($1,$2,$3,$4,$5,$6::jsonb)`,[order.id,order.status,requested,req.user.id,reason||null,JSON.stringify({courier:req.body.courier||null,tracking:req.body.tracking_number||null})]);
    const target=req.user.id===order.buyer_id?order.seller_id:order.buyer_id;
    await client.query(`insert into notifications(user_id,type,title,body,data) values($1,'order',$2,$3,$4::jsonb)`,[target,`Order ${requested}`,`${order.order_number} is now ${requested}`,JSON.stringify({orderId:order.id,orderNumber:order.order_number,status:requested})]);
    return updated;
  });res.json({ok:true,data:result});
}catch(e){next(e);}}
router.patch('/:id/status',validate(orderStatusSchema),(req,res,next)=>changeStatus(req,res,next));
router.post('/:id/cancel',(req,res,next)=>changeStatus(req,res,next,'cancelled'));

module.exports=router;

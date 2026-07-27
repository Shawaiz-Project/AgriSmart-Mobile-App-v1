const router=require('express').Router();
const multer=require('multer');
const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const {query}=require('../db/pool');
const {requireAuth}=require('../middleware/auth');
const {validate}=require('../middleware/validate');
const {listingSchema}=require('../validators/schemas');
const {HttpError}=require('../middleware/error');
const {writeAudit}=require('../services/audit');
const publicListingDir=path.resolve(process.env.PUBLIC_UPLOAD_DIR||'./uploads/public','listings');
fs.mkdirSync(publicListingDir,{recursive:true});
const imageExtensions={ 'image/jpeg':'.jpg','image/jpg':'.jpg','image/png':'.png','image/webp':'.webp' };
const imageUpload=multer({
  storage:multer.diskStorage({
    destination:(_req,_file,cb)=>cb(null,publicListingDir),
    filename:(_req,file,cb)=>{
      const extension=imageExtensions[String(file.mimetype).toLowerCase()];
      cb(null,`${crypto.randomUUID()}${extension||''}`);
    },
  }),
  limits:{fileSize:Number(process.env.MAX_LISTING_IMAGE_MB||6)*1024*1024},
  fileFilter:(_req,file,cb)=>imageExtensions[String(file.mimetype).toLowerCase()]?cb(null,true):cb(new HttpError(400,'Only JPEG, PNG, and WebP listing images are supported')),
});

const clean=v=>String(v||'').trim();
function paging(req){const page=Math.max(1,Number(req.query.page)||1);const limit=Math.min(60,Math.max(1,Number(req.query.limit)||20));return{page,limit,offset:(page-1)*limit};}
function filters(req,own=false){
  const ps=[];const w=[own?'l.seller_id=$1':`l.status='active' and l.active=true and l.deleted_at is null`];if(own)ps.push(req.user.id);
  if(req.query.q){ps.push(`%${clean(req.query.q)}%`);w.push(`(l.title ilike $${ps.length} or l.description ilike $${ps.length} or u.name ilike $${ps.length})`);}
  if(req.query.category){ps.push(req.query.category);w.push(`l.category=$${ps.length}`);}
  if(req.query.location){ps.push(`%${clean(req.query.location)}%`);w.push(`l.location ilike $${ps.length}`);}
  if(req.query.seller_id){ps.push(req.query.seller_id);w.push(`l.seller_id=$${ps.length}`);}
  return{ps,w};
}
const listingSelect=`select l.*,u.name seller_name,u.avatar_url seller_avatar,u.email_verified seller_verified,
  u.address seller_location,u.created_at seller_member_since,
  (select f.name from farms f where f.user_id=l.seller_id and f.active and f.deleted_at is null order by f.created_at limit 1) seller_farm
  from listings l join users u on u.id=l.seller_id`;

router.get('/',async(req,res,next)=>{try{
  const {page,limit,offset}=paging(req);const {ps,w}=filters(req);const cp=[...ps];ps.push(limit,offset);
  const [rows,total]=await Promise.all([query(`${listingSelect} where ${w.join(' and ')} order by l.created_at desc limit $${ps.length-1} offset $${ps.length}`,ps),query(`select count(*)::int total from listings l join users u on u.id=l.seller_id where ${w.join(' and ')}`,cp)]);
  res.json({ok:true,data:rows.rows,page,limit,total:total.rows[0].total});
}catch(e){next(e);}});

router.get('/mine',requireAuth,async(req,res,next)=>{try{
  const {page,limit,offset}=paging(req);const {ps,w}=filters(req,true);const cp=[...ps];ps.push(limit,offset);
  const [rows,total]=await Promise.all([query(`${listingSelect} where ${w.join(' and ')} order by l.created_at desc limit $${ps.length-1} offset $${ps.length}`,ps),query(`select count(*)::int total from listings l join users u on u.id=l.seller_id where ${w.join(' and ')}`,cp)]);
  res.json({ok:true,data:rows.rows,page,limit,total:total.rows[0].total});
}catch(e){next(e);}});

router.post('/images',requireAuth,imageUpload.array('images',5),async(req,res,next)=>{try{
  if(!req.files?.length)throw new HttpError(400,'Select at least one JPEG, PNG, or WebP image');
  const images=req.files.map(file=>`/media/listings/${path.basename(file.path)}`);
  await writeAudit(req,{action:'listing.images_uploaded',entityType:'listing_image',entityId:req.user.id,after:{count:images.length}});
  res.status(201).json({ok:true,data:images});
}catch(e){for(const file of req.files||[])fs.promises.unlink(file.path).catch(()=>{});next(e);}});

router.get('/:id',async(req,res,next)=>{try{
  const listing=(await query(`${listingSelect} where l.id=$1 and l.deleted_at is null`,[req.params.id])).rows[0];if(!listing)throw new HttpError(404,'Listing not found');
  const [similar,others,reports]=await Promise.all([
    query(`${listingSelect} where l.id<>$1 and l.category=$2 and l.status='active' and l.active and l.deleted_at is null order by l.created_at desc limit 6`,[listing.id,listing.category]),
    query(`${listingSelect} where l.id<>$1 and l.seller_id=$2 and l.status='active' and l.active and l.deleted_at is null order by l.created_at desc limit 6`,[listing.id,listing.seller_id]),
    query(`select count(*)::int count from listing_reports where listing_id=$1 and status='pending'`,[listing.id])
  ]);
  res.json({ok:true,data:{...listing,stock_state:Number(listing.quantity)>0?'in_stock':'out_of_stock',similar_listings:similar.rows,seller_listings:others.rows,report_count:reports.rows[0].count}});
}catch(e){next(e);}});

router.post('/',requireAuth,validate(listingSchema),async(req,res,next)=>{try{
  const b=req.body;const row=(await query(`insert into listings(seller_id,title,category,description,price,unit,quantity,minimum_order_quantity,delivery_charge,location,images,active,status)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13) returning *`,[req.user.id,b.title,b.category,b.description,b.price,b.unit,b.quantity,b.minimum_order_quantity,b.delivery_charge,b.location,JSON.stringify(b.images||[]),b.active,b.active?'active':'inactive'])).rows[0];
  res.status(201).json({ok:true,data:row});
}catch(e){next(e);}});

async function update(req,res,next){try{
  const b=req.body;const before=(await query('select * from listings where id=$1 and seller_id=$2 and deleted_at is null',[req.params.id,req.user.id])).rows[0];if(!before)throw new HttpError(404,'Listing not found');
  const after=(await query(`update listings set title=$1,category=$2,description=$3,price=$4,unit=$5,quantity=$6,
    minimum_order_quantity=$7,delivery_charge=$8,location=$9,images=$10::jsonb,active=$11,status=$12,updated_at=now()
    where id=$13 and seller_id=$14 returning *`,[b.title,b.category,b.description,b.price,b.unit,b.quantity,b.minimum_order_quantity,b.delivery_charge,b.location,JSON.stringify(b.images||[]),b.active,b.active?'active':'inactive',req.params.id,req.user.id])).rows[0];
  res.json({ok:true,data:after});
}catch(e){next(e);}}
router.put('/:id',requireAuth,validate(listingSchema),update);
router.patch('/:id',requireAuth,validate(listingSchema),update);

router.delete('/:id',requireAuth,async(req,res,next)=>{try{
  const row=(await query(`update listings set active=false,status='deleted',deleted_at=now(),updated_at=now() where id=$1 and seller_id=$2 and deleted_at is null returning *`,[req.params.id,req.user.id])).rows[0];
  if(!row)throw new HttpError(404,'Listing not found');
  await writeAudit(req,{action:'listing.delete',entityType:'listing',entityId:row.id,reason:clean(req.body?.reason)||'Deleted by seller',after:row});
  res.json({ok:true});
}catch(e){next(e);}});

router.post('/:id/report',requireAuth,async(req,res,next)=>{try{
  const reason=clean(req.body.reason);if(!reason)throw new HttpError(400,'Report reason is required');
  const listing=(await query('select id,seller_id from listings where id=$1 and deleted_at is null',[req.params.id])).rows[0];if(!listing)throw new HttpError(404,'Listing not found');
  if(listing.seller_id===req.user.id)throw new HttpError(400,'You cannot report your own listing');
  const existing=await query(`select id from listing_reports where listing_id=$1 and reporter_id=$2 and status='pending'`,[listing.id,req.user.id]);if(existing.rowCount)throw new HttpError(409,'You already have a pending report');
  const row=(await query(`insert into listing_reports(listing_id,reporter_id,reason,details) values($1,$2,$3,$4) returning *`,[listing.id,req.user.id,reason,clean(req.body.details)||null])).rows[0];
  await writeAudit(req,{action:'listing.report',entityType:'listing',entityId:listing.id,reason,data:{reportId:row.id}});
  res.status(201).json({ok:true,data:row});
}catch(e){next(e);}});

module.exports=router;

const router = require('express').Router();
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const axios = require('axios');
const cheerio = require('cheerio');
const XLSX = require('xlsx');
const { query, withTx } = require('../db/pool');
const { requirePermission } = require('../middleware/permissions');
const { HttpError } = require('../middleware/error');
const { writeAudit } = require('../services/audit');
const { extractMarketDocument } = require('../services/ai-provider');

const privateRoot=path.resolve(process.env.PRIVATE_UPLOAD_DIR||'./private-uploads');
const importDir=path.join(privateRoot,'amis');
fs.mkdirSync(importDir,{recursive:true});
const allowed=new Set([
  'text/csv','application/csv','application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/pdf','image/jpeg','image/png','image/webp'
]);
const upload=multer({
  dest:importDir,
  limits:{fileSize:Number(process.env.MAX_IMPORT_MB||10)*1024*1024},
  fileFilter:(_req,file,cb)=>allowed.has(file.mimetype)?cb(null,true):cb(new HttpError(400,'Unsupported import file type')),
});
const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
const number=v=>{if(v==null||v==='')return null;const n=Number(String(v).replace(/,/g,''));return Number.isFinite(n)?n:null;};
const date=v=>{if(!v)return null;const d=v instanceof Date?v:new Date(v);return Number.isNaN(d.getTime())?null:d.toISOString().slice(0,10);};
function page(req){const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||25));return{page,limit,offset:(page-1)*limit};}
function normalized(row,mapping={}){
  const get=(key,...aliases)=>{const mapped=mapping[key];if(mapped&&row[mapped]!=null)return row[mapped];for(const a of [key,...aliases]){const found=Object.keys(row).find(k=>clean(k).toLowerCase().replace(/[^a-z0-9]+/g,'_')===a);if(found)return row[found];}return null;};
  const out={
    commodity:clean(get('commodity','crop','item')),variety:clean(get('variety')),
    province:clean(get('province')),district:clean(get('district')),city:clean(get('city')),
    market:clean(get('market','market_name')),minimum_price:number(get('minimum_price','min_price','minimum')),
    maximum_price:number(get('maximum_price','max_price','maximum')),average_price:number(get('average_price','avg_price','average','modal_price')),
    unit:clean(get('unit'))||'100kg',price_date:date(get('price_date','date')),
    source_name:clean(get('source_name','source'))||'Admin import',
  };
  if(out.average_price==null&&out.minimum_price!=null&&out.maximum_price!=null)out.average_price=Number(((out.minimum_price+out.maximum_price)/2).toFixed(2));
  return out;
}
function validateRow(r){
  const errors=[];if(!r.commodity)errors.push('Commodity is required');if(!r.market&&!r.city)errors.push('Market or city is required');
  if(!r.price_date)errors.push('Valid price date is required');
  for(const k of ['minimum_price','maximum_price','average_price'])if(r[k]!=null&&r[k]<0)errors.push(`${k} cannot be negative`);
  if(r.minimum_price!=null&&r.maximum_price!=null&&r.minimum_price>r.maximum_price)errors.push('Minimum price cannot exceed maximum price');
  if(r.minimum_price==null&&r.maximum_price==null&&r.average_price==null)errors.push('At least one price is required');
  return errors;
}
async function checksum(file){const hash=crypto.createHash('sha256');hash.update(await fsp.readFile(file));return hash.digest('hex');}
function spreadsheetRows(file,mime){
  const book=XLSX.readFile(file,{cellDates:true,raw:false});const sheet=book.Sheets[book.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet,{defval:''});
}
async function fetchLiveAmisRows() {
  let response;
  const sources=[process.env.AMIS_SOURCE_URL,'http://www.amis.pk/','https://www.amis.pk/'].filter(Boolean);
  let lastError;
  for(const source of sources) {
    try { response=await axios.get(source,{timeout:20000,headers:{'User-Agent':'AgriSmart AMIS synchronization/1.0'}}); break; }
    catch(error) { lastError=error; }
  }
  if(!response) throw lastError||new HttpError(502,'AMIS source is unavailable');
  const $=cheerio.load(response.data);const rows=[];
  $('table tr').each((_index,row)=>{
    const cells=$(row).find('td').map((_i,cell)=>clean($(cell).text())).get();
    if(cells.length<3)return;
    const numeric=cells.slice(1).map((value)=>number(value)).filter((value)=>value!=null&&value>=0);
    if(!cells[0]||!numeric.length)return;
    const sorted=[...numeric].sort((a,b)=>a-b);
    const minimum=sorted[0],maximum=sorted[sorted.length-1],average=sorted.length>=3?sorted[Math.floor(sorted.length/2)]:Number(((minimum+maximum)/2).toFixed(2));
    const market=cells.slice(1).find((value)=>number(value)==null)||'AMIS Market';
    rows.push({commodity:cells[0],market,city:null,minimum_price:minimum,maximum_price:maximum,average_price:average,unit:'100kg',price_date:new Date().toISOString().slice(0,10),source_name:'AMIS Pakistan live'});
  });
  if(!rows.length)throw new HttpError(502,'AMIS returned no structured price rows');
  return rows.slice(0,5000);
}

router.get('/market-prices',requirePermission('amis:read'),async(req,res,next)=>{try{
  const {page:p,limit,offset}=page(req);const ps=[];const w=['1=1'];
  for(const [q,col] of [['q','commodity'],['commodity','commodity'],['variety','variety'],['province','province'],['district','district'],['city','city'],['market','market'],['source','source_name']]){
    if(req.query[q]){ps.push(`%${clean(req.query[q])}%`);w.push(`${col} ilike $${ps.length}`);}
  }
  if(req.query.published!=null&&req.query.published!==''){ps.push(req.query.published==='true');w.push(`published=$${ps.length}`);}
  if(req.query.from){ps.push(req.query.from);w.push(`price_date >= $${ps.length}::date`);}if(req.query.to){ps.push(req.query.to);w.push(`price_date <= $${ps.length}::date`);}
  if(req.query.deleted!=='true')w.push('deleted_at is null');const cp=[...ps];ps.push(limit,offset);
  const [rows,total,summary]=await Promise.all([
    query(`select * from amis_price_records where ${w.join(' and ')} order by price_date desc,commodity,market limit $${ps.length-1} offset $${ps.length}`,ps),
    query(`select count(*)::int total from amis_price_records where ${w.join(' and ')}`,cp),
    query(`select count(*)::int total_records,count(distinct commodity)::int commodities,count(distinct market)::int markets,max(updated_at) last_updated from amis_price_records where deleted_at is null`)
  ]);res.json({ok:true,data:rows.rows,page:p,limit,total:total.rows[0].total,meta:summary.rows[0]});
}catch(e){next(e);}});

router.post('/market-prices',requirePermission('amis:update'),async(req,res,next)=>{try{
  const data=normalized(req.body);const errors=validateRow(data);if(errors.length)throw new HttpError(400,errors.join('; '));
  const row=(await query(`insert into amis_price_records(commodity,variety,province,district,city,market,minimum_price,maximum_price,average_price,unit,price_date,source_name,published,created_by,original_input)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb) returning *`,
    [data.commodity,data.variety||null,data.province||null,data.district||null,data.city||null,data.market||null,data.minimum_price,data.maximum_price,data.average_price,data.unit,data.price_date,data.source_name,req.body.published===true,req.user.id,JSON.stringify(req.body)])).rows[0];
  await writeAudit(req,{action:'amis_price.create',entityType:'amis_price',entityId:row.id,reason:req.body.reason,after:row});res.status(201).json({ok:true,data:row});
}catch(e){next(e);}});

router.patch('/market-prices/:id',requirePermission('amis:update'),async(req,res,next)=>{try{
  const before=(await query('select * from amis_price_records where id=$1',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Price record not found');
  const data=normalized({...before,...req.body});const errors=validateRow(data);if(errors.length)throw new HttpError(400,errors.join('; '));
  const after=(await query(`update amis_price_records set commodity=$1,variety=$2,province=$3,district=$4,city=$5,market=$6,
    minimum_price=$7,maximum_price=$8,average_price=$9,unit=$10,price_date=$11,source_name=$12,published=coalesce($13,published),updated_at=now() where id=$14 returning *`,
    [data.commodity,data.variety||null,data.province||null,data.district||null,data.city||null,data.market||null,data.minimum_price,data.maximum_price,data.average_price,data.unit,data.price_date,data.source_name,typeof req.body.published==='boolean'?req.body.published:null,req.params.id])).rows[0];
  await writeAudit(req,{action:'amis_price.update',entityType:'amis_price',entityId:after.id,reason:req.body.reason,before,after});res.json({ok:true,data:after});
}catch(e){next(e);}});

router.delete('/market-prices/:id',requirePermission('amis:delete'),async(req,res,next)=>{try{
  const before=(await query('select * from amis_price_records where id=$1 and deleted_at is null',[req.params.id])).rows[0];if(!before)throw new HttpError(404,'Price record not found');
  await query('update amis_price_records set deleted_at=now(),deleted_by=$1,updated_at=now() where id=$2',[req.user.id,req.params.id]);
  await writeAudit(req,{action:'amis_price.delete',entityType:'amis_price',entityId:req.params.id,reason:req.body?.reason,before});res.json({ok:true});
}catch(e){next(e);}});

router.post('/market-prices/:id/restore',requirePermission('amis:delete'),async(req,res,next)=>{try{
  const after=(await query('update amis_price_records set deleted_at=null,deleted_by=null,updated_at=now() where id=$1 and deleted_at is not null returning *',[req.params.id])).rows[0];
  if(!after)throw new HttpError(404,'Deleted price record not found');await writeAudit(req,{action:'amis_price.restore',entityType:'amis_price',entityId:after.id,reason:req.body?.reason,after});res.json({ok:true,data:after});
}catch(e){next(e);}});

router.post('/market-prices/import',requirePermission('amis:import'),upload.single('file'),async(req,res,next)=>{try{
  if(!req.file)throw new HttpError(400,'Import file is required');
  const ext=path.extname(req.file.originalname).toLowerCase();const sourceType=ext==='.csv'?'csv':['.xls','.xlsx'].includes(ext)?ext.slice(1):ext==='.pdf'?'pdf':'image';
  const sum=await checksum(req.file.path);const storedKey=path.basename(req.file.path);
  const batch=(await query(`insert into amis_import_batches(original_filename,stored_file_path,mime_type,file_checksum,source_type,uploaded_by,import_status)
    values($1,$2,$3,$4,$5,$6,'parsing') returning *`,[req.file.originalname,storedKey,req.file.mimetype,sum,sourceType,req.user.id])).rows[0];
  let rawRows=[];let confidence=null;let notes=[];
  if(['csv','xls','xlsx'].includes(sourceType)){rawRows=spreadsheetRows(req.file.path,req.file.mimetype);}
  else{const extracted=await extractMarketDocument(req.file.path,req.file.mimetype);rawRows=extracted.records;confidence=extracted.confidence;notes=extracted.notes;}
  const mapping=req.body.mapping?JSON.parse(req.body.mapping):{};let valid=0,invalid=0,duplicates=0,conflicts=0;
  await withTx(async client=>{
    for(let i=0;i<rawRows.length;i++){const n=normalized(rawRows[i],mapping);const errors=validateRow(n);let status=errors.length?'invalid':'valid';let duplicate=null;
      if(!errors.length){duplicate=(await client.query(`select id,minimum_price,maximum_price,average_price from amis_price_records where commodity=$1 and coalesce(variety,'')=$2 and coalesce(market,'')=$3 and price_date=$4 and unit=$5 and source_name=$6 and deleted_at is null limit 1`,
        [n.commodity,n.variety||'',n.market||'',n.price_date,n.unit,n.source_name])).rows[0];
        if(duplicate){const same=Number(duplicate.minimum_price)===Number(n.minimum_price)&&Number(duplicate.maximum_price)===Number(n.maximum_price)&&Number(duplicate.average_price)===Number(n.average_price);status=same?'duplicate':'conflict';}}
      if(status==='valid')valid++;else if(status==='invalid')invalid++;else if(status==='duplicate')duplicates++;else conflicts++;
      await client.query(`insert into amis_import_rows(batch_id,row_number,original_data,normalized_data,validation_status,errors,duplicate_record_id)
        values($1,$2,$3::jsonb,$4::jsonb,$5,$6::jsonb,$7)`,[batch.id,i+1,JSON.stringify(rawRows[i]),JSON.stringify(n),status,JSON.stringify(errors),duplicate?.id||null]);
    }
    await client.query(`update amis_import_batches set total_rows=$1,valid_rows=$2,invalid_rows=$3,duplicate_rows=$4,
      import_status='validated',mapping_config=$5::jsonb,error_log=$6,updated_at=now() where id=$7`,[rawRows.length,valid,invalid,duplicates+conflicts,JSON.stringify(mapping),notes.join('\n')||null,batch.id]);
    if(confidence!=null)await client.query(`insert into amis_source_documents(batch_id,original_filename,stored_file_path,mime_type,file_checksum,extraction_confidence,extraction_status,uploaded_by)
      values($1,$2,$3,$4,$5,$6,'completed',$7)`,[batch.id,req.file.originalname,storedKey,req.file.mimetype,sum,confidence,req.user.id]);
  });
  await writeAudit(req,{action:'amis_import.upload',entityType:'amis_import',entityId:batch.id,after:{filename:req.file.originalname,total:rawRows.length,valid,invalid,duplicates,conflicts,confidence}});
  res.status(201).json({ok:true,data:{...batch,total_rows:rawRows.length,valid_rows:valid,invalid_rows:invalid,duplicate_rows:duplicates,conflict_rows:conflicts,confidence,requires_review:!['csv','xls','xlsx'].includes(sourceType)}});
}catch(e){if(req.file?.path)fsp.unlink(req.file.path).catch(()=>{});next(e);}});

router.get('/market-prices/imports',requirePermission('amis:read'),async(req,res,next)=>{try{
  const {page:p,limit,offset}=page(req);const params=[];const where=['1=1'];
  if(req.query.q){params.push(`%${clean(req.query.q)}%`);where.push(`b.original_filename ilike $${params.length}`);}
  if(req.query.status){params.push(req.query.status);where.push(`b.import_status=$${params.length}`);}
  if(req.query.source_type){params.push(req.query.source_type);where.push(`b.source_type=$${params.length}`);}
  const countParams=[...params];params.push(limit,offset);
  const {rows}=await query(`select b.*,u.name admin_name from amis_import_batches b left join users u on u.id=b.uploaded_by
    where ${where.join(' and ')} order by b.created_at desc limit $${params.length-1} offset $${params.length}`,params);
  const total=(await query(`select count(*)::int total from amis_import_batches b where ${where.join(' and ')}`,countParams)).rows[0].total;res.json({ok:true,data:rows,page:p,limit,total});
}catch(e){next(e);}});

router.get('/market-prices/imports/:id',requirePermission('amis:read'),async(req,res,next)=>{try{
  const batch=(await query(`select b.*,u.name admin_name from amis_import_batches b left join users u on u.id=b.uploaded_by where b.id=$1`,[req.params.id])).rows[0];if(!batch)throw new HttpError(404,'Import batch not found');
  const [rows,errors,docs]=await Promise.all([query('select * from amis_import_rows where batch_id=$1 order by row_number',[batch.id]),query('select * from amis_import_errors where batch_id=$1 order by row_number',[batch.id]),query('select id,original_filename,mime_type,extraction_confidence,extraction_status,created_at from amis_source_documents where batch_id=$1',[batch.id])]);
  res.json({ok:true,data:{...batch,rows:rows.rows,errors:errors.rows,source_documents:docs.rows}});
}catch(e){next(e);}});

router.post('/market-prices/imports/:id/publish',requirePermission('amis:import'),async(req,res,next)=>{try{
  const mode=['skip','replace','update'].includes(req.body.conflict_mode)?req.body.conflict_mode:'skip';
  const published=await withTx(async client=>{const batch=(await client.query('select * from amis_import_batches where id=$1 for update',[req.params.id])).rows[0];if(!batch)throw new HttpError(404,'Import batch not found');
    if(!['validated','parsed','mapping'].includes(batch.import_status))throw new HttpError(409,'Import batch is not ready to publish');
    const rows=(await client.query(`select * from amis_import_rows where batch_id=$1 and validation_status in ('valid','duplicate','conflict') order by row_number`,[batch.id])).rows;let count=0;
    for(const row of rows){const n=row.normalized_data;if(row.validation_status==='duplicate'&&mode==='skip')continue;if(row.validation_status==='conflict'&&mode==='skip')continue;
      let record;if(row.duplicate_record_id&&['replace','update'].includes(mode)){record=(await client.query(`update amis_price_records set commodity=$1,variety=$2,province=$3,district=$4,city=$5,market=$6,minimum_price=$7,maximum_price=$8,average_price=$9,unit=$10,price_date=$11,source_name=$12,published=true,import_batch_id=$13,original_input=$14::jsonb,updated_at=now() where id=$15 returning *`,
        [n.commodity,n.variety||null,n.province||null,n.district||null,n.city||null,n.market||null,n.minimum_price,n.maximum_price,n.average_price,n.unit,n.price_date,n.source_name,batch.id,JSON.stringify(row.original_data),row.duplicate_record_id])).rows[0];}
      else{record=(await client.query(`insert into amis_price_records(commodity,variety,province,district,city,market,minimum_price,maximum_price,average_price,unit,price_date,source_name,published,import_batch_id,created_by,original_input)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13,$14,$15::jsonb) returning *`,
        [n.commodity,n.variety||null,n.province||null,n.district||null,n.city||null,n.market||null,n.minimum_price,n.maximum_price,n.average_price,n.unit,n.price_date,n.source_name,batch.id,req.user.id,JSON.stringify(row.original_data)])).rows[0];}
      await client.query(`update amis_import_rows set validation_status='published',published_record_id=$1 where id=$2`,[record.id,row.id]);count++;
    }
    await client.query(`update amis_import_batches set import_status='published',published_rows=$1,published_by=$2,published_at=now(),updated_at=now() where id=$3`,[count,req.user.id,batch.id]);return count;});
  await writeAudit(req,{action:'amis_import.publish',entityType:'amis_import',entityId:req.params.id,reason:req.body.reason,data:{published,conflictMode:mode}});
  res.json({ok:true,data:{published_rows:published}});
}catch(e){next(e);}});

router.post('/market-prices/imports/:id/rollback',requirePermission('amis:delete'),async(req,res,next)=>{try{
  const reason=clean(req.body.reason);if(!reason)throw new HttpError(400,'Rollback reason is required');
  const removed=await withTx(async client=>{const batch=(await client.query('select * from amis_import_batches where id=$1 for update',[req.params.id])).rows[0];if(!batch)throw new HttpError(404,'Import batch not found');if(batch.import_status!=='published')throw new HttpError(409,'Only published imports can be rolled back');
    const result=await client.query('update amis_price_records set deleted_at=now(),deleted_by=$1,updated_at=now() where import_batch_id=$2 and deleted_at is null',[req.user.id,batch.id]);
    await client.query(`update amis_import_batches set import_status='rolled_back',rolled_back_by=$1,rolled_back_at=now(),updated_at=now() where id=$2`,[req.user.id,batch.id]);return result.rowCount;});
  await writeAudit(req,{action:'amis_import.rollback',entityType:'amis_import',entityId:req.params.id,reason,data:{records:removed}});res.json({ok:true,data:{rolled_back_rows:removed}});
}catch(e){next(e);}});

router.get('/market-prices/imports/:id/invalid.csv',requirePermission('amis:read'),async(req,res,next)=>{try{
  const rows=(await query(`select row_number,original_data,errors from amis_import_rows where batch_id=$1 and validation_status='invalid' order by row_number`,[req.params.id])).rows;
  const quote=v=>`"${String(v??'').replace(/"/g,'""')}"`;const body=['row_number,original_data,errors',...rows.map(r=>[r.row_number,JSON.stringify(r.original_data),JSON.stringify(r.errors)].map(quote).join(','))].join('\n');
  res.setHeader('Content-Type','text/csv');res.setHeader('Content-Disposition',`attachment; filename="invalid-${req.params.id}.csv"`);res.send(body);
}catch(e){next(e);}});

router.post('/market-prices/sync',requirePermission('amis:import'),async(req,res,next)=>{try{
  const started=(await query(`insert into sync_logs(source,status,message) values('AMIS','running','Live synchronization started') returning *`)).rows[0];
  let liveRows;
  try { liveRows=await fetchLiveAmisRows(); } catch(error) {
    await query(`update sync_logs set status='failed',message=$1,finished_at=now() where id=$2`,[error.message,started.id]);
    throw error;
  }
  let imported=0;
  for(const row of liveRows) {
    const existing=(await query(`select id from amis_price_records where commodity=$1 and source_name=$2 and deleted_at is null order by updated_at desc limit 1`,
      [row.commodity,row.source_name])).rows[0];
    if(existing) await query(`update amis_price_records set market=$1,city=$2,minimum_price=$3,maximum_price=$4,average_price=$5,price_date=$6,updated_at=now(),published=true where id=$7`,
      [row.market,row.city,row.minimum_price,row.maximum_price,row.average_price,row.price_date,existing.id]);
    else await query(`insert into amis_price_records(commodity,market,city,minimum_price,maximum_price,average_price,unit,price_date,source_name,published) values($1,$2,$3,$4,$5,$6,$7,$8,$9,true)`,
      [row.commodity,row.market,row.city,row.minimum_price,row.maximum_price,row.average_price,row.unit,row.price_date,row.source_name]);
    imported++;
  }
  const log=(await query(`update sync_logs set status='success',message='Live AMIS synchronization completed',rows_upserted=$1,finished_at=now() where id=$2 returning *`,[imported,started.id])).rows[0];
  await writeAudit(req,{action:'amis.sync',entityType:'sync_log',entityId:log.id,reason:req.body.reason,after:log});
  res.status(200).json({ok:true,data:log});
  }catch(e){next(e);}});

router.get('/market-prices/sync-logs',requirePermission('amis:read'),async(req,res,next)=>{try{
  const limit=Math.min(100,Math.max(1,Number(req.query.limit)||25));
  const {rows}=await query('select * from sync_logs order by started_at desc limit $1',[limit]);
  res.json({ok:true,data:rows});
}catch(e){next(e);}});

module.exports=router;

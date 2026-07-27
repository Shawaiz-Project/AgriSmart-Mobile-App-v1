const router = require('express').Router();
const bcrypt = require('bcryptjs');
const path = require('path');
const { query } = require('../db/pool');
const { requireAuth, requireAdmin, ADMIN_ROLES } = require('../middleware/auth');
const { requirePermission, ROLE_PERMISSIONS } = require('../middleware/permissions');
const { validate } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rate-limit');
const { HttpError } = require('../middleware/error');
const { sign } = require('../utils/jwt');
const { loginSchema } = require('../validators/schemas');

const userShape=(u)=>({id:u.id,name:u.name,email:u.email,role:u.role,phone:u.phone,address:u.address,avatar_url:u.avatar_url,locale:u.locale,email_verified:u.email_verified,created_at:u.created_at});

router.post('/auth/login',authLimiter,validate(loginSchema),async(req,res,next)=>{try{
  const user=(await query('select * from users where email=$1 and active=true and deleted_at is null',[req.body.email])).rows[0];
  if(!user||!(await bcrypt.compare(req.body.password,user.password_hash)))throw new HttpError(401,'Invalid credentials');
  if(!ADMIN_ROLES.includes(user.role))throw new HttpError(403,'Admin access required');
  res.json({ok:true,token:sign(user),user:userShape(user),permissions:ROLE_PERMISSIONS[user.role]||[]});
}catch(e){next(e);}});

router.get('/auth/me',requireAuth,requireAdmin,(req,res)=>res.json({ok:true,user:userShape(req.user),permissions:ROLE_PERMISSIONS[req.user.role]||[]}));

router.use(requireAuth,requireAdmin);

router.get('/subscription-payments/:id/proof',requirePermission('payments:read'),async(req,res,next)=>{try{
  const row=(await query('select protected_file_key from subscription_payments where id=$1',[req.params.id])).rows[0];
  if(!row?.protected_file_key)throw new HttpError(404,'Payment proof not found');
  const root=path.resolve(process.env.PRIVATE_UPLOAD_DIR||'./private-uploads','payment-proofs');
  res.sendFile(path.basename(row.protected_file_key),{root},err=>{if(err&&!res.headersSent)next(new HttpError(err.statusCode||404,'Payment proof not found'));});
}catch(e){next(e);}});

router.get('/disease-reports',requirePermission('ai:read'),async(req,res,next)=>{try{
  const limit=Math.min(100,Math.max(1,Number(req.query.limit)||25));const page=Math.max(1,Number(req.query.page)||1);
  const {rows}=await query(`select d.*,u.name owner_name,u.email,c.name crop_name from disease_scans d
    join users u on u.id=d.user_id left join crops c on c.id=d.crop_id order by d.created_at desc limit $1 offset $2`,[limit,(page-1)*limit]);
  const total=(await query('select count(*)::int total from disease_scans')).rows[0].total;
  res.json({ok:true,data:rows,page,limit,total});
}catch(e){next(e);}});

router.get('/notifications',requirePermission('notifications:read'),async(req,res,next)=>{try{
  const limit=Math.min(100,Math.max(1,Number(req.query.limit)||25));const page=Math.max(1,Number(req.query.page)||1);
  const {rows}=await query(`select n.*,u.name user_name,u.email from notifications n join users u on u.id=n.user_id
    order by n.created_at desc limit $1 offset $2`,[limit,(page-1)*limit]);
  const total=(await query('select count(*)::int total from notifications')).rows[0].total;
  res.json({ok:true,data:rows,page,limit,total});
}catch(e){next(e);}});

router.get('/security/policies',requirePermission('settings:read'),(_req,res)=>res.json({ok:true,data:{
  passwordMinLength:8,otpTtlMinutes:Number(process.env.OTP_TTL_MINUTES||10),
  adminRoles:ADMIN_ROLES,permissions:ROLE_PERMISSIONS,
}}));

router.use(require('./admin-dashboard'));
router.use(require('./admin-resources'));
router.use(require('./admin-amis'));
router.use(require('./admin-subscriptions'));

module.exports=router;

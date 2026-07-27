const router = require('express').Router();
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { query } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { HttpError } = require('../middleware/error');
const { profileUpdateSchema } = require('../validators/schemas');
router.use(requireAuth);
const avatarDir = path.resolve(process.env.PUBLIC_UPLOAD_DIR || './uploads/public', 'avatars');
fs.mkdirSync(avatarDir, { recursive: true });
const avatarExtensions = { 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, avatarDir),
    filename: (_req, file, callback) => {
      const extension = avatarExtensions[String(file.mimetype).toLowerCase()];
      callback(null, `${crypto.randomUUID()}${extension || ''}`);
    },
  }),
  limits: { fileSize: Number(process.env.MAX_AVATAR_IMAGE_MB || 4) * 1024 * 1024 },
  fileFilter: (_req, file, callback) => Boolean(avatarExtensions[String(file.mimetype).toLowerCase()])
    ? callback(null, true)
    : callback(new HttpError(400, 'Only JPEG, PNG, and WebP profile images are supported')),
});
router.get('/me', (req,res)=>res.json({ ok:true, user:req.user }));
router.post('/me/avatar', avatarUpload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) throw new HttpError(400, 'Select a JPEG, PNG, or WebP profile image');
    const avatarUrl = `/media/avatars/${path.basename(req.file.path)}`;
    const { rows } = await query(
      'update users set avatar_url=$1,updated_at=now() where id=$2 returning id,name,email,role,phone,address,avatar_url,locale,email_verified,created_at',
      [avatarUrl, req.user.id],
    );
    res.status(201).json({ ok: true, user: rows[0] });
  } catch (error) {
    if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
    next(error);
  }
});
router.put('/me', validate(profileUpdateSchema), async (req,res,next)=>{ try { const b=req.body; const fields=[]; const params=[]; let i=1; for (const [k,v] of Object.entries(b)) { fields.push(`${k}=$${i++}`); params.push(v); } if (!fields.length) return res.json({ ok:true, user:req.user }); params.push(req.user.id); const { rows } = await query(`update users set ${fields.join(', ')} where id=$${i} returning id,name,email,role,phone,address,avatar_url,locale,email_verified,created_at`, params); res.json({ ok:true, user:rows[0] }); } catch(e){ next(e);} });
router.patch('/me/push-token', async (req,res,next)=>{ try { if (!req.body?.token) throw new HttpError(400,'token required'); await query('update users set push_token=$1 where id=$2',[req.body.token,req.user.id]); res.json({ ok:true }); } catch(e){ next(e);} });
router.delete('/me/push-token', async (req,res,next)=>{ try { await query('update users set push_token=null where id=$1',[req.user.id]); res.json({ ok:true }); } catch(e){ next(e);} });
module.exports = router;

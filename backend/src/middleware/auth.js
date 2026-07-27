const jwt = require('jsonwebtoken');
const { query } = require('../db/pool');
const { HttpError } = require('./error');
const ADMIN_ROLES = ['admin','super_admin','moderator','support','analyst'];
async function requireAuth(req,_res,next){
  try {
    const auth = req.header('Authorization') || '';
    const [scheme, token] = auth.split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401,'Missing token');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await query('select id,name,email,role,phone,address,avatar_url,locale,email_verified,created_at from users where id=$1',[payload.sub]);
    if (!rows[0]) throw new HttpError(401,'Invalid session');
    req.user = rows[0]; req.token = token; next();
  } catch (e) { next(e.name === 'TokenExpiredError' || e.name === 'JsonWebTokenError' ? new HttpError(401,'Invalid or expired token') : e); }
}
const requireRole = (...roles) => (req,_res,next)=> !req.user ? next(new HttpError(401,'Not authenticated')) : roles.includes(req.user.role) ? next() : next(new HttpError(403,'Access denied'));
module.exports = { requireAuth, requireRole, requireAdmin: requireRole(...ADMIN_ROLES), ADMIN_ROLES };

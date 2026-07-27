const { HttpError } = require('./error');

const ROLE_PERMISSIONS = {
  super_admin: ['*'],
  admin: ['dashboard:*','users:*','farms:*','crops:*','marketplace:*','orders:*','amis:*','subscriptions:*','payments:*','ai:*','notifications:*','support:*','audit:read','settings:*'],
  moderator: ['dashboard:read','users:read','farms:read','crops:read','marketplace:*','orders:read','orders:update','amis:read','ai:read','audit:read'],
  support: ['dashboard:read','users:read','orders:read','subscriptions:read','payments:read','notifications:read','support:*','audit:read'],
  analyst: ['dashboard:read','users:read','farms:read','crops:read','marketplace:read','orders:read','amis:read','subscriptions:read','payments:read','ai:read','audit:read'],
};

function hasPermission(role, permission) {
  const allowed = ROLE_PERMISSIONS[role] || [];
  if (allowed.includes('*') || allowed.includes(permission)) return true;
  const [moduleName] = permission.split(':');
  return allowed.includes(`${moduleName}:*`);
}

const requirePermission = (permission) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Not authenticated'));
  return hasPermission(req.user.role, permission)
    ? next()
    : next(new HttpError(403, 'Permission denied'));
};

module.exports = { ROLE_PERMISSIONS, hasPermission, requirePermission };


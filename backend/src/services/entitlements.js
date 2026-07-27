const { query } = require('../db/pool');
const { HttpError } = require('../middleware/error');

async function getEntitlements(userId, db = query) {
  const active = (await db(
    `select p.*,s.id as subscription_id,s.ends_at
     from subscriptions s join subscription_plans p on p.id=s.plan_id
     where s.user_id=$1 and s.status='active' and (s.ends_at is null or s.ends_at>now())
     order by s.started_at desc limit 1`,
    [userId],
  )).rows[0] || (await db(`select * from subscription_plans where code='free' limit 1`)).rows[0];
  if (!active) throw new HttpError(503, 'Subscription entitlements are unavailable');
  return active;
}

function requireEntitlement(field, message) {
  return async (req, _res, next) => {
    try {
      const plan = await getEntitlements(req.user.id);
      if (!plan[field]) throw new HttpError(403, message || 'Your plan does not include this feature');
      req.entitlements = plan;
      next();
    } catch (error) { next(error); }
  };
}

module.exports = { getEntitlements, requireEntitlement };

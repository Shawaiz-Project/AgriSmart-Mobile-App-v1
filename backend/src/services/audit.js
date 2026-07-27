const { query } = require('../db/pool');

async function writeAudit(req, {
  action, entityType, entityId = null, reason = null,
  before = null, after = null, data = {}, success = true, db = query,
}) {
  const actorId = req?.user?.id || null;
  const ip = req?.ip || req?.socket?.remoteAddress || null;
  const userAgent = req?.header?.('user-agent') || null;
  const requestId = req?.requestId || null;
  await db(
    `insert into audit_logs
      (actor_id,action,entity_type,entity_id,data,ip,request_id,reason,before_data,after_data,user_agent,success)
     values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12)`,
    [actorId, action, entityType, entityId ? String(entityId) : null,
      JSON.stringify(data || {}), ip, requestId, reason,
      before == null ? null : JSON.stringify(before),
      after == null ? null : JSON.stringify(after), userAgent, success]
  );
}

module.exports = { writeAudit };


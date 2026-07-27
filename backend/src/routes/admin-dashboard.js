const router = require('express').Router();
const { query } = require('../db/pool');
const { requirePermission } = require('../middleware/permissions');

function range(req) {
  const to = req.query.to ? new Date(req.query.to) : new Date();
  const from = req.query.from ? new Date(req.query.from) : new Date(to.getTime() - 29 * 86400000);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    const error = new Error('Invalid date range'); error.status = 400; throw error;
  }
  return [from, to];
}

router.get('/dashboard', requirePermission('dashboard:read'), async (req,res,next) => {
  try {
    const [from,to] = range(req);
    const [
      users, farms, crops, listings, orders, payments, subscriptions,
      scans, amis, latestSync, failedImports, tickets,
      registrations, recentOrders, pendingPayments, recentImports, activity,
      userSeries, orderSeries, revenueSeries,
    ] = await Promise.all([
      query(`select
        count(*) filter (where deleted_at is null)::int total_users,
        count(*) filter (where role='farmer' and deleted_at is null)::int farmers,
        count(*) filter (where role='buyer' and deleted_at is null)::int buyers,
        count(*) filter (where email_verified and deleted_at is null)::int verified_users
        from users`),
      query(`select count(*) filter (where active and deleted_at is null)::int active_farms from farms`),
      query(`select count(*) filter (where active and deleted_at is null)::int active_crops from crops`),
      query(`select count(*) filter (where deleted_at is null)::int marketplace_listings,
                    count(*) filter (where status='active' and active and deleted_at is null)::int active_listings
             from listings`),
      query(`select
        count(*) filter (where status='pending')::int pending_orders,
        count(*) filter (where status='completed')::int completed_orders,
        count(*) filter (where status='cancelled')::int cancelled_orders,
        coalesce(sum(total) filter (where status in ('delivered','completed')),0)::numeric(14,2) delivered_revenue
        from orders`),
      query(`select count(*) filter (where status in ('pending','under_review'))::int pending_subscription_payments
             from subscription_payments`),
      query(`select
        count(*) filter (where s.status='active' and (s.ends_at is null or s.ends_at>now()) and p.code='premium')::int active_premium,
        count(*) filter (where s.status='active' and (s.ends_at is null or s.ends_at>now()) and p.code='pro')::int active_pro
        from subscriptions s join subscription_plans p on p.id=s.plan_id`),
      query(`select count(*) filter (where usage_type='scan' and usage_date=current_date and status in ('pending','success'))::int ai_scans_today from ai_usage_records`),
      query(`select count(*) filter (where deleted_at is null)::int amis_records from amis_price_records`),
      query(`select * from sync_logs order by started_at desc limit 1`),
      query(`select count(*) filter (where import_status='failed')::int failed_imports from amis_import_batches`),
      query(`select count(*) filter (where status in ('open','pending'))::int open_support_tickets from support_tickets`),
      query(`select id,name,email,role,email_verified,created_at from users where created_at between $1 and $2 order by created_at desc limit 8`,[from,to]),
      query(`select o.id,o.order_number,o.status,o.total,o.created_at,l.title listing_title,
                    b.name buyer_name,s.name seller_name
             from orders o join listings l on l.id=o.listing_id join users b on b.id=o.buyer_id
             join users s on s.id=o.seller_id where o.created_at between $1 and $2
             order by o.created_at desc limit 8`,[from,to]),
      query(`select sp.id,sp.status,sp.required_amount,sp.paid_amount,sp.created_at,
                    u.name user_name,p.name plan_name,pm.name payment_method
             from subscription_payments sp join users u on u.id=sp.user_id
             join subscription_plans p on p.id=sp.plan_id
             left join payment_methods pm on pm.id=sp.payment_method_id
             where sp.status in ('pending','under_review') order by sp.created_at desc limit 8`),
      query(`select b.*,u.name admin_name from amis_import_batches b
             left join users u on u.id=b.uploaded_by order by b.created_at desc limit 8`),
      query(`select a.*,u.name actor_name from audit_logs a left join users u on u.id=a.actor_id
             order by a.created_at desc limit 10`),
      query(`select date_trunc('day',created_at)::date as series_date,count(*)::int value
             from users where created_at between $1 and $2 group by 1 order by 1`,[from,to]),
      query(`select date_trunc('day',created_at)::date as series_date,count(*)::int value
             from orders where created_at between $1 and $2 group by 1 order by 1`,[from,to]),
      query(`select date_trunc('day',created_at)::date as series_date,
                    coalesce(sum(total) filter (where status in ('delivered','completed')),0)::numeric(14,2) value
             from orders where created_at between $1 and $2 group by 1 order by 1`,[from,to]),
    ]);
    const planUsers = Number(subscriptions.rows[0].active_premium) + Number(subscriptions.rows[0].active_pro);
    res.json({ ok:true, data:{
      stats:{ ...users.rows[0],...farms.rows[0],...crops.rows[0],...listings.rows[0],
        ...orders.rows[0],...payments.rows[0],...subscriptions.rows[0],...scans.rows[0],
        ...amis.rows[0],...failedImports.rows[0],...tickets.rows[0],
        free_users:Math.max(0,Number(users.rows[0].total_users)-planUsers),
        latest_amis_sync:latestSync.rows[0] || null },
      recent:{ registrations:registrations.rows,orders:recentOrders.rows,
        pendingPayments:pendingPayments.rows,amisImports:recentImports.rows,adminActivity:activity.rows },
      charts:{ users:userSeries.rows,orders:orderSeries.rows,revenue:revenueSeries.rows },
      range:{ from:from.toISOString(),to:to.toISOString() },
    }});
  } catch(e){ next(e); }
});

module.exports = router;

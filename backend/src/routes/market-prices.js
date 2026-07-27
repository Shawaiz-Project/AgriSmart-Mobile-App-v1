const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { query } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { HttpError } = require('../middleware/error');
const { getEntitlements } = require('../services/entitlements');

const filterFields = ['commodity', 'variety', 'province', 'district', 'city', 'market', 'unit'];
function buildFilters(input, start = 1) {
  const clauses = [`published=true`, `deleted_at is null`];
  const params = [];
  for (const field of filterFields) {
    if (!String(input[field] || '').trim()) continue;
    params.push(String(input[field]).trim());
    clauses.push(`${field} ilike $${start + params.length - 1}`);
  }
  if (input.search) {
    params.push(`%${String(input.search).trim()}%`);
    const p = `$${start + params.length - 1}`;
    clauses.push(`(commodity ilike ${p} or coalesce(variety,'') ilike ${p} or coalesce(market,'') ilike ${p} or coalesce(city,'') ilike ${p})`);
  }
  if (input.from) {
    params.push(input.from);
    clauses.push(`price_date >= $${start + params.length - 1}`);
  }
  if (input.to) {
    params.push(input.to);
    clauses.push(`price_date <= $${start + params.length - 1}`);
  }
  return { clauses, params };
}

function csvCell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

router.get('/prices', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const sortMap = {
      date: 'price_date', commodity: 'commodity', market: 'market',
      minimum: 'minimum_price', maximum: 'maximum_price', average: 'average_price',
    };
    const sort = sortMap[req.query.sort] || 'price_date';
    const direction = String(req.query.direction).toLowerCase() === 'asc' ? 'asc' : 'desc';
    const { clauses, params } = buildFilters(req.query);
    const count = Number((await query(`select count(*) from amis_price_records where ${clauses.join(' and ')}`, params)).rows[0].count);
    params.push(limit, (page - 1) * limit);
    const { rows } = await query(
      `select id,commodity,variety,province,district,city,market,minimum_price,maximum_price,
              average_price,unit,price_date,source_name,import_batch_id,updated_at
       from amis_price_records where ${clauses.join(' and ')}
       order by ${sort} ${direction},id desc limit $${params.length - 1} offset $${params.length}`,
      params,
    );
    const sync = (await query(
      `select max(coalesce(finished_at,started_at)) as latest_sync
       from sync_logs where status='success'`,
    )).rows[0]?.latest_sync;
    res.json({
      ok: true,
      data: rows,
      pagination: { page, limit, total: count, pages: Math.ceil(count / limit) },
      meta: { last_synchronization: sync, stale: sync ? Date.now() - new Date(sync).getTime() > 48 * 3600 * 1000 : true },
    });
  } catch (error) { next(error); }
});

router.get('/latest', async (req, res, next) => {
  try {
    const { clauses, params } = buildFilters(req.query);
    const { rows } = await query(
      `select distinct on (commodity,coalesce(variety,''),coalesce(market,''))
              id,commodity,variety,province,district,city,market,minimum_price,maximum_price,
              average_price,unit,price_date,source_name,updated_at
       from amis_price_records where ${clauses.join(' and ')}
       order by commodity,coalesce(variety,''),coalesce(market,''),price_date desc,updated_at desc
       limit 200`,
      params,
    );
    res.json({ ok: true, data: rows });
  } catch (error) { next(error); }
});

router.get('/filters', async (_req, res, next) => {
  try {
    const result = {};
    for (const field of filterFields) {
      result[field] = (await query(
        `select distinct ${field} as value from amis_price_records
         where published=true and deleted_at is null and ${field} is not null and ${field}<>'' order by value`,
      )).rows.map((row) => row.value);
    }
    res.json({ ok: true, data: result });
  } catch (error) { next(error); }
});

router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const plan = await getEntitlements(req.user.id);
    if (!plan.amis_full_access) throw new HttpError(403, 'Upgrade to Premium or Pro for AMIS trends and comparisons');
    const days = Math.min(366, Math.max(7, Number(req.query.days || 30)));
    const { clauses, params } = buildFilters(req.query);
    params.push(days);
    const rows = (await query(
      `select * from amis_price_records where ${clauses.join(' and ')}
       and price_date >= current_date - ($${params.length}::int - 1)
       order by price_date,market,commodity`,
      params,
    )).rows;
    const batchIds = [...new Set(rows.map((row) => row.import_batch_id).filter(Boolean))];
    const sourceDocuments = batchIds.length
      ? (await query(
        `select id,batch_id,original_filename,mime_type,extraction_confidence,extraction_status,created_at
         from amis_source_documents where batch_id=any($1::uuid[]) order by created_at desc`,
        [batchIds],
      )).rows
      : [];
    const latest = rows.length ? rows.reduce((a, b) => new Date(a.price_date) > new Date(b.price_date) ? a : b) : null;
    const latestDateRows = latest ? rows.filter((r) => String(r.price_date).slice(0, 10) === String(latest.price_date).slice(0, 10)) : [];
    const previousDates = [...new Set(rows.map((r) => String(r.price_date).slice(0, 10)))].sort().reverse();
    const previous = previousDates[1]
      ? rows.filter((r) => String(r.price_date).slice(0, 10) === previousDates[1]).reduce((sum, r, _i, all) => sum + Number(r.average_price || 0) / all.length, 0)
      : null;
    const latestAverage = latestDateRows.length
      ? latestDateRows.reduce((sum, r) => sum + Number(r.average_price || 0), 0) / latestDateRows.length
      : null;
    const marketAggregate = new Map();
    for (const row of latestDateRows) {
      const item = marketAggregate.get(row.market) || { total: 0, count: 0 };
      item.total += Number(row.average_price || 0); item.count += 1; marketAggregate.set(row.market, item);
    }
    const markets = [...marketAggregate.entries()].map(([market, value]) => ({ market, average: value.total / value.count })).sort((a, b) => b.average - a.average);
    res.json({
      ok: true,
      data: {
        records: rows,
        source_documents: sourceDocuments,
        summary: {
          latest_average_price: latestAverage,
          minimum_price: latestDateRows.length ? Math.min(...latestDateRows.map((r) => Number(r.minimum_price))) : null,
          maximum_price: latestDateRows.length ? Math.max(...latestDateRows.map((r) => Number(r.maximum_price))) : null,
          previous_price: previous,
          price_change: previous == null || latestAverage == null ? null : latestAverage - previous,
          percentage_change: !previous || latestAverage == null ? null : ((latestAverage - previous) / previous) * 100,
          highest_price_market: markets[0] || null,
          lowest_price_market: markets.at(-1) || null,
          last_updated: latest?.updated_at || null,
          source: latest?.source_name || null,
        },
        entitlement: { plan: plan.code, export: Boolean(plan.amis_export) },
      },
    });
  } catch (error) { next(error); }
});

router.get('/compare', requireAuth, async (req, res, next) => {
  try {
    const plan = await getEntitlements(req.user.id);
    if (!plan.amis_full_access) throw new HttpError(403, 'Your plan does not include AMIS comparisons');
    const markets = String(req.query.markets || '').split(',').map((x) => x.trim()).filter(Boolean);
    const commodities = String(req.query.commodities || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (markets.length > 4 || commodities.length > 4) throw new HttpError(400, 'Compare up to four markets and four commodities');
    const { clauses, params } = buildFilters(req.query);
    if (markets.length) { params.push(markets); clauses.push(`market=any($${params.length}::text[])`); }
    if (commodities.length) { params.push(commodities); clauses.push(`commodity=any($${params.length}::text[])`); }
    const { rows } = await query(
      `select price_date,commodity,market,round(avg(minimum_price),2) as minimum_price,
              round(avg(maximum_price),2) as maximum_price,round(avg(average_price),2) as average_price,unit
       from amis_price_records where ${clauses.join(' and ')}
       group by price_date,commodity,market,unit order by price_date,commodity,market`,
      params,
    );
    res.json({ ok: true, data: rows });
  } catch (error) { next(error); }
});

router.get('/export.csv', requireAuth, async (req, res, next) => {
  try {
    const plan = await getEntitlements(req.user.id);
    if (!plan.amis_export) throw new HttpError(403, 'AMIS export is available on the Pro plan');
    const { clauses, params } = buildFilters(req.query);
    const { rows } = await query(
      `select price_date,commodity,variety,province,district,city,market,minimum_price,maximum_price,
              average_price,unit,source_name from amis_price_records
       where ${clauses.join(' and ')} order by price_date desc limit 50000`,
      params,
    );
    const headers = ['price_date','commodity','variety','province','district','city','market','minimum_price','maximum_price','average_price','unit','source_name'];
    const csv = [headers.join(','), ...rows.map((row) => headers.map((key) => csvCell(row[key])).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="agrismart-amis-prices.csv"');
    res.send(csv);
  } catch (error) { next(error); }
});

router.get('/source-documents/:id', requireAuth, async (req, res, next) => {
  try {
    const plan = await getEntitlements(req.user.id);
    if (!plan.amis_full_access) throw new HttpError(403, 'Your plan does not include source documents');
    const doc = (await query('select * from amis_source_documents where id=$1', [req.params.id])).rows[0];
    if (!doc) throw new HttpError(404, 'Source document not found');
    if (!doc.stored_file_path || !fs.existsSync(doc.stored_file_path)) throw new HttpError(404, 'Source file not found');
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(path.resolve(doc.stored_file_path));
  } catch (error) { next(error); }
});

// Existing clients call the route root.
router.get('/', (req, res, next) => {
  req.url = `/prices${req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`;
  router.handle(req, res, next);
});

module.exports = router;

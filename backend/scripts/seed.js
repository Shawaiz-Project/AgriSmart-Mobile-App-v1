require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../src/db/pool');
async function upsertUser(name,email,password,role){ const hash = await bcrypt.hash(password,10); const { rows } = await pool.query(`insert into users (name,email,password_hash,role,email_verified) values ($1,lower($2),$3,$4,true) on conflict (email) do update set name=excluded.name,password_hash=excluded.password_hash,role=excluded.role returning id,email,role`, [name,email,hash,role]); return rows[0]; }
(async ()=>{
  const admin = await upsertUser(
    'AgriSmart Admin',
    process.env.SEED_ADMIN_EMAIL || '231980079@gift.edu.pk',
    process.env.SEED_ADMIN_PASSWORD || 'Shawaiz231980079@#',
    'super_admin'
  );
  const farmer = await upsertUser('Ramesh Patel','farmer@agrismart.app','Farmer@12345','farmer');
  const buyer = await upsertUser('Sunita Rao','buyer@agrismart.app','Buyer@12345','buyer');
  await pool.query(`insert into farms (user_id,name,area_acres,soil_type,irrigation_type,address,lat,lng) values ($1,'Green Valley Farm',12,'Loam','Drip','Pune, Maharashtra',18.52,73.85) on conflict do nothing`, [farmer.id]);
  const { rows: farms } = await pool.query('select id from farms where user_id=$1 limit 1',[farmer.id]);
  if (farms[0]) {
    await pool.query(`insert into crops (farm_id,user_id,name,variety,sown_at,expected_harvest_at,health_status) values ($1,$2,'Maize','Hybrid Maize','2026-02-12','2026-08-10','good') on conflict do nothing`, [farms[0].id, farmer.id]);
  }
  await pool.query(`insert into listings (seller_id,title,category,description,price,unit,quantity,location,active) values ($1,'Maize','Grain','Fresh harvested maize',1850,'quintal',100,'Pune',true) on conflict do nothing`, [farmer.id]);
  await pool.query(`insert into subscription_plans (code,name,description,price_monthly,price_yearly,features,daily_scan_limit,amis_full_access,amis_export,sort_order) values
    ('free','Free','Basic access',0,0,'["3 AI scans per day","Basic marketplace","Latest AMIS prices"]'::jsonb,3,false,false,1),
    ('premium','Premium','Advanced farming intelligence',4000,48000,'["50 AI scans per day","Complete AMIS dashboard","AMIS graphs and trends"]'::jsonb,50,true,false,2),
    ('pro','Pro','Complete professional access',10000,120000,'["Fair-use unlimited AI scans","Complete AMIS dashboard","AMIS export"]'::jsonb,null,true,true,3)
    on conflict (code) do update set name=excluded.name,description=excluded.description,price_monthly=excluded.price_monthly,price_yearly=excluded.price_yearly,features=excluded.features,daily_scan_limit=excluded.daily_scan_limit,amis_full_access=excluded.amis_full_access,amis_export=excluded.amis_export,sort_order=excluded.sort_order`);
  console.log(`Seeded super-admin: ${process.env.SEED_ADMIN_EMAIL || '231980079@gift.edu.pk'}`);
  console.log('Seeded farmer and buyer development accounts. Credentials are intentionally not printed.');
  await pool.end();
})().catch(e=>{ console.error(e); process.exit(1); });

require('dotenv').config();
const app = require('./app');
const { pool } = require('./db/pool');



const port = process.env.PORT || 4000;
(async () => {
  await pool.query('select 1');
  app.listen(port, () => console.log(`AgriSmart API listening on http://localhost:${port}`));
})().catch((err)=>{ console.error(err); process.exit(1); });

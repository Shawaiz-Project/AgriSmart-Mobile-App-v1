require('dotenv').config();
const fs = require('fs'); const path = require('path'); const { pool } = require('../src/db/pool');
(async ()=>{
  const dir = path.join(__dirname,'..','migrations');
  for (const file of fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()) {
    console.log('applying', file); await pool.query(fs.readFileSync(path.join(dir,file),'utf8'));
  }
  await pool.end(); console.log('migrations complete');
})().catch(e=>{ console.error(e); process.exit(1); });

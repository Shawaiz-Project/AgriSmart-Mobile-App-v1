const router = require('express').Router(); const { query } = require('../db/pool'); const { requireAuth } = require('../middleware/auth'); const { HttpError } = require('../middleware/error');
router.use(requireAuth);
router.get('/', async (req,res,next)=>{ try { const { rows } = await query('select * from notifications where user_id=$1 order by created_at desc',[req.user.id]); res.json({ ok:true, data:rows, page:1, limit:rows.length, total:rows.length }); } catch(e){ next(e);} });
router.get('/unread-count', async (req,res,next)=>{ try { const { rows } = await query('select count(*)::int as c from notifications where user_id=$1 and read=false',[req.user.id]); res.json({ ok:true, count:rows[0].c }); } catch(e){ next(e);} });
router.patch('/:id/read', async (req,res,next)=>{ try { const r = await query('update notifications set read=true where id=$1 and user_id=$2',[req.params.id,req.user.id]); if (!r.rowCount) throw new HttpError(404,'Not found'); res.json({ ok:true }); } catch(e){ next(e);} });
router.patch('/read-all', async (req,res,next)=>{ try { await query('update notifications set read=true where user_id=$1',[req.user.id]); res.json({ ok:true }); } catch(e){ next(e);} });
module.exports = router;

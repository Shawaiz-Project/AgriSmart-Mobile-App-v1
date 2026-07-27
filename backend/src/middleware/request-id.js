const { v4: uuid } = require('uuid');
module.exports.requestId = (req,res,next)=>{ const id=req.header('X-Request-ID')||uuid(); req.requestId=id; res.setHeader('X-Request-ID', id); next(); };

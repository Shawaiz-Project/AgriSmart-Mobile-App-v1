class HttpError extends Error { constructor(status, message, extra={}) { super(message); this.status=status; Object.assign(this, extra); } }
function notFound(req,res){ res.status(404).json({ ok:false, message:'Not found', path:req.path }); }
function errorHandler(err, req, res, _next){
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ ok:false, message: err.message || 'Internal server error', fieldErrors: err.fieldErrors, requestId: req.requestId });
}
module.exports = { HttpError, notFound, errorHandler };

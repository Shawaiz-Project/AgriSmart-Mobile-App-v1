const { HttpError } = require('./error');
module.exports.validate = (schema, source='body') => (req,_res,next)=>{
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const fieldErrors = {};
    for (const issue of result.error.issues) { const key = issue.path.join('.') || '_'; (fieldErrors[key] ||= []).push(issue.message); }
    return next(new HttpError(400,'Validation failed',{ fieldErrors }));
  }
  req[source] = result.data; next();
};

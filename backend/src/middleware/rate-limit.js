const rateLimit = require('express-rate-limit');
module.exports.authLimiter = rateLimit({ windowMs:15*60*1000, max:20, standardHeaders:true, legacyHeaders:false, message:{ ok:false, message:'Too many authentication attempts' } });
module.exports.otpLimiter = rateLimit({ windowMs:10*60*1000, max:5, standardHeaders:true, legacyHeaders:false, message:{ ok:false, message:'Too many OTP attempts' } });

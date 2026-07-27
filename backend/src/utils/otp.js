const crypto = require('crypto');
module.exports.generateOtp = () => {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[OTP] Generated verification code: ${code}`);
  }
  return code;
};
module.exports.otpExpiresAt = () => new Date(Date.now() + Number(process.env.OTP_TTL_MINUTES || 10) * 60000);

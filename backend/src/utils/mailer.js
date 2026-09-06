const nodemailer = require('nodemailer');
async function sendMail({to,subject,text}){
  if (!process.env.SMTP_HOST) { console.log(`[mail mock] to=${to} subject=${subject} text=${text}`); return { ok:true, mocked:true }; }
  try {
    const transporter = nodemailer.createTransport({ 
      host:process.env.SMTP_HOST, 
      port:Number(process.env.SMTP_PORT||587), 
      secure:Number(process.env.SMTP_PORT)===465, 
      auth: process.env.SMTP_USER ? { user:process.env.SMTP_USER, pass:process.env.SMTP_PASS.replace(/\s+/g, '') } : undefined
    });
    
    const sendPromise = transporter.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('SMTP timeout')), 10000));
    
    const info = await Promise.race([sendPromise, timeoutPromise]);
    return { ok:true, id: info.messageId };
  } catch (e) {
    console.error(`[mail error] Failed to send email to ${to}:`, e.message);
    console.log(`[mail mock fallback] to=${to} subject=${subject} text=${text}`);
    return { ok:false, error: e.message };
  }
}
module.exports = { sendMail };

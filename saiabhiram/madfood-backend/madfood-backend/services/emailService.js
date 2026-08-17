const { sendMail } = require("../config/mailer");
async function sendOtpEmail(email, otp) {
  return sendMail({
    to: email,
    subject: "MadFood verification OTP",
    text: `Your MadFood OTP is ${otp}. It expires in 10 minutes.`,
    html: `<p>Your MadFood OTP is <b>${otp}</b>.</p><p>It expires in 10 minutes.</p>`
  });
}
module.exports = { sendOtpEmail };

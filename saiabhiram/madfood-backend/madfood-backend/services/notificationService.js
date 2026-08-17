const Notification = require("../models/Notification");
async function notify(recipient, title, message) {
  const item = await Notification.create({ recipient, audience: "user", title, message });
  const io = global.io;
  if (io) {
    io.to(`user:${recipient}`).emit("notification:new", item);
    io.to(`customer:${recipient}`).emit("notification:new", item);
  }
  return item;
}
module.exports = { notify };

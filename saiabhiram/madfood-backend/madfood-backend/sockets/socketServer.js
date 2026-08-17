function initSocket(io) {
  io.on("connection", socket => {
    socket.on("join:user", id => id && socket.join(`user:${id}`));
    socket.on("join:customer", id => id && socket.join(`customer:${id}`));
    socket.on("join:order", id => id && socket.join(`order:${id}`));
    socket.on("join:restaurant", id => id && socket.join(`restaurant:${id}`));
    socket.on("disconnect", () => {});
  });
}
module.exports = initSocket;

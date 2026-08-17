function logger(message, meta = {}) {
  console.log(`[${new Date().toISOString()}] ${message}`, meta);
}
module.exports = logger;

const generateInvoice = require("../utils/generateInvoice");
async function createInvoice(order) {
  return generateInvoice(order);
}
module.exports = { createInvoice };

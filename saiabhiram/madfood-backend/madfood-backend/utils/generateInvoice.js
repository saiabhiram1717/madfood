function generateInvoice(order) {
  return {
    invoiceNumber: `MF-${String(order._id).slice(-8).toUpperCase()}`,
    orderId: order._id,
    issuedAt: new Date(),
    customer: order.customer,
    items: order.items,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    discount: order.discount,
    total: order.total,
    paymentMethod: order.paymentMethod
  };
}
module.exports = generateInvoice;

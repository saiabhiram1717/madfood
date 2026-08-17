(() => {
  "use strict";

  async function loadCustomerBackendData() {
    const token = localStorage.getItem("madfood_token");
    if (!token) return;

    try {
      const cartResponse = await window.MadFoodAPI.customer.cart();
      const remoteItems = cartResponse?.cart?.items || [];

      if (typeof runtimeCart !== "undefined") {
        runtimeCart = remoteItems
          .filter(item => item.food)
          .map(item => ({
            id: item.food._id,
            name: {
              en: item.food.name,
              hi: item.food.name,
              te: item.food.name,
              ta: item.food.name,
              kn: item.food.name,
              ml: item.food.name
            },
            price: item.food.price,
            category: item.food.category,
            diet: item.food.diet_type,
            rate: item.food.rating || 0,
            img: item.food.image_url || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600",
            restaurant: item.restaurant?.name || item.food.restaurant?.name || "MadFood",
            desc: { en: item.food.description || "" },
            qty: item.quantity
          }));

        if (typeof updateCartUIState === "function") updateCartUIState();
      }

      const orderResponse = await window.MadFoodAPI.customer.orders();
      const backendOrders = orderResponse?.orders || [];

      if (typeof runtimeOrders !== "undefined") {
        runtimeOrders = backendOrders.map(order => ({
          id: `#MDF-${String(order._id).slice(-6).toUpperCase()}`,
          backendId: order._id,
          summary: (order.items || []).map(i => `${i.name} (${i.quantity})`).join(", "),
          amount: order.total || 0,
          status: order.status || "placed",
          payment: order.paymentMethod || "cod",
          date: new Date(order.createdAt || Date.now()).toLocaleString(),
          items: order.items || [],
          discount: order.discount || 0,
          coupon: order.couponCode || null,
          instructions: order.deliveryInstructions || ""
        }));

        if (typeof refreshDashboardSystem === "function") refreshDashboardSystem();
      }
    } catch (error) {
      console.warn("MadFood customer sync:", error.message);
    }
  }

  function init() {
    if (!localStorage.getItem("madfood_token")) return;
    loadCustomerBackendData();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

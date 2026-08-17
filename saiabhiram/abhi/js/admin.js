(() => {
  "use strict";

  async function loadAdminBackend() {
    if (!localStorage.getItem("madfood_token")) {
      return;
    }

    try {
      const [dashboard, users, restaurants, foods, orders] = await Promise.all([
        window.MadFoodAPI.admin.dashboard(),
        window.MadFoodAPI.admin.users(),
        window.MadFoodAPI.admin.restaurants(),
        window.MadFoodAPI.admin.foods(),
        window.MadFoodAPI.admin.orders()
      ]);

      const current = (typeof data !== "undefined" && data) ? data : {};
      const ordersByCustomer = {};
      const loyaltyByUser = {};
      const restaurantRevenue = {};

      (users.users || []).forEach(user => {
        if (user.loyalty !== undefined) loyaltyByUser[String(user._id)] = Number(user.loyalty || 0);
      });

      (orders.orders || []).forEach(order => {
        const customerId = order.customer?._id ? String(order.customer._id) : "";
        if (customerId) {
          ordersByCustomer[customerId] = (ordersByCustomer[customerId] || 0) + 1;
        }
        if (order.restaurant?._id) {
          const restaurantId = String(order.restaurant._id);
          if (order.status === "delivered" && order.paymentStatus === "paid") {
            restaurantRevenue[restaurantId] = (restaurantRevenue[restaurantId] || 0) + Number(order.total || 0);
          }
        }
      });

      current.customers = (users.users || [])
        .filter(u => u.role === "customer")
        .map(u => ({
          id: u._id,
          name: u.fullname,
          city: (u.address || "").split(",")[0] || "—",
          orders: ordersByCustomer[String(u._id)] || 0,
          points: loyaltyByUser[String(u._id)] || 0,
          tier: (loyaltyByUser[String(u._id)] || 0) >= 500 ? "Gold" : "Bronze",
          status: u.status
        }));

      current.users = (users.users || []).map(u => ({
        id: u._id,
        name: u.fullname,
        email: u.email || "—",
        phone: u.phone || "—",
        role: u.role,
        status: u.status,
        createdAt: u.createdAt
      }));

      current.restaurants = (restaurants.restaurants || []).map(r => ({
        id: r._id,
        name: r.name,
        owner: r.owner?.fullname || "—",
        city: r.city || "—",
        rating: r.rating || 0,
        revenue: restaurantRevenue[String(r._id)] || 0,
        status: r.status,
        ownerId: r.owner?._id
      }));

      current.foods = (foods.foods || []).map(f => ({
        id: f._id,
        name: f.name,
        category: f.category,
        price: f.price,
        restaurant: f.restaurant?.name || "—",
        status: f.available ? "Available" : "Unavailable"
      }));

      current.orders = (orders.orders || []).map(o => ({
        id: o._id,
        customer: o.customer?.fullname || "—",
        restaurant: o.restaurant?.name || "—",
        items: (o.items || []).map(i => `${i.name} × ${i.quantity}`).join(", "),
        total: o.total || 0,
        status: o.status,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt
      }));

      current.dashboard = {
        users: dashboard.users || 0,
        restaurants: dashboard.restaurants || 0,
        foods: dashboard.foods || 0,
        orders: dashboard.orders || 0,
        revenue: dashboard.revenue || 0
      };

      if (typeof saveDemoData === "function") saveDemoData();

      const activePage = document.querySelector(".nav-link.active")?.dataset.page || "dashboard";
      if (typeof loadPage === "function") loadPage(activePage);
    } catch (error) {
      console.warn("MadFood admin sync:", error.message);
      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("madfood_token");
        localStorage.removeItem("madfood_user");
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadAdminBackend, { once: true });
  } else {
    loadAdminBackend();
  }
})();

(() => {
  "use strict";

  async function loadRestaurantBackend() {
    if (!localStorage.getItem("madfood_token")) return;

    try {
      const [dashboard, foodsResponse, ordersResponse] = await Promise.all([
        window.MadFoodAPI.restaurant.dashboard(),
        window.MadFoodAPI.restaurant.foods(),
        window.MadFoodAPI.restaurant.orders()
      ]);

      const restaurant = dashboard.restaurant;
      if (restaurant) {
        localStorage.setItem("madfood_restaurant", JSON.stringify(restaurant));
        if (typeof settingsState !== "undefined") {
          settingsState.restaurantName = restaurant.name || settingsState.restaurantName;
          settingsState.email = JSON.parse(localStorage.getItem("madfood_user") || "{}").email || settingsState.email;
          settingsState.phone = restaurant.contact_number || settingsState.phone;
          settingsState.cuisine = restaurant.cuisine || settingsState.cuisine;
          settingsState.fssai = restaurant.fssai_license || settingsState.fssai;
          settingsState.address = restaurant.address || settingsState.address;
        }
      }

      if (typeof menuItems !== "undefined") {
        menuItems = (foodsResponse.foods || []).map(food => ({
          id: food._id,
          _id: food._id,
          name: food.name,
          category: food.category,
          price: food.price,
          description: food.description || "",
          offer: "",
          img: food.image_url || "🍽️",
          available: food.available,
          stock: food.stock
        }));
      }

      if (typeof orders !== "undefined") {
        orders = (ordersResponse.orders || []).map(order => ({
          id: order._id,
          _id: order._id,
          backendId: order._id,
          customer: order.customer?.fullname || "Customer",
          phone: order.customer?.phone || "",
          items: (order.items || []).map(i => `${i.name} × ${i.quantity}`).join(", "),
          total: order.total || 0,
          status: order.status || "placed",
          time: new Date(order.createdAt || Date.now()).toLocaleString(),
          deliveredBy: order.deliveryPartner?.fullname || "Unassigned"
        }));
      }

      if (typeof renderMenu === "function") renderMenu();
      if (typeof renderActiveOrders === "function") renderActiveOrders();
      if (typeof renderOrders === "function") renderOrders();
      if (typeof renderRecentOrders === "function") renderRecentOrders();
      if (typeof renderRestaurantProfileDetails === "function") renderRestaurantProfileDetails();
    } catch (error) {
      console.warn("MadFood restaurant sync:", error.message);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadRestaurantBackend, { once: true });
  } else {
    loadRestaurantBackend();
  }
})();

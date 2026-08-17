# MadFood API Reference

Base URL: `/api`

## Authentication
- `POST /auth/register` — public
- `POST /auth/login` — public
- `POST /auth/request-otp` — public, rate-limited
- `POST /auth/verify-otp` — public, rate-limited
- `POST /auth/forgot-password` — public, rate-limited
- `POST /auth/reset-password` — public, rate-limited
- `GET /auth/me` — authenticated

## Customer
- `GET /customer/restaurants` — public
- `GET/PATCH /customer/profile` — authenticated
- `GET/POST/DELETE /customer/cart` — authenticated
- `PATCH /customer/cart/:itemId` — authenticated
- `GET /customer/loyalty` — authenticated
- `GET /customer/wallet` — authenticated
- `GET /customer/coupons` — authenticated

## Food
- `GET /food` — public
- `GET /food/:id` — public
- `POST /food` — restaurant role
- `PATCH /food/:id` — restaurant role
- `DELETE /food/:id` — restaurant role

## Orders
- `POST /orders` — customer
- `GET /orders/mine` — customer
- `GET /orders/:id` — authenticated, ownership enforced for customers
- `PATCH /orders/:id/cancel` — customer

## Payments
- `POST /payments/create-order` — customer
- `POST /payments/verify` — customer; signature and stored provider-order binding are checked
- `GET /payments/history` — customer

## Restaurant
- `GET /restaurant/me` — restaurant
- `GET /restaurant/dashboard` — restaurant
- `PATCH /restaurant/me` — restaurant
- `GET /restaurant/orders` — restaurant
- `PATCH /restaurant/orders/:id/status` — restaurant

## Delivery
- `GET /delivery/available` — delivery
- `GET /delivery/orders` — delivery
- `POST /delivery/orders/:id/accept` — delivery
- `PATCH /delivery/orders/:id/status` — delivery

## Admin
- `GET /admin/dashboard`
- `GET /admin/users`
- `PATCH /admin/users/:id/status`
- `GET /admin/restaurants`
- `PATCH /admin/restaurants/:id/status`
- `GET /admin/foods`
- `GET /admin/orders`
- `POST /admin/coupons`
- `POST /admin/notifications`

All admin endpoints require an authenticated admin role.

## Reviews / notifications
- `GET /reviews/restaurant/:restaurantId`
- `POST /reviews`
- `GET /notifications`
- `PATCH /notifications/:id/read`

## Health
`GET /health` returns service status and the actual current MongoDB connection state.

# MadFood Changelog

## 2026-08-13 — Production hardening pass
- Removed the bundled real `.env` credentials from the deliverable; use `.env.example`.
- Added password-reset OTP endpoints.
- Added OTP attempt limits and reset-OTP attempt limits.
- Hardened order creation with address/payment validation, stock checks, coupon validation, and atomic coupon usage increments.
- Added customer order retrieval/cancellation API helpers to the frontend API client.
- Added delivery, payment, review, and notification API helpers.
- Enforced restaurant order-status transitions.
- Enforced delivery status transitions.
- Bound Razorpay verification to the stored payment session.
- Escaped food-search regular expressions and added bounded pagination.
- Improved `/api/health` to report actual MongoDB connection state.

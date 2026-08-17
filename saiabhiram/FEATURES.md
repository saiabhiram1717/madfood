# MadFood Feature Inventory

## Existing functional areas found in the source
- Customer, restaurant, delivery-partner and administrator roles
- JWT authentication and bcrypt password hashing
- OTP authentication
- Restaurant and food management
- Categories, cart and orders
- Coupons, loyalty and wallet models
- Reviews and ratings
- Notifications
- Razorpay integration
- Cloudinary/Multer integration
- Nodemailer email service
- Socket.IO real-time events
- Invoice generation
- MongoDB/Mongoose persistence
- Helmet, CORS and rate limiting
- Admin and restaurant dashboards

## Hardened in this rebuild pass
- Password-reset OTP flow
- OTP attempt limits
- Order validation and stock checks
- Coupon usage concurrency protection
- Order-status transition validation
- Delivery-status transition validation
- Razorpay session binding
- Search escaping and menu pagination
- Health endpoint database state
- Frontend API coverage for previously exposed backend modules
- Secret removal from the final package

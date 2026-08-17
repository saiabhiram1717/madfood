# MadFood — Full-Stack Food Delivery Platform

MadFood is a Node.js + Express + MongoDB/Mongoose food-delivery platform with customer, restaurant, delivery-partner and administrator workflows.

## Stack
- Node.js 20+
- Express
- MongoDB + Mongoose
- JWT + bcrypt
- Socket.IO
- Razorpay (when configured)
- Cloudinary (when configured)
- Nodemailer (when configured)
- Vanilla HTML/CSS/JavaScript frontend

## Structure
- `abhi/` — frontend pages and browser JavaScript
- `madfood-backend/madfood-backend/` — API server
- `CHANGELOG.md` — changes made in the hardening pass
- `BUG_FIX_REPORT.md` — verification and limitations
- `FEATURES.md` — feature inventory

## Setup
1. Install Node.js 20 or newer.
2. Copy `madfood-backend/madfood-backend/.env.example` to `.env`.
3. Fill in MongoDB and any optional external-service credentials.
4. Run `npm install`.
5. Start development mode with `npm run dev`, or production mode with `npm start`.
6. Open `http://localhost:5000/newlogin.html`.

## Environment
Never commit `.env`. The deliverable intentionally contains only `.env.example`.

Required:
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `PORT`
- `CLIENT_URL`

Optional integrations:
- Cloudinary
- Razorpay
- SMTP

## API
All API endpoints are mounted below `/api`. Major groups:
- `/api/auth`
- `/api/admin`
- `/api/restaurants`
- `/api/restaurant`
- `/api/customer`
- `/api/delivery`
- `/api/food`
- `/api/orders`
- `/api/payments`
- `/api/reviews`
- `/api/notifications`

Health: `GET /api/health`.

## Important security notes
- Use a long random JWT secret in production.
- Use production MongoDB credentials only through environment variables.
- Configure an explicit production frontend origin.
- Configure Razorpay before enabling real online payments.
- Configure SMTP before relying on email delivery.
- Configure Cloudinary before relying on managed image uploads.

## Testing
The source was syntax-checked with Node.js. Live external-service tests require the deployment environment's actual MongoDB/Razorpay/SMTP/Cloudinary configuration and should be run before production release.

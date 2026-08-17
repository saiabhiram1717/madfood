# MadFood — Full Frontend + Backend

This version connects the supplied MadFood HTML frontend to the Express/MongoDB backend.

## Architecture

```text
HTML / JavaScript
      ↓
MadFood API client
      ↓
Express REST API
      ↓
Controllers + Mongoose
      ↓
MongoDB Atlas
```

## 1. Configure MongoDB Atlas

1. Create a MongoDB Atlas cluster.
2. Create a database user.
3. In Network Access, allow your development IP.
4. Copy the Node.js connection string.
5. Open:

`main project/madfood-backend/madfood-backend/.env`

Create it from `.env.example`.

Example:

```env
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/madfood?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5000,http://127.0.0.1:5000,http://localhost:5500,http://127.0.0.1:5500
```

Do not commit `.env` or expose `MONGO_URI` in frontend JavaScript.

## 2. Install

Open a terminal in:

`main project/madfood-backend/madfood-backend`

Run:

```bash
npm install
```

## 3. Seed demo data

```bash
npm run seed
```

Demo accounts:

```text
Admin:
admin@madfood.com
password = ADMIN_PASSWORD from .env

Restaurant:
demo.restaurant@madfood.com
restaurant123
```

## 4. Start backend

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

## 5. Open the application

The backend serves the frontend directly:

```text
http://localhost:5000/newlogin.html
```

Health check:

```text
http://localhost:5000/api/health
```

You can also use VS Code Live Server on port 5500. CORS is configured for localhost/127.0.0.1 development URLs.

## Connected frontend features

### Login / Register
- Customer registration
- Customer login
- Restaurant registration
- Restaurant login
- Delivery registration
- Delivery login
- Admin login
- Email/password authentication
- OTP request and verification
- JWT session storage

### Customer
- Backend restaurant catalog
- Backend menu catalog
- MongoDB-backed cart
- Backend order creation
- Backend order history
- Profile API
- Protected requests

### Restaurant
- Restaurant profile from MongoDB
- Dashboard statistics
- Menu loading from MongoDB
- Add food
- Edit food
- Delete food
- Restaurant order list
- Order status updates

### Admin
- Dashboard statistics
- Users
- Restaurants
- Foods
- Orders
- Restaurant approval/rejection
- User status management
- Notifications
- Coupons

## Security improvements

- Passwords are bcrypt hashed.
- JWT authentication is required for protected APIs.
- Admin/restaurant/delivery roles are enforced server-side.
- Authentication routes are rate-limited.
- Helmet is enabled.
- CORS is restricted to configured development origins.
- MongoDB credentials stay in `.env`.
- Frontend no longer needs the MongoDB connection string.
- OTPs are hashed before storage.
- Development OTP is only returned when `NODE_ENV=development`.
- Uploaded images are limited to JPG, PNG and WEBP and 5 MB.
- API errors are passed to the centralized error middleware.

## Optional services

Cloudinary, Razorpay and SMTP are optional.

The basic project works with MongoDB Atlas without those services.

For production:
- Configure SMTP for real OTP email delivery.
- Configure Cloudinary for food image uploads.
- Configure Razorpay before enabling online payment processing.
- Use a strong random JWT secret.
- Set `NODE_ENV=production`.

## Troubleshooting

### MongoDB connection error

Check:
- `MONGO_URI` is correct.
- Atlas database user/password are correct.
- Your IP is allowed in Atlas Network Access.
- Special characters in the database password are URL encoded.

### CORS error

Add your frontend origin to:

```env
CLIENT_URL=http://localhost:5000,http://127.0.0.1:5000,http://localhost:5500,http://127.0.0.1:5500
```

Then restart the backend.

### 401 Authentication required

Login again. The frontend stores the JWT in:

```text
localStorage → madfood_token
```

### Port already in use

Change:

```env
PORT=5000
```

to another available port and update the frontend API configuration if you are using Live Server.

## Important

Never upload `.env` to GitHub.

Use `.env.example` as the safe template.

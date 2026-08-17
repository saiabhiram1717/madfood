# MadFood Production Deployment Guide - Render + MongoDB Atlas

## Overview
This guide walks through deploying MadFood to Render with MongoDB Atlas as the production database.

**Key Architecture:**
```
User Browser
    ↓ (HTTPS)
Render App (https://your-app.onrender.com)
    ├→ Frontend (same-origin /newlogin.html)
    ├→ API (same-origin /api/...)
    └→ Express Server (PORT from environment)
         ↓ (Secure)
    MongoDB Atlas (madfood database)
```

---

## Prerequisites

1. **Render Account** - https://render.com
2. **MongoDB Atlas Account** - https://www.mongodb.com/cloud/atlas
3. **Optional (External Services):**
   - Razorpay account for payments
   - Cloudinary account for image storage
   - SMTP credentials for email (Gmail, SendGrid, etc.)

---

## Step 1: Set Up MongoDB Atlas

### 1.1 Create a Cluster
1. Go to MongoDB Atlas → Databases
2. Click "Create" → "Build a Database"
3. Choose "Free" tier (M0)
4. Select your preferred region
5. Wait for cluster creation (~5-10 minutes)

### 1.2 Create Database User
1. In your cluster → Security → Database Access
2. Click "Add New Database User"
3. **Username:** `madfood_user`
4. **Password:** Generate strong password (save this!)
5. Database User Privileges: Atlas admin (for now)
6. Click "Create Database User"

### 1.3 Allow Network Access
1. Security → Network Access
2. Click "Add IP Address"
3. Select "Allow Access from Anywhere" (0.0.0.0/0)
   - Render's IP is dynamic, so this is necessary
4. Click "Confirm"

### 1.4 Get Connection String
1. Click "Connect" button
2. Select "Drivers" (Node.js)
3. Copy the connection string
4. **Important:** Replace `<password>` with your actual password

**Example (SAVE THIS - you'll need it for Render env vars):**
```
mongodb+srv://madfood_user:YOUR_PASSWORD@cluster0.9z4epuy.mongodb.net/madfood?retryWrites=true&w=majority
```

---

## Step 2: Prepare the Application

### 2.1 Verify Production Files
Confirm that these critical fixes have been applied:
- ✅ `abhi/js/api.js` - Uses same-origin `/api`, never hardcoded localhost
- ✅ `abhi/newlogin.html` - Uses api.js configuration
- ✅ `madfood-backend/server.js` - Production CORS and CSP configured
- ✅ `madfood-backend/.env.example` - Production template ready

### 2.2 Create Production .env File
Create `.env` in the `madfood-backend/` directory:

```env
NODE_ENV=production
PORT=5000

MONGO_URI=mongodb+srv://madfood_user:YOUR_PASSWORD@cluster0.9z4epuy.mongodb.net/madfood?retryWrites=true&w=majority

JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-unique-and-random
JWT_EXPIRES_IN=7d

CLIENT_URL=https://your-render-app.onrender.com

RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
MAIL_FROM=noreply@madfood.com

ADMIN_EMAIL=admin@madfood.com
ADMIN_PASSWORD=SecurePassword123!
ADMIN_PHONE=9999999999
```

**⚠️ IMPORTANT:** 
- Never commit `.env` to GitHub
- These values will be overridden by Render environment variables anyway

---

## Step 3: Deploy to Render

### 3.1 Connect GitHub Repository
1. Go to Render → Dashboard → "Create +" → "Web Service"
2. Select "Build and deploy from a Git repository"
3. Click "Connect account" and authorize your GitHub
4. Select your MadFood repository

### 3.2 Configure Web Service
- **Name:** `madfood-backend` (or your choice)
- **Environment:** Node
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Plan:** Free tier works for testing, use paid for production

### 3.3 Set Environment Variables
Click "Environment" and add:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `5000` |
| `MONGO_URI` | (paste your MongoDB connection string) |
| `JWT_SECRET` | (generate a random 32+ char string) |
| `CLIENT_URL` | (your Render URL, filled after first deploy) |
| `RAZORPAY_KEY_ID` | (optional) |
| `RAZORPAY_KEY_SECRET` | (optional) |
| `CLOUDINARY_CLOUD_NAME` | (optional) |
| `CLOUDINARY_API_KEY` | (optional) |
| `CLOUDINARY_API_SECRET` | (optional) |
| `SMTP_HOST` | (optional) |
| `SMTP_PORT` | (optional) |
| `SMTP_USER` | (optional) |
| `SMTP_PASS` | (optional) |
| `MAIL_FROM` | (optional) |
| `ADMIN_EMAIL` | `admin@madfood.com` |
| `ADMIN_PASSWORD` | (change this!) |
| `ADMIN_PHONE` | `9999999999` |

### 3.4 Deploy
Click "Create Web Service"
- Render will clone the repo and start deployment
- Monitor the logs for any errors
- Deployment typically takes 2-5 minutes

---

## Step 4: Test the Deployment

### 4.1 Get Your Render URL
After deployment succeeds, Render provides a URL like:
```
https://madfood-backend-xxxx.onrender.com
```

### 4.2 Update CLIENT_URL Environment Variable
1. Go to your Render service settings
2. Update `CLIENT_URL` environment variable to your Render URL
3. Trigger a redeploy

### 4.3 Test Health Endpoint
Open your browser and visit:
```
https://madfood-backend-xxxx.onrender.com/api/health
```

**Expected response:**
```json
{
  "ok": true,
  "service": "madfood-backend",
  "database": "connected",
  "time": "2026-08-18T10:30:00.000Z"
}
```

If database shows `"disconnected"`, check your MONGO_URI immediately.

### 4.4 Test Login
1. Open: `https://madfood-backend-xxxx.onrender.com/newlogin.html`
2. Check browser DevTools Network tab
3. **All API requests MUST go to the same Render domain**
4. No localhost URLs should appear

### 4.5 Try Authentication
1. Email: `demo@madfood.com` (if seed data exists)
2. Password: `123456`
3. Or register a new account
4. Verify JWT is returned and stored

---

## Step 5: Post-Deployment Checklist

- [ ] Health endpoint returns `"database": "connected"`
- [ ] Login/Register works
- [ ] No browser console errors
- [ ] No "localhost" URLs in network requests
- [ ] HTTPS is enforced (not HTTP)
- [ ] CORS allows your Render domain
- [ ] Database backups are configured in MongoDB Atlas
- [ ] Admin password is changed
- [ ] External services (Razorpay, Cloudinary, Email) are configured
- [ ] Monitoring/alerts are set up

---

## Troubleshooting

### Issue: "MongoDB is disconnected"
**Solution:**
- Verify MONGO_URI in Render environment variables
- Check MongoDB Atlas network access allows 0.0.0.0/0
- Test connection string locally with `mongosh`

### Issue: CORS errors in browser
**Solution:**
- Verify `CLIENT_URL` env var matches your actual Render URL
- Restart the service after updating env vars
- Check server.js is using the correct CORS configuration

### Issue: API returns 401 Unauthorized
**Solution:**
- Ensure JWT_SECRET is set and consistent
- Check that Authorization header includes "Bearer" prefix
- Verify token hasn't expired

### Issue: Frontend requests go to localhost
**Solution:**
- Verify api.js is using production-safe configuration
- Check that window.location.origin is being detected correctly
- Ensure .env CLIENT_URL is set to Render URL

---

## Production Best Practices

1. **Secrets:** Use Render's environment variables, never hardcode
2. **Database:** Enable automatic backups in MongoDB Atlas
3. **Monitoring:** Set up Render alerts for deployment failures
4. **Logs:** Check Render logs regularly for errors
5. **Updates:** Test updates locally before deploying to production
6. **Security:** Change default passwords immediately
7. **Rate Limiting:** Consider adding rate limits for API endpoints
8. **SSL/TLS:** Render provides HTTPS automatically

---

## Render Free Tier Limitations

- **Cold starts:** Service sleeps after 15 minutes of inactivity
  - First request after sleep takes ~30 seconds
  - Solution: Use paid tier for production or implement periodic pinging
- **No persistent storage:** Database changes survive, but node_modules are rebuilt each deploy
- **Limited bandwidth:** Monitor usage for production apps

---

## Next Steps

1. Test all customer flows (browse → order → pay → track)
2. Test restaurant flows (login → manage menu → view orders)
3. Monitor logs for 24-48 hours after deployment
4. Set up error tracking (Sentry, etc.)
5. Plan scaling strategy if user base grows

---

**Questions?** Check Render documentation: https://render.com/docs

**Need Help?** Review server.js and .env.example for configuration details.

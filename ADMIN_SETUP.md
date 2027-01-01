# Admin Portal Setup - BarbersBook

## Overview
The admin portal is built into the barbersBookMarketing site as a separate route with no public references. It provides comprehensive admin capabilities for managing the BarbersBook platform.

## Setup Instructions

### 1. Backend Setup (barbersBookServer)

#### Install Dependencies
```bash
cd barbersBookServer
npm install
```

#### Database Migration
The `isAdmin` field needs to be added to the users table. If using TypeORM synchronize in development, it will be added automatically. For production, you may need to manually add the column:

```sql
ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT false;
```

#### Set Admin User
Run the script to grant admin access to edward.nardo@gmail.com:

```bash
# Development
cd barbersBookServer
node scripts/set-admin.js edward.nardo@gmail.com

# Production
cd barbersBookServer
NODE_ENV=production node scripts/set-admin.js edward.nardo@gmail.com
```

#### Start the Server
```bash
npm run dev
```

### 2. Frontend Setup (barbersBookMarketing)

#### Install Dependencies
```bash
cd barbersBookMarketing
npm install
```

#### Environment Variables
Create a `.env` file in the barbersBookMarketing directory:

```env
VITE_API_URL=http://localhost:4000
```

For production, update this to your production API URL.

#### Start the Dev Server
```bash
npm run dev
```

### 3. Access the Admin Portal

Navigate to: `http://localhost:5173/admin/login`

Sign in with your passkey. See "Signing in with a passkey" below for the first one.

## Admin Features

### Dashboard
- Total users and active subscriptions
- Recent signups (last 30 days)
- Active shops count
- Total haircuts and revenue
- Subscription tier breakdown
- Waitlist statistics

### User Management
- View all users with pagination
- Search by email
- Filter by subscription tier and status
- View detailed user profiles
- Edit subscription tiers and statuses
- Grant/revoke admin access
- Reset export counts
- Soft delete users

### Shop Management
- View all shops with pagination
- Search shops by name
- Filter by active/inactive status
- View shop owner details
- See waitlist statistics per shop
- View shop subscription plans

### Analytics
- Daily revenue trends (7d, 30d, 90d)
- Total haircuts and average revenue per haircut
- User growth over last 12 months
- Revenue breakdown by date

## API Endpoints

All admin routes are protected by JWT authentication + admin check middleware.

Base URL: `/api/admin`

### Stats
- `GET /api/admin/stats` - Dashboard statistics

### Users
- `GET /api/admin/users` - List all users (paginated)
- `GET /api/admin/users/:id` - Get user details
- `PATCH /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Soft delete user

### Shops
- `GET /api/admin/shops` - List all shops (paginated)

### Analytics
- `GET /api/admin/analytics/revenue` - Revenue analytics
- `GET /api/admin/analytics/users` - User growth analytics
- `GET /api/admin/haircuts` - Haircut data (filtered)
- `GET /api/admin/expenses` - Expense data (filtered)

## Signing in with a passkey

Since server 2.43.0 and site 1.23.0 the console opens with a passkey (Touch ID, a phone, a security key), not the app's email and password. Since site 1.23.1 the login page has no password form at all.

- **A sign-in lasts 4 hours.** Then one more touch.
- **Admin rights come from the passkey sign-in.** Nothing else opens the console: the password, a password reset link and the app's own session get barber access only. Since server 2.44.1 this is built in and no setting turns it off. The `ADMIN_PASSKEY_ONLY` repository variable stays at exactly `on` all the same: servers 2.43.0 and 2.44.0 read it and treat any other value as "the password also works", so leaving it alone keeps a rollback to one of them passkey only.
- **The first passkey, and the way back in if every passkey is lost,** is a setup link made on the server. It works once, for 10 minutes, and is never emailed:
  ```bash
  # On the server
  cd ~/barbersBookServer && NODE_ENV=production node scripts/admin-passkey-link.js you@example.com
  # On a dev machine, against the local database
  cd barbersBookServer && POSTGRES_HOST=localhost node scripts/admin-passkey-link.js you@example.com
  ```
  Open the link in the browser you want the passkey in, then sign in at `/admin/login`.
- **Keep two passkeys.** Add a spare under More > Passkeys. Adding or removing one asks for a touch of the current passkey if the last touch is more than 5 minutes old, and the only passkey cannot be removed.
- **Every passkey added or removed is emailed** to support@thebarbersbook.com and to the admin's own address.
- Passkeys made on the live site work on `www.thebarbersbook.com` and `thebarbersbook.com` only. Local ones work on `http://localhost:5173` only.

## Security Notes

1. **No Public References**: The admin portal has no links from the marketing home page
2. **Protected Routes**: All admin routes require a session opened with a passkey (see above) and the isAdmin flag
3. **Admin Middleware**: Backend checks the session, the passkey and the admin flag on every request
4. **Token Storage**: The admin session is stored in localStorage and ends after 4 hours
5. **Auto Logout**: Unauthorized requests (401) automatically logout and redirect to login

## Deployment

### Backend
Ensure the admin routes are included in your production build and the `isAdmin` column exists in your production database.

### Frontend
Set the production API URL in your environment variables:

```env
VITE_API_URL=https://your-api-domain.com
```

Build and deploy:
```bash
npm run build
```

The admin portal will be accessible at: `https://your-domain.com/admin/login`

## Maintenance

### Adding More Admins
Use the set-admin script, then make them a setup link so they can register a passkey:
```bash
node scripts/set-admin.js new-admin@example.com
node scripts/admin-passkey-link.js new-admin@example.com
```

### Removing Admin Access
Update the user directly in the database or create a remove-admin script:
```sql
UPDATE users SET is_admin = false WHERE email = 'user@example.com';
```

## Troubleshooting

### Can't Login
- "The passkey prompt was closed or timed out": the browser found no passkey for this site on this device, or the prompt was dismissed. Pick your phone when the browser offers it, or use the device the passkey lives on
- No passkey left at all: make a setup link on the server (see "Signing in with a passkey")
- Verify the user exists in the database and `isAdmin` is `true`
- Check API URL is correct in `.env`
- Check backend is running and accessible

### 401 on every admin page
- The server takes a session a passkey opened and nothing else: sign in at `/admin/login`
- If the passkey sign-in itself is refused, check the account's `isAdmin` flag on the server (`node scripts/check-admin.js <email>`)

### 403 "Touch your passkey again to do this"
- Adding or removing a passkey, and Make Admin / Remove Admin, want a passkey touch from the last 5 minutes. The console asks for the touch and retries on its own

### Token Issues
- Clear localStorage and sign in again
- Check JWT_SECRET is consistent across restarts

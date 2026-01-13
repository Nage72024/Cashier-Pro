# 📦 Build Instructions

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0

## Step 1: Install Dependencies

```bash
# From project root
npm run install:all
```

This will install dependencies for:
- Root workspace
- Backend
- Frontend

## Step 2: Configure Environment

### Backend

1. Copy `.env.example` to `.env`:
```bash
cd backend
copy .env.example .env
```

2. Edit `.env` and set your values:
- `ENCRYPTION_KEY`: Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `LICENSE_API_URL`: Your license API endpoint
- Other settings as needed

### Production

1. Copy `.env.production.example` to `.env.production`
2. **Important:** Change all default values!
- Use strong encryption keys
- Set production API URL
- Configure backup settings

## Step 3: Setup Database

```bash
cd backend

# Generate Prisma Client
npx prisma generate

# Create database and run migrations
npx prisma migrate dev

# Seed initial data
npm run prisma:seed
```

This creates:
- Admin user (username: `admin`, password: `Admin@123`, PIN: `1234`)
- Roles and permissions
- Document sequences
- Default settings

## Step 4: Development Mode

```bash
# From project root
npm run dev
```

This starts:
- Frontend dev server on `http://localhost:5173`
- Backend (Electron) watching for changes

## Step 5: Build for Production

```bash
# Build everything
npm run build:prod

# Create distributable
npm run dist:win      # For Windows
npm run dist:mac      # For macOS
npm run dist:linux    # For Linux
```

The built application will be in `backend/release/`.

## Troubleshooting

### Error: "Cannot find module '@prisma/client'"

```bash
cd backend
npx prisma generate
```

### Error: "Database not found"

```bash
cd backend
npx prisma migrate dev
```

### Error: Missing dependencies

```bash
npm run install:all
```

## Production Checklist

- [ ] Change `ENCRYPTION_KEY` in `.env.production`
- [ ] Change `JWT_SECRET` in `.env.production`
- [ ] Set correct `LICENSE_API_URL`
- [ ] Test license activation
- [ ] Test all features
- [ ] Build and test installer
- [ ] Add icons in `build/` folder
- [ ] Code signing (optional)

## License API Integration

Your license API should respond to:

**POST** `/api/v1/activate`

Request:
```json
{
  "machineId": "abc123...",
  "licenseKey": "XXXXX-XXXXX-XXXXX"
}
```

Response (Success):
```json
{
  "success": true,
  "valid": true,
  "planType": "YEARLY",
  "expiryDate": "2026-12-31T00:00:00Z"
}
```

Response (Error):
```json
{
  "success": false,
  "valid": false,
  "message": "Invalid license key"
}
```

## Support

For issues, check:
- `backend/logs/` for error logs
- `backend/prisma/dev.db` for database
- Console output during development


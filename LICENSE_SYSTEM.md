# 🔑 نظام التفعيل - License System Documentation

## نظرة عامة

نظام تفعيل مبسط يعمل عبر API واحدة فقط مع backend خارجي.

## كيف يعمل النظام

### 1. عند أول تشغيل

```
User opens app
   ↓
Check license in database
   ↓
No license found?
   ↓
Show activation screen
   ↓
User enters license key
   ↓
Send to API: { machineId, licenseKey }
   ↓
API validates and returns: { valid, planType, expiryDate }
   ↓
Save to local database
   ↓
App unlocked
```

### 2. التحقق الدوري

- كل 7 أيام: يحاول التحقق من الترخيص online
- إذا فشل الاتصال: يستخدم التحقق المحلي
- إذا انتهى الترخيص: Grace period لمدة 7 أيام

## API Specification

### Endpoint

```
POST https://your-api.com/api/v1/activate
```

### Request

```json
{
  "machineId": "abc123def456...",
  "licenseKey": "XXXXX-XXXXX-XXXXX-XXXXX"
}
```

### Response (Success)

```json
{
  "success": true,
  "valid": true,
  "planType": "YEARLY",
  "expiryDate": "2026-12-31T23:59:59Z"
}
```

### Response (Invalid)

```json
{
  "success": false,
  "valid": false,
  "message": "Invalid license key"
}
```

### Response (Already Used)

```json
{
  "success": false,
  "valid": false,
  "message": "License key already activated on another machine"
}
```

## Backend Implementation

### 1. License Repository
**File:** `backend/src/infrastructure/database/license.repository.ts`

Features:
- `findByMachineId()` - Get local license
- `save()` - Save new license
- `update()` - Update license
- `validate()` - Local validation

### 2. License API Client
**File:** `backend/src/infrastructure/api/license-api.client.ts`

Features:
- `activate()` - Call activation API
- `verify()` - Verify license online
- Timeout handling
- Error handling

### 3. License Service
**File:** `backend/src/infrastructure/database/license.repository.ts`

Features:
- `activateLicense()` - Full activation flow
- `validateLicense()` - Local validation
- `checkLicenseStatus()` - Periodic check
- `getMachineId()` - Get machine identifier

### 4. IPC Handlers
**File:** `backend/src/infrastructure/ipc/handlers/license.handlers.ts`

Channels:
- `license:status` - Get license status
- `license:activate` - Activate with key
- `license:get-machine-id` - Get machine ID
- `license:validate` - Validate license

## Frontend Integration

### 1. License API Client
**File:** `frontend/src/lib/ipcApi/license.ts`

```typescript
import { licenseApi } from '@/lib/ipcApi';

// Get machine ID
const { machineId } = await licenseApi.getMachineId();

// Activate
const result = await licenseApi.activate(licenseKey);

// Check status
const status = await licenseApi.getStatus();
```

### 2. React Hook (Example)

```typescript
import { useQuery, useMutation } from '@tanstack/react-query';
import { licenseApi } from '@/lib/ipcApi';

export function useLicense() {
  const status = useQuery({
    queryKey: ['license', 'status'],
    queryFn: () => licenseApi.getStatus(),
  });

  const activate = useMutation({
    mutationFn: (licenseKey: string) => licenseApi.activate(licenseKey),
  });

  return { status, activate };
}
```

## Plan Types

- **TRIAL**: 30 days trial period
- **YEARLY**: 1 year subscription
- **LIFETIME**: Unlimited usage

## Validation Rules

### Local Validation
1. Check if license exists
2. Check if `is_valid` is true
3. Check expiry date (if exists)
4. Apply grace period if expired

### Online Verification
- Runs every 7 days
- If fails: Continue with local validation
- If succeeds: Update `last_check_date`

### Grace Period
- 7 days after expiry (configurable)
- Shows warning message
- App still works

## Security

### Machine ID
- Generated using `node-machine-id`
- Unique per machine
- Cannot be changed easily

### Encryption
- License keys stored encrypted in database
- Communication with API over HTTPS
- No sensitive data in frontend

## Configuration

### Environment Variables

```bash
# Backend .env
LICENSE_API_URL=https://your-api.com/api/v1/activate
LICENSE_API_TIMEOUT=10000
LICENSE_GRACE_PERIOD_DAYS=7
```

## Testing

### Manual Testing

1. Get machine ID: `license:get-machine-id`
2. Try activation: `license:activate` with test key
3. Check status: `license:status`
4. Verify validation logic

### Test Cases

- ✅ Valid license activates successfully
- ✅ Invalid license shows error
- ✅ Expired license triggers grace period
- ✅ Online verification works
- ✅ Offline validation works
- ✅ Machine ID is consistent

## Deployment

1. Set up your license API backend
2. Configure `LICENSE_API_URL` in `.env.production`
3. Build the app
4. Distribute to customers with license keys

## Customer Flow

1. Customer receives license key from you
2. Customer installs Cashier Pro
3. On first launch: Activation screen appears
4. Customer copies Machine ID (shown on screen)
5. Customer enters license key
6. Click "Activate"
7. App validates online and unlocks
8. License stored locally
9. Periodic checks every 7 days

## Admin Flow (Your Backend)

1. Customer purchases license
2. Generate unique license key
3. Store in database: `{ licenseKey, machineId: null, status: 'unused' }`
4. Send license key to customer
5. When customer activates:
   - Receive: `{ machineId, licenseKey }`
   - Validate license key
   - Check if not already used
   - Link to machineId
   - Return: `{ valid: true, planType, expiryDate }`
6. On subsequent verifications:
   - Check if machineId matches
   - Check if not expired
   - Return validation result

## Database Schema

```sql
-- In your backend API
CREATE TABLE licenses (
  id VARCHAR PRIMARY KEY,
  license_key VARCHAR UNIQUE,
  machine_id VARCHAR,
  plan_type VARCHAR, -- TRIAL, YEARLY, LIFETIME
  status VARCHAR, -- ACTIVE, USED, EXPIRED, REVOKED
  expiry_date DATETIME,
  activated_at DATETIME,
  created_at DATETIME
);
```

## Example API Implementation (Node.js/Express)

```javascript
app.post('/api/v1/activate', async (req, res) => {
  const { machineId, licenseKey } = req.body;
  
  // Find license
  const license = await db.licenses.findOne({ license_key: licenseKey });
  
  if (!license) {
    return res.json({
      success: false,
      valid: false,
      message: 'Invalid license key'
    });
  }
  
  // Check if already used on different machine
  if (license.machine_id && license.machine_id !== machineId) {
    return res.json({
      success: false,
      valid: false,
      message: 'License already activated on another machine'
    });
  }
  
  // Activate
  await db.licenses.update(license.id, {
    machine_id: machineId,
    status: 'ACTIVE',
    activated_at: new Date()
  });
  
  res.json({
    success: true,
    valid: true,
    planType: license.plan_type,
    expiryDate: license.expiry_date
  });
});
```

---

نظام بسيط، آمن، وفعال! 🔐


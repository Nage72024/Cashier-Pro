# Database Schema Documentation

## Overview

This database schema is designed for a professional Point of Sale (POS) system with the following features:
- Multi-user support with role-based access control
- Product catalog with variants, serials, and modifiers
- Inventory management with multi-warehouse support
- Sales and purchase management
- Customer and supplier management
- Shift management
- Expense tracking
- Audit logging

## Key Improvements from Old Schema

### 1. Removed Sync Fields
- Removed `sync_status` and `last_synced_at` fields (unused)
- Cleaner schema focused on core functionality

### 2. Enhanced Indices
- Added indices on frequently queried fields
- Improved query performance for:
  - Product searches (name, barcode, SKU)
  - Invoice queries
  - Customer/Supplier lookups
  - Date-based queries

### 3. Consistent Soft Delete
- All main tables have `deleted_at` field
- Consistent pattern across the schema

### 4. Better Constraints
- Added proper unique constraints
- Improved foreign key relationships
- Added cascade deletions where appropriate

### 5. Enhanced Fields
- Added `is_valid` to LicenseRecord
- Added `is_active` to Warehouse
- Better status enums

## Table Relationships

### Core Relationships
- **Product** → Category, Variants, Serials, Modifiers, Images
- **Invoice** → Customer, Shift, Items, Payments
- **User** → Role, Permissions (via RolePermission)
- **Shift** → User (opener/closer), Invoices, Expenses

### Inventory Flow
1. Purchase → Updates Stock via PurchaseItem
2. Sale → Reduces Stock via InvoiceItem
3. StockMovement → Tracks all inventory changes

## Seeding

Run the seed script to populate initial data:

```bash
npm run prisma:seed
```

This creates:
- Default store settings
- Admin user (username: admin, password: Admin@123)
- Basic roles and permissions
- Document sequences
- Sample categories

## Migrations

```bash
# Create migration
npm run prisma:migrate

# Reset database
npx prisma migrate reset

# View data
npm run prisma:studio
```

## Performance Tips

1. **Use Indices**: Query with indexed fields when possible
2. **Pagination**: Always paginate large lists
3. **Selective Loading**: Use `select` and `include` carefully
4. **Batch Operations**: Use transactions for multiple operations

## Security Notes

- Passwords are hashed with bcrypt
- Soft delete preserves data integrity
- Audit log tracks all important actions
- Role-based permissions control access


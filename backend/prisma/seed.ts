import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PERMISSION_SEEDS } from '../src/common/permission-seed';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // =============================================
  // 1. Store Settings
  // =============================================
  console.log('📝 Creating store settings...');
  await prisma.storeSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      store_name: 'متجري',
      store_mode: 'Retail',
      currency: 'EGP',
      vat_rate: 0.14,
    },
  });

  // =============================================
  // 2. Permissions
  // =============================================
  console.log('🔐 Creating permissions...');
  
  // Use permissions from permission-seed.ts to ensure consistency
  for (const perm of PERMISSION_SEEDS) {
    await prisma.permission.upsert({
      where: { key: perm.key },
      update: { description: perm.description },
      create: perm,
    });
  }

  // =============================================
  // 3. Roles
  // =============================================
  console.log('👥 Creating roles...');
  
  // Admin Role
  const adminRole = await prisma.role.upsert({
    where: { name: 'Admin' },
    update: {},
    create: {
      name: 'Admin',
      description: 'Full system access',
    },
  });

  // Cashier Role
  const cashierRole = await prisma.role.upsert({
    where: { name: 'Cashier' },
    update: {},
    create: {
      name: 'Cashier',
      description: 'Basic POS access',
    },
  });

  // Manager Role
  const managerRole = await prisma.role.upsert({
    where: { name: 'Manager' },
    update: {},
    create: {
      name: 'Manager',
      description: 'Management access',
    },
  });

  // Assign all permissions to Admin
  const allPermissions = await prisma.permission.findMany();
  for (const perm of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        role_id_permission_id: {
          role_id: adminRole.id,
          permission_id: perm.id,
        },
      },
      update: {},
      create: {
        role_id: adminRole.id,
        permission_id: perm.id,
      },
    });
  }

  // Assign basic permissions to Cashier
  // Cashier needs: catalog.read, sales.create_invoice, sales.delete_item
  const cashierPermissions = [
    'catalog.read',
    'sales.create_invoice',
    'sales.delete_item',
  ];
  for (const permKey of cashierPermissions) {
    const perm = await prisma.permission.findUnique({ where: { key: permKey } });
    if (perm) {
      await prisma.rolePermission.upsert({
        where: {
          role_id_permission_id: {
            role_id: cashierRole.id,
            permission_id: perm.id,
          },
        },
        update: {},
        create: {
          role_id: cashierRole.id,
          permission_id: perm.id,
        },
      });
    }
  }

  // =============================================
  // 4. Users
  // =============================================
  console.log('👤 Creating users...');
  
  // Admin User
  console.log('   Creating admin user...');
  const adminHashedPassword = await bcrypt.hash('Admin@123', 10);
  const adminHashedPin = await bcrypt.hash('1234', 10);
  
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@cashierpro.com',
      password_hash: adminHashedPassword,
      pin_code: adminHashedPin,
      status: 'ACTIVE',
      role_id: adminRole.id,
    },
  });

  // Cashier User
  console.log('   Creating cashier user...');
  const cashierHashedPassword = await bcrypt.hash('Cashier@123', 10);
  const cashierHashedPin = await bcrypt.hash('5678', 10);
  
  await prisma.user.upsert({
    where: { username: 'cashier' },
    update: {},
    create: {
      username: 'cashier',
      email: 'cashier@cashierpro.com',
      password_hash: cashierHashedPassword,
      pin_code: cashierHashedPin,
      status: 'ACTIVE',
      role_id: cashierRole.id,
    },
  });

  // =============================================
  // 5. Document Sequences
  // =============================================
  console.log('📄 Creating document sequences...');
  const sequences = [
    { key: 'invoice', prefix: 'INV-', current: 0, padding: 5 },
    { key: 'purchase', prefix: 'PO-', current: 0, padding: 5 },
    { key: 'shift', prefix: 'SHIFT-', current: 0, padding: 4 },
    { key: 'refund', prefix: 'REF-', current: 0, padding: 5 },
    { key: 'held_order', prefix: 'HOLD-', current: 0, padding: 4 },
    { key: 'stock_count', prefix: 'SC-', current: 0, padding: 4 },
  ];

  for (const seq of sequences) {
    await prisma.documentSequence.upsert({
      where: { key: seq.key },
      update: {},
      create: seq,
    });
  }

  // =============================================
  // 6. Print Settings
  // =============================================
  console.log('🖨️ Creating print settings...');
  await prisma.printSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      paper_size: '80mm',
      auto_print: false,
      auto_open_drawer: false,
      header_message: 'شكراً لزيارتكم - Thank you',
      footer_message: 'نسعد بخدمتكم دائماً',
    },
  });

  // =============================================
  // 7. Security Settings
  // =============================================
  console.log('🔒 Creating security settings...');
  await prisma.securitySettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      login_protection: false,
      session_timeout: 30,
      force_logout_enabled: false,
      two_factor_enabled: false,
      pos_pin_enabled: true,
      pos_auto_lock: 5,
      pos_force_pin_reopen: false,
      database_encryption: true,
      critical_files_protection: true,
    },
  });

  // =============================================
  // 8. Expense Categories
  // =============================================
  console.log('💸 Creating expense categories...');
  const expenseCategories = [
    { name: 'إيجار', type: 'OPERATING', description: 'Rent expenses' },
    { name: 'رواتب', type: 'OPERATING', description: 'Salaries' },
    { name: 'كهرباء ومياه', type: 'OPERATING', description: 'Utilities' },
    { name: 'صيانة', type: 'OPERATING', description: 'Maintenance' },
    { name: 'مواد تنظيف', type: 'OPERATING', description: 'Cleaning supplies' },
    { name: 'تسويق', type: 'OPERATING', description: 'Marketing' },
    { name: 'أخرى', type: 'OPERATING', description: 'Other expenses' },
  ];

  for (const category of expenseCategories) {
    await prisma.expenseCategory.upsert({
      where: { id: category.name },
      update: {},
      create: {
        id: category.name,
        ...category,
      },
    });
  }

  // =============================================
  // 9. Sample Categories
  // =============================================
  console.log('📦 Creating sample product categories...');
  const categories = [
    { name: 'إلكترونيات', description: 'Electronics and gadgets' },
    { name: 'ملابس', description: 'Clothing and fashion' },
    { name: 'أغذية', description: 'Food and beverages' },
    { name: 'مستلزمات منزلية', description: 'Home supplies' },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { id: category.name },
      update: {},
      create: {
        id: category.name,
        ...category,
      },
    });
  }

  console.log('✅ Database seeding completed!');
  console.log('');
  console.log('🔑 Default credentials:');
  console.log('');
  console.log('   👨‍💼 Admin User:');
  console.log('      Username: admin');
  console.log('      Password: Admin@123');
  console.log('      PIN: 1234');
  console.log('');
  console.log('   💰 Cashier User:');
  console.log('      Username: cashier');
  console.log('      Password: Cashier@123');
  console.log('      PIN: 5678');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


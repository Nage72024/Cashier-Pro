export type PermissionSeed = {
  key: string;
  description: string;
};

export const PERMISSION_SEEDS: PermissionSeed[] = [
  { key: 'catalog.read', description: 'View catalog lists and product details' },
  { key: 'catalog.write', description: 'Upload product assets and related resources' },
  { key: 'catalog.manage', description: 'Manage catalog entities (products & categories)' },
  { key: 'catalog.create', description: 'Create products or categories inside the catalog' },
  { key: 'catalog.update', description: 'Update products or categories inside the catalog' },
  { key: 'catalog.delete', description: 'Archive or delete catalog products/categories' },
  { key: 'catalog.upload_image', description: 'Upload product images' },
  { key: 'sales.price_override', description: 'Override item price during checkout' },
  { key: 'sales.refund', description: 'Approve or process sales refunds' },
  { key: 'sales.create_invoice', description: 'Create invoices and loyalty operations' },
  { key: 'sales.delete_item', description: 'Remove items from invoice' },
  { key: 'sales.void_invoice', description: 'Void invoices and revert stock/payments' },
  { key: 'shifts.manage', description: 'Open or close shifts' },
  { key: 'users.manage', description: 'Manage users and roles' },
  { key: 'settings.manage', description: 'Manage store, hardware and backup settings' },
];

export const ADMIN_DEFAULT_PERMISSIONS = new Set(PERMISSION_SEEDS.map((permission) => permission.key));


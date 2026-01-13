// Export all IPC API clients

export { authApi } from './auth';
export { licenseApi } from './license';
export { licensingApi } from './licensing';
export { securityApi } from './security';
export { customersApi } from './customer';
export { suppliersApi } from './supplier';
export { settingsApi } from './settings';
export { reportsApi } from './reports';
export { inventoryApi } from './inventory';
export { shiftsApi } from './shifts';
export { salesApi } from './sales';
export { catalogApi } from './catalog';
export { cashApi } from './cash';
export { hardwareApi } from './hardware';
export { stockApi } from './stock';
export { purchasesApi } from './purchases';
export { usersApi } from './users';
export { expensesApi } from './expenses';
export { backupApi } from './backup';

// Re-export types for convenience (avoid duplicate exports)
export * from './auth';
// Export license types but avoid duplicate LicenseStatus export
export type { LicenseStatus as LicenseStatusFromLicense } from './license';
// Export licensing types but rename LicenseStatus to avoid conflict with license.ts
export type { LicenseStatus as LicensingStatus } from './licensing';
export type { TrialStatus, ActivationKeyRecord, GenerateKeyPayload, GenerateKeyResponse, LicensePlan } from './licensing';
export * from './security';
export * from './customer';
export * from './supplier';
export * from './settings';
export * from './reports';
export * from './inventory';
// Export shifts types but rename ShiftReport to avoid conflict
export type { ShiftReport as ShiftReportFromShifts } from './shifts';
export * from './sales';
export * from './catalog';
export * from './cash';
export * from './hardware';
export * from './stock';
export * from './purchases';
export * from './users';
export * from './expenses';
export * from './backup';

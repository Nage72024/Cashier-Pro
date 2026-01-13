import { Routes, Route, Navigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { LoginPage } from '@/pages/LoginPage';
import { LicenseActivationPage } from '@/pages/LicenseActivationPage';
import { ActivationSecurityPage } from '@/pages/activation-security/ActivationSecurityPage';
import { KeysListPage } from '@/pages/activation-security/KeysListPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { POSPage } from '@/pages/pos/POSPage';
import { InvoicesListPage } from '@/pages/sales/InvoicesListPage';
import { InvoiceDetailsPage } from '@/pages/sales/InvoiceDetailsPage';
import { ReturnsPage } from '@/pages/sales/ReturnsPage';
import SettingsPage from '@/pages/settings/SettingsPage';
import { ProductListPage } from '@/pages/catalog/ProductListPage';
import { ProductEditorPage } from '@/pages/catalog/ProductEditorPage';
import { CategoryManagementPage } from '@/pages/catalog/CategoryManagementPage';
import { InventoryPage } from '@/pages/inventory/InventoryPage';
import { CustomersListPage } from '@/pages/customers/CustomersListPage';
import { CustomerDetailsPage } from '@/pages/customers/CustomerDetailsPage';
import { CustomerEditorPage } from '@/pages/customers/CustomerEditorPage';
import { SuppliersListPage } from '@/pages/suppliers/SuppliersListPage';
import { SupplierDetailsPage } from '@/pages/suppliers/SupplierDetailsPage';
import { SupplierEditorPage } from '@/pages/suppliers/SupplierEditorPage';
import { PurchasesListPage } from '@/pages/purchases/PurchasesListPage';
import { CreatePurchasePage } from '@/pages/purchases/CreatePurchasePage';
import { PurchaseDetailsPage } from '@/pages/purchases/PurchaseDetailsPage';
import { PurchasesReportPage } from '@/pages/reports/PurchasesReportPage';
import { ReportsHubPage } from '@/pages/reports/ReportsHubPage';
import { SalesReportPage } from '@/pages/reports/SalesReportPage';
import { ProfitReportPage } from '@/pages/reports/ProfitReportPage';
import { StockReportPage } from '@/pages/reports/StockReportPage';
import { InventoryMovementReportPage } from '@/pages/reports/InventoryMovementReportPage';
import { CustomersReportPage } from '@/pages/reports/CustomersReportPage';
import { SuppliersReportPage } from '@/pages/reports/SuppliersReportPage';
import { TopCustomersReportPage } from '@/pages/reports/TopCustomersReportPage';
import { TopProductsReportPage } from '@/pages/reports/TopProductsReportPage';
import { TopSuppliersReportPage } from '@/pages/reports/TopSuppliersReportPage';
import { SalesHistoryPage } from '@/pages/reports/SalesHistoryPage';
import { ShiftsListPage } from '@/pages/shifts/ShiftsListPage';
import { ShiftStatusPage } from '@/pages/shifts/ShiftStatusPage';
import { OpenShiftPage } from '@/pages/shifts/OpenShiftPage';
import { CloseShiftPage } from '@/pages/shifts/CloseShiftPage';
import { ShiftDetailsPage } from '@/pages/shifts/ShiftDetailsPage';
import { UsersListPage } from '@/pages/users/UsersListPage';
import { UserEditorPage } from '@/pages/users/UserEditorPage';
import { RolesPermissionsPage } from '@/pages/users/RolesPermissionsPage';
import { AuditLogPage } from '@/pages/users/AuditLogPage';
import { ExpensesPage } from '@/pages/expenses/ExpensesPage';

function Router() {
  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/activate" element={<LicenseActivationPage />} />
      
      {/* Protected routes */}
      <Route path="/" element={<DashboardLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="pos" element={<POSPage />} />
        
        {/* Sales Routes */}
        <Route path="sales" element={<Navigate to="/sales/invoices" replace />} />
        <Route path="sales/invoices" element={<InvoicesListPage />} />
        <Route path="sales/invoices/:id" element={<InvoiceDetailsPage />} />
        <Route path="sales/returns" element={<ReturnsPage />} />
        
        {/* Catalog/Products Routes */}
        <Route path="products" element={<ProductListPage />} />
        <Route path="products/new" element={<ProductEditorPage />} />
        <Route path="products/categories" element={<CategoryManagementPage />} />
        <Route path="products/:id" element={<ProductEditorPage />} />
        
        {/* Inventory Routes */}
        <Route path="inventory" element={<InventoryPage />} />
        
        {/* Customers Routes */}
        <Route path="customers" element={<CustomersListPage />} />
        <Route path="customers/new" element={<CustomerEditorPage />} />
        <Route path="customers/:id" element={<CustomerDetailsPage />} />
        <Route path="customers/:id/edit" element={<CustomerEditorPage />} />
        
        {/* Suppliers Routes */}
        <Route path="suppliers" element={<SuppliersListPage />} />
        <Route path="suppliers/new" element={<SupplierEditorPage />} />
        <Route path="suppliers/:id" element={<SupplierDetailsPage />} />
        <Route path="suppliers/:id/edit" element={<SupplierEditorPage />} />
        
        {/* Purchases Routes */}
        <Route path="purchases" element={<PurchasesListPage />} />
        <Route path="purchases/new" element={<CreatePurchasePage />} />
        <Route path="purchases/:id" element={<PurchaseDetailsPage />} />
        
        {/* Reports Routes */}
        <Route path="reports" element={<ReportsHubPage />} />
        <Route path="reports/sales" element={<SalesReportPage />} />
        <Route path="reports/purchases" element={<PurchasesReportPage />} />
        <Route path="reports/profit" element={<ProfitReportPage />} />
        <Route path="reports/stock" element={<StockReportPage />} />
        <Route path="reports/inventory-movements" element={<InventoryMovementReportPage />} />
        <Route path="reports/customers" element={<CustomersReportPage />} />
        <Route path="reports/suppliers" element={<SuppliersReportPage />} />
        <Route path="reports/top-customers" element={<TopCustomersReportPage />} />
        <Route path="reports/top-products" element={<TopProductsReportPage />} />
        <Route path="reports/top-suppliers" element={<TopSuppliersReportPage />} />
        <Route path="reports/history" element={<SalesHistoryPage />} />
        
        {/* Shifts Routes */}
        <Route path="shifts" element={<ShiftsListPage />} />
        <Route path="shifts/current" element={<ShiftStatusPage />} />
        <Route path="shifts/open" element={<OpenShiftPage />} />
        <Route path="shifts/close" element={<CloseShiftPage />} />
        <Route path="shifts/:id" element={<ShiftDetailsPage />} />
        
        <Route path="expenses" element={<ExpensesPage />} />
        <Route path="users" element={<UsersListPage />} />
        <Route path="users/new" element={<UserEditorPage />} />
        <Route path="users/:id" element={<UserEditorPage />} />
        <Route path="users/roles" element={<RolesPermissionsPage />} />
        <Route path="users/audit" element={<AuditLogPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="activation-security" element={<ActivationSecurityPage />} />
        <Route path="activation-security/keys" element={<KeysListPage />} />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default Router;

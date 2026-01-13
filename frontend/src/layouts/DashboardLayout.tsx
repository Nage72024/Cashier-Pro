import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  Factory, 
  ShoppingBag, 
  BarChart3, 
  Clock, 
  User, 
  Receipt, 
  Settings,
  Menu,
  X,
  Globe,
  FileText,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Layers,
  Warehouse,
  Key,
  Shield,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

const navigation = [
  { name: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'pos', href: '/pos', icon: ShoppingCart },
  { 
    name: 'sales', 
    icon: FileText,
    children: [
      { name: 'invoices', href: '/sales/invoices', icon: FileText },
      { name: 'returns', href: '/sales/returns', icon: RotateCcw },
    ]
  },
  { 
    name: 'catalog', 
    icon: Package,
    children: [
      { name: 'products', href: '/products', icon: Package },
      { name: 'categories', href: '/products/categories', icon: Layers },
    ]
  },
  { name: 'inventory', href: '/inventory', icon: Warehouse },
  { name: 'customers', href: '/customers', icon: Users },
  { name: 'suppliers', href: '/suppliers', icon: Factory },
  { name: 'purchases', href: '/purchases', icon: ShoppingBag },
  { name: 'reports', href: '/reports', icon: BarChart3 },
  { name: 'shifts', href: '/shifts', icon: Clock },
  { name: 'expenses', href: '/expenses', icon: Receipt },
  { name: 'users', href: '/users', icon: User },
  { name: 'activation-security', href: '/activation-security', icon: Shield },
  { name: 'settings', href: '/settings', icon: Settings },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedItems, setExpandedItems] = useState<string[]>(['sales', 'catalog']);
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { logout, user } = useAuthStore();
  const navigate = useNavigate();

  const toggleExpanded = (name: string) => {
    setExpandedItems(prev =>
      prev.includes(name) ? prev.filter(item => item !== name) : [...prev, name]
    );
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'ar' ? 'en' : 'ar';
    i18n.changeLanguage(newLang);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-50 flex w-64 flex-col bg-white dark:bg-gray-800 shadow-lg transition-transform duration-300 lg:relative lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : i18n.language === 'ar' ? 'translate-x-full' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 bg-gradient-to-r from-blue-600 to-blue-700">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-6 w-6 text-white" />
            <span className="text-xl font-bold text-white">Cashier Pro</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white hover:bg-blue-800"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            
            // Check if item has children (submenu)
            if (item.children) {
              const isExpanded = expandedItems.includes(item.name);
              const isAnyChildActive = item.children.some(child => 
                location.pathname.startsWith(child.href)
              );
              
              return (
                <div key={item.name}>
                  <button
                    onClick={() => toggleExpanded(item.name)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200',
                      isAnyChildActive
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 shadow-sm'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 flex-shrink-0" />
                      <span className="truncate">{t(`navigation.${item.name}`)}</span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  
                  {isExpanded && (
                    <div className="mt-1 space-y-1 pr-2">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;
                        const isChildActive = location.pathname.startsWith(child.href);
                        
                        return (
                          <Link
                            key={child.name}
                            to={child.href}
                            className={cn(
                              'flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200',
                              isChildActive
                                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                            )}
                          >
                            <ChildIcon className="h-4 w-4 flex-shrink-0" />
                            <span className="truncate">{t(`navigation.${child.name}`)}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            
            // Regular menu item (no children)
            const isActive = location.pathname.startsWith(item.href);
            
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 shadow-sm'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                )}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                <span className="truncate">{t(`navigation.${item.name}`)}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-3 space-y-2">
          {user && (
            <div className="px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
              <div className="font-medium">{user.username}</div>
              <div className="text-xs text-gray-500 dark:text-gray-500">{user.role}</div>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            className="w-full justify-start gap-2 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <Globe className="h-4 w-4" />
            {i18n.language === 'ar' ? 'English' : 'العربية'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start gap-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800"
          >
            <LogOut className="h-4 w-4" />
            {t('auth.logout') || 'تسجيل الخروج'}
          </Button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center gap-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 sm:px-6 shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex-1" />

          {/* User menu */}
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden sm:inline text-sm font-medium text-gray-700 dark:text-gray-300">
              مرحباً بك
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}


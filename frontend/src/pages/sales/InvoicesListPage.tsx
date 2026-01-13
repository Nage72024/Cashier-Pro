import { useState, useMemo } from 'react';
import { Eye, Printer, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { InvoiceFilters } from '@/components/sales/InvoiceFilters';
import { InvoiceStatusBadge } from '@/components/sales/InvoiceStatusBadge';
import { useInvoices } from '@/hooks/queries/useSales';

const ITEMS_PER_PAGE = 20;

export const InvoicesListPage = () => {
  const navigate = useNavigate();
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch invoices
  const { data: invoicesData, isLoading } = useInvoices({
    from: dateFrom || undefined,
    to: dateTo || undefined,
    limit: ITEMS_PER_PAGE,
    page: currentPage,
  });

  // Filter invoices locally (for search and status)
  const filteredInvoices = useMemo(() => {
    if (!invoicesData?.items) return [];

    return invoicesData.items.filter((invoice) => {
      const matchesSearch =
        !searchTerm ||
        invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.customer?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        '';

      const matchesStatus = !statusFilter || invoice.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoicesData?.items, searchTerm, statusFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    if (!filteredInvoices.length) {
      return {
        total: 0,
        count: 0,
        paid: 0,
        hold: 0,
        void: 0,
      };
    }

    return {
      total: filteredInvoices.reduce((sum, inv) => sum + inv.total, 0),
      count: filteredInvoices.length,
      paid: filteredInvoices.filter((inv) => inv.status === 'Paid').length,
      hold: filteredInvoices.filter((inv) => inv.status === 'Hold').length,
      void: filteredInvoices.filter((inv) => inv.status === 'Void').length,
    };
  }, [filteredInvoices]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const handleViewInvoice = (invoiceId: string) => {
    navigate(`/sales/invoices/${invoiceId}`);
  };

  const handlePrintInvoice = (invoiceId: string) => {
    navigate(`/sales/invoices/${invoiceId}?print=true`);
  };

  const totalPages = invoicesData?.meta.totalPages || 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">فواتير البيع</h1>
          <p className="text-muted-foreground">عرض وإدارة فواتير البيع</p>
        </div>
        <Button onClick={() => navigate('/pos')}>
          <FileText className="h-4 w-4 mr-2" />
          فاتورة جديدة
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.count}</div>
            <p className="text-xs text-muted-foreground">إجمالي الفواتير</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-emerald-600">
              {stats.total.toFixed(2)} EGP
            </div>
            <p className="text-xs text-muted-foreground">إجمالي المبلغ</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-emerald-600">{stats.paid}</div>
            <p className="text-xs text-muted-foreground">فواتير مدفوعة</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-amber-600">{stats.hold}</div>
            <p className="text-xs text-muted-foreground">فواتير محفوظة</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <InvoiceFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
        onReset={handleResetFilters}
      />

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center py-8">جاري التحميل...</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>العميل</TableHead>
                      <TableHead>الإجمالي</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInvoices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          لا توجد فواتير
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredInvoices.map((invoice) => (
                        <TableRow key={invoice.id} className="cursor-pointer hover:bg-muted/50">
                          <TableCell
                            className="font-medium"
                            onClick={() => handleViewInvoice(invoice.id)}
                          >
                            {invoice.invoiceNumber}
                          </TableCell>
                          <TableCell onClick={() => handleViewInvoice(invoice.id)}>
                            {new Date(invoice.createdAt).toLocaleDateString('ar-EG', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </TableCell>
                          <TableCell onClick={() => handleViewInvoice(invoice.id)}>
                            {invoice.customer?.name ?? 'عميل عابر'}
                          </TableCell>
                          <TableCell onClick={() => handleViewInvoice(invoice.id)}>
                            {invoice.total.toFixed(2)} EGP
                          </TableCell>
                          <TableCell onClick={() => handleViewInvoice(invoice.id)}>
                            <InvoiceStatusBadge status={invoice.status} />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewInvoice(invoice.id)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                عرض
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePrintInvoice(invoice.id);
                                }}
                              >
                                <Printer className="h-4 w-4 mr-1" />
                                طباعة
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="border-t p-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                        />
                      </PaginationItem>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <PaginationItem key={page}>
                          <PaginationLink
                            onClick={() => setCurrentPage(page)}
                            isActive={currentPage === page}
                            className="cursor-pointer"
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className={
                            currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'
                          }
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};


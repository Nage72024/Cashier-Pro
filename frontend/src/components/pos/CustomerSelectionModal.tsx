import { useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { customersApi } from '@/lib/ipcApi';

interface CustomerSelectionModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (customerId: string | null) => void;
  selectedCustomer: string | null;
}

export const CustomerSelectionModal = ({
  open,
  onClose,
  onSelect,
  selectedCustomer,
}: CustomerSelectionModalProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const { data: customers } = useQuery({
    queryKey: ['customers', 'list'],
    queryFn: () => customersApi.list(),
    enabled: open,
  });

  const filteredCustomers = customers?.filter((c: any) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone?.toLowerCase().includes(searchTerm.toLowerCase())
  ) ?? [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>اختيار العميل</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="ابحث عن العميل..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-10"
            />
          </div>
          <div className="max-h-96 overflow-y-auto space-y-2">
            <button
              type="button"
              className={`w-full rounded-md border p-3 text-right ${
                selectedCustomer === null
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background hover:bg-accent'
              }`}
              onClick={() => onSelect(null)}
            >
              بدون عميل
            </button>
            {filteredCustomers.map((customer: any) => (
              <button
                key={customer.id}
                type="button"
                className={`w-full rounded-md border p-3 text-right flex items-center ${
                  selectedCustomer === customer.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background hover:bg-accent'
                }`}
                onClick={() => onSelect(customer.id)}
              >
                <UserPlus className="h-4 w-4 ml-2" />
                <span>{customer.name}</span>
                {customer.phone && <span className="text-xs opacity-70 mr-2">({customer.phone})</span>}
              </button>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button onClick={onClose}>تأكيد</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

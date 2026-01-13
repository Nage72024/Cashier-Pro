import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface InvoiceStatusBadgeProps {
  status: string;
  className?: string;
}

export const InvoiceStatusBadge = ({ status, className }: InvoiceStatusBadgeProps) => {
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'Paid':
        return 'مدفوع';
      case 'Hold':
        return 'محفوظ';
      case 'Void':
        return 'ملغي';
      case 'Refunded':
        return 'مسترجع';
      case 'PartialRefund':
        return 'استرجاع جزئي';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Paid':
        return 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100';
      case 'Hold':
        return 'bg-amber-100 text-amber-800 hover:bg-amber-100';
      case 'Void':
        return 'bg-red-100 text-red-800 hover:bg-red-100';
      case 'Refunded':
        return 'bg-purple-100 text-purple-800 hover:bg-purple-100';
      case 'PartialRefund':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
      default:
        return 'bg-gray-100 text-gray-800 hover:bg-gray-100';
    }
  };

  return (
    <Badge className={cn(getStatusColor(status), className)}>
      {getStatusLabel(status)}
    </Badge>
  );
};


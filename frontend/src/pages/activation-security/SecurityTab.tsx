import { SecuritySettingsForm } from '@/components/security/SecuritySettingsForm';
import { LoginAttemptsTable } from '@/components/security/LoginAttemptsTable';

export const SecurityTab = () => {
  return (
    <div className="space-y-6">
      <SecuritySettingsForm />
      <LoginAttemptsTable />
    </div>
  );
};


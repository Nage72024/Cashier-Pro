export interface LicenseRecordEntity {
  machine_id: string;
  activation_key: string;
  plan_type: 'TRIAL' | 'DAILY' | 'YEARLY' | 'THREE_YEARS' | 'LIFETIME';
  expiry_date?: Date | null;
  last_check_date?: Date | null;
  is_valid: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface LicenseValidationResult {
  isValid: boolean;
  planType?: string;
  expiryDate?: Date;
  message?: string;
}



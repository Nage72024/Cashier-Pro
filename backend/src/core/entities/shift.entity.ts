import { Decimal, ShiftStatus } from '../types/common.types';

export interface ShiftSessionEntity {
  id: string;
  shift_number: number;
  status: ShiftStatus;
  opening_balance: Decimal;
  expected_cash: Decimal;
  actual_cash?: Decimal | null;
  opened_by_id: string;
  closed_by_id?: string | null;
  opened_at: Date;
  closed_at?: Date | null;
  notes?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ShiftCashMovementEntity {
  id: string;
  shift_id: string;
  type: 'OPENING' | 'IN' | 'OUT' | 'CLOSING';
  amount: Decimal;
  reason?: string | null;
  created_by: string;
  created_at: Date;
}

export interface ShiftReportEntity {
  id: string;
  shift_id: string;
  summary_json: string;
  generated_at: Date;
}



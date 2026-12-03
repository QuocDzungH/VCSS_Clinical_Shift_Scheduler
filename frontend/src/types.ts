export type Page = 'schedule' | 'staff' | 'requests';
export type ShiftCode = 'D' | 'N' | 'AD' | 'CN' | 'P' | 'NB' | '';
export interface Staff { id: string; role: string; team: number }
export type Roster = Record<string, ShiftCode[]>;
export interface LeaveRequest {
  id: number; staffId: string; day: number; shift: ShiftCode; reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

import type { LeaveRequest, Roster, ShiftCode, Staff } from '../types';

export const shifts: { code: ShiftCode; label: string; hours: number }[] = [
  { code: 'D', label: 'Ca ngày', hours: 12 }, { code: 'N', label: 'Ca đêm', hours: 12 },
  { code: 'AD', label: 'Hành chính', hours: 8 }, { code: 'CN', label: 'Ca chủ nhật', hours: 8 },
  { code: 'P', label: 'Nghỉ phép', hours: 0 }, { code: 'NB', label: 'Nghỉ bù', hours: 0 },
  { code: '', label: 'Không phân ca', hours: 0 },
];
export const staff: Staff[] = Array.from({ length: 16 }, (_, i) => ({
  id: i < 4 ? `LeadDD${i + 1}` : `NV${i - 3}`,
  role: i < 4 ? 'Điều dưỡng trưởng tua' : 'Điều dưỡng', team: i % 4 + 1,
}));
export function createRoster(year: number, month: number): Roster {
  const count = new Date(year, month + 1, 0).getDate();
  const rotation: ShiftCode[] = ['D', 'N', '', '', 'AD', 'D', 'NB', ''];
  return Object.fromEntries(staff.map((person, index) => [person.id,
    Array.from({ length: count }, (_, day) => rotation[(day + index * 2) % rotation.length]),
  ]));
}
export const initialRequests: LeaveRequest[] = [
  { id: 1, staffId: 'NV2', day: 12, shift: 'P', reason: 'Việc gia đình (giả lập)', status: 'pending' },
  { id: 2, staffId: 'NV7', day: 18, shift: 'P', reason: 'Nghỉ phép năm (giả lập)', status: 'pending' },
  { id: 3, staffId: 'NV5', day: 22, shift: 'NB', reason: 'Đăng ký nghỉ bù (giả lập)', status: 'pending' },
];
export const shiftHours = (code: ShiftCode) => shifts.find(shift => shift.code === code)?.hours ?? 0;

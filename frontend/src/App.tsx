import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AppLayout } from './layouts/AppLayout';
import { SchedulePage } from './pages/SchedulePage';
import { StaffPage } from './pages/StaffPage';
import { RequestsPage } from './pages/RequestsPage';
import { Modal } from './components/Modal';
import { Button } from './components/ui';
import { createRoster, initialRequests, shifts, staff } from './data/demo';
import type { LeaveRequest, Page, Roster, ShiftCode } from './types';

interface Period { roster: Roster; locked: boolean; requests: LeaveRequest[] }
const pageFromHash = (): Page => {
  const page = window.location.hash.slice(1);
  return page === 'staff' || page === 'requests' ? page : 'schedule';
};
const newPeriod = (year: number, month: number): Period => ({
  roster: createRoster(year, month), locked: false,
  requests: year === 2026 && month === 11 ? initialRequests.map(r => ({ ...r })) : [],
});

export default function App() {
  const [page, setPage] = useState<Page>(pageFromHash);
  const [date, setDate] = useState({ year: 2026, month: 11 });
  const key = `${date.year}-${date.month}`;
  const [periods, setPeriods] = useState<Record<string, Period>>({ '2026-11': newPeriod(2026, 11) });
  const period = periods[key];
  const [editing, setEditing] = useState<{ id: string; day: number; code: ShiftCode } | null>(null);
  const [confirmLock, setConfirmLock] = useState(false);
  const [toast, setToast] = useState('');
  useEffect(() => {
    const handler = () => setPage(pageFromHash());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const navigate = (next: Page) => { window.location.hash = next; setPage(next); };
  const updatePeriod = (update: (current: Period) => Period) => setPeriods(prev => ({ ...prev, [key]: update(prev[key]) }));
  const changeMonth = (delta: number) => {
    const next = new Date(date.year, date.month + delta, 1);
    const year = next.getFullYear(); const month = next.getMonth();
    setPeriods(prev => prev[`${year}-${month}`] ? prev : { ...prev, [`${year}-${month}`]: newPeriod(year, month) });
    setDate({ year, month });
  };
  const saveShift = () => {
    if (!editing || period.locked) return;
    updatePeriod(current => ({ ...current, roster: { ...current.roster, [editing.id]: current.roster[editing.id].map((code, day) => day === editing.day ? editing.code : code) } }));
    setEditing(null); setToast('Đã cập nhật ca trong bản demo.');
  };
  const resolve = (id: number, approved: boolean) => {
    if (period.locked) return;
    const request = period.requests.find(r => r.id === id);
    if (!request || request.status !== 'pending') return;
    updatePeriod(current => ({ ...current,
      requests: current.requests.map(r => r.id === id ? { ...r, status: approved ? 'approved' : 'rejected' } : r),
      roster: approved ? { ...current.roster, [request.staffId]: current.roster[request.staffId].map((code, day) => day === request.day - 1 ? request.shift : code) } : current.roster,
    }));
    setToast(approved ? 'Đã duyệt và cập nhật ô lịch demo tương ứng.' : 'Đã từ chối yêu cầu demo.');
  };
  const exportCsv = () => {
    const days = new Date(date.year, date.month + 1, 0).getDate();
    const rows = [['Mã nhân sự', 'Tua', ...Array.from({ length: days }, (_, i) => `${i + 1}/${date.month + 1}/${date.year}`)], ...staff.map(p => [p.id, p.team, ...period.roster[p.id]])];
    const csv = '\uFEFF' + rows.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = `SC04-demo-${date.year}-${date.month + 1}.csv`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast('Đã xuất CSV dữ liệu giả lập của kỳ đang xem.');
  };
  const pending = period.requests.filter(r => r.status === 'pending').length;
  return <><a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Đến nội dung chính</a><AppLayout page={page} onNavigate={navigate} pending={pending}>
    {page === 'schedule' && <SchedulePage roster={period.roster} {...date} locked={period.locked} pending={pending} onMonth={changeMonth} onEdit={(id, day, code) => setEditing({ id, day, code })} onLock={() => setConfirmLock(true)} onExport={exportCsv} onRequests={() => navigate('requests')} />}
    {page === 'staff' && <StaffPage roster={period.roster} />}
    {page === 'requests' && <RequestsPage requests={period.requests} {...date} locked={period.locked} onResolve={resolve} />}
  </AppLayout>
  {editing && <Modal title="Điều chỉnh ca trực" onClose={() => setEditing(null)}><p className="modal-description">{editing.id} · Ngày {editing.day + 1}/{date.month + 1}/{date.year}</p><label className="form-label" htmlFor="shift">Ca trực</label><select id="shift" className="full-width" value={editing.code} onChange={e => setEditing({ ...editing, code: e.target.value as ShiftCode })}>{shifts.map(s => <option key={s.code} value={s.code}>{s.code || '–'} · {s.label}</option>)}</select><p className="notice">Thay đổi chỉ lưu trong phiên demo. Chưa kiểm tra các ràng buộc xếp lịch.</p><div className="modal-actions"><Button onClick={() => setEditing(null)}>Hủy</Button><Button variant="primary" onClick={saveShift}>Cập nhật ca</Button></div></Modal>}
  {confirmLock && <Modal title={period.locked ? 'Mở lại bản nháp?' : 'Chốt bản demo?'} onClose={() => setConfirmLock(false)}><p className="modal-description">{period.locked ? 'Bạn có thể tiếp tục sửa ca và xử lý yêu cầu sau khi mở lại.' : 'Thao tác sẽ khóa chỉnh sửa trong phiên demo. Lịch chưa được bộ kiểm tra quy tắc xác nhận và chưa được gửi đến nhân sự.'}</p><div className="modal-actions"><Button onClick={() => setConfirmLock(false)}>Hủy</Button><Button variant="primary" onClick={() => { updatePeriod(p => ({ ...p, locked: !p.locked })); setConfirmLock(false); setToast(period.locked ? 'Đã mở lại bản nháp demo.' : 'Đã khóa bản demo trong phiên này.'); }}>Xác nhận</Button></div></Modal>}
  <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite">{toast && <><CheckCircle2 size={18} />{toast}</>}</div></>;
}

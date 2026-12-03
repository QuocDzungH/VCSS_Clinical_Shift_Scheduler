import { useState } from 'react';
import { ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Download, LockKeyhole, Search, ShieldCheck, Sun, Users, Clock3, Info } from 'lucide-react';
import type { Roster, ShiftCode } from '../types';
import { shifts, staff } from '../data/demo';
import { Badge, Button, ShiftBadge } from '../components/ui';
import { StatCard } from '../components/StatCard';
import { RosterTable } from '../components/RosterTable';

export function SchedulePage({ roster, month, year, locked, pending, onMonth, onEdit, onLock, onExport, onRequests }: {
  roster: Roster; month: number; year: number; locked: boolean; pending: number;
  onMonth: (delta: number) => void; onEdit: (id: string, day: number, code: ShiftCode) => void;
  onLock: () => void; onExport: () => void; onRequests: () => void;
}) {
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('');
  const dayShifts = Object.values(roster).flat().filter(c => c === 'D').length;
  const nightShifts = Object.values(roster).flat().filter(c => c === 'N').length;
  return <><div className="page-heading"><div><div className="eyebrow">MỖI CA TRỰC, MỘT SỰ AN TÂM</div><h1>Lịch trực của khoa <span className="heading-dot">.</span></h1><p>Một nơi để theo dõi, điều chỉnh và phối hợp lịch trực của cả nhóm.</p></div><div className="heading-actions"><Button onClick={onExport}><Download size={16} /> Xuất CSV</Button><Button variant="primary" onClick={onLock}>{locked ? <LockKeyhole size={16} /> : <Check size={17} />}{locked ? 'Mở lại bản nháp' : 'Chốt bản demo'}</Button></div></div>
    <section className="stats-grid" aria-label="Tổng quan kỳ lịch"><StatCard icon={Users} label="Nhân sự trong kỳ" value={staff.length} detail="4 tua trực · Điều dưỡng" /><StatCard icon={Sun} label="Tổng ca ngày" value={dayShifts} detail="Mã D · 12 giờ / ca (giả lập)" /><StatCard icon={Clock3} label="Tổng ca đêm" value={nightShifts} detail="Mã N · 12 giờ / ca (giả lập)" /><StatCard icon={CalendarDays} label="Yêu cầu chờ duyệt" value={pending.toString().padStart(2, '0')} detail="Xem và xử lý tại mục Yêu cầu" /></section>
    <div className="workspace-grid"><section className="panel schedule-panel"><div className="panel-toolbar"><div className="period-picker"><span className="calendar-icon"><CalendarDays size={20} /></span><div><h2>Tháng {String(month + 1).padStart(2, '0')}, {year}</h2><span className="subtle">01/{month + 1} – {new Date(year, month + 1, 0).getDate()}/{month + 1}/{year}</span></div><Badge tone={locked ? 'success' : 'warning'}>{locked ? 'Đã chốt demo' : 'Bản nháp'}</Badge></div><div className="month-controls"><button className="icon-button" aria-label="Tháng trước" onClick={() => onMonth(-1)}><ChevronLeft size={18} /></button><button className="icon-button" aria-label="Tháng sau" onClick={() => onMonth(1)}><ChevronRight size={18} /></button></div></div>
    <div className="table-toolbar"><div className="segmented"><span className="selected">Bảng phân ca</span><span>{new Date(year, month + 1, 0).getDate()} ngày</span></div><div className="table-filters"><label className="search-field"><Search size={15} /><input aria-label="Tìm mã nhân sự trong lịch" placeholder="Tìm nhân sự…" value={query} onChange={e => setQuery(e.target.value)} /></label><select aria-label="Lọc tua trực" value={team} onChange={e => setTeam(e.target.value)}><option value="">Tất cả tua</option>{[1, 2, 3, 4].map(n => <option key={n} value={n}>Tua {n}</option>)}</select></div></div>
    <RosterTable roster={roster} month={month} year={year} query={query} team={team} locked={locked} onEdit={onEdit} />
    <div className="table-bottom"><span><Info size={14} /> {locked ? 'Mở lại bản nháp để điều chỉnh ca.' : 'Chọn một ô trong bảng để thay đổi ca trực.'}</span><span>Cuộn ngang để xem cả tháng →</span></div></section>
    <aside className="schedule-aside"><section className="panel notes-panel"><div className="section-kicker">CẦN QUAN TÂM</div><h2>Mọi việc trong tầm tay.</h2><p>Kiểm tra yêu cầu của nhân sự trước khi hoàn thiện lịch.</p><button className="attention-link" onClick={onRequests}><span className="attention-count">{pending}</span><span>Yêu cầu nghỉ<small>Đang chờ bạn xử lý</small></span><ArrowRight size={18} /></button><div className="review-note"><ShieldCheck size={20} /><div><strong>Kiểm tra quy tắc</strong><p>Chưa kết nối bộ kiểm tra CP-SAT. Bản demo chưa đánh giá tính hợp lệ của lịch.</p></div></div></section><section className="panel legend-panel"><h2>Chú giải ca trực</h2>{shifts.map(shift => <div className="legend-row" key={shift.code}><ShiftBadge code={shift.code} /><span>{shift.label}</span>{shift.hours > 0 && <small>{shift.hours}h</small>}</div>)}<p className="legend-note">Màu ca kế thừa mẫu lịch hiện tại của nhóm.</p></section></aside></div>
  </>;
}

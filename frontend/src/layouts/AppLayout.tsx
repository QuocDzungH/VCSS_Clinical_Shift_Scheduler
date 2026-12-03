import type { ReactNode } from 'react';
import { CalendarDays, ClipboardList, Users, ArrowUpRight, FlaskConical, ChevronDown } from 'lucide-react';
import type { Page } from '../types';

const navigation = [
  { id: 'schedule', label: 'Lịch trực', icon: CalendarDays },
  { id: 'staff', label: 'Nhân sự', icon: Users },
  { id: 'requests', label: 'Yêu cầu', icon: ClipboardList },
] as const;

export function AppLayout({ page, onNavigate, pending, children }: { page: Page; onNavigate: (page: Page) => void; pending: number; children: ReactNode }) {
  return <div className="app-shell">
    <header className="app-header">
      <a className="brand" href="#schedule" onClick={() => onNavigate('schedule')}><span className="brand-icon"><CalendarDays size={23} /></span><span>Xếp lịch trực<small>SC-04 · KHÔNG GIAN ĐIỀU PHỐI</small></span></a>
      <nav aria-label="Điều hướng chính">{navigation.map(({ id, label, icon: Icon }) => <a key={id} href={`#${id}`} className={page === id ? 'nav-link active' : 'nav-link'} aria-current={page === id ? 'page' : undefined} onClick={() => onNavigate(id)}><Icon size={17} />{label}{id === 'requests' && pending > 0 && <span className="count">{pending}</span>}</a>)}</nav>
      <div className="profile"><span className="avatar">ĐP</span><span>Điều phối viên<small>Tài khoản demo</small></span></div>
    </header>
    <div className="context-bar"><span><span className="status-dot" /> Khoa giả lập <ChevronDown size={14} /></span><span>Điều dưỡng nội trú <ArrowUpRight size={14} /></span><span className="demo-label"><FlaskConical size={14} /> Dữ liệu giả lập</span></div>
    <main id="main-content" tabIndex={-1}>{children}</main>
    <footer className="app-footer"><span>SC-04 <span className="footer-divider">/</span> Cùng nhau xây dựng một lịch trực tốt hơn.</span><span>Frontend demo · Chưa kết nối backend</span></footer>
  </div>;
}

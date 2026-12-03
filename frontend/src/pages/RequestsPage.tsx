import { useState } from 'react';
import { Check, X, ClipboardCheck } from 'lucide-react';
import type { LeaveRequest } from '../types';
import { Badge, Button, EmptyState, ShiftBadge } from '../components/ui';

export function RequestsPage({ requests, month, year, locked, onResolve }: { requests: LeaveRequest[]; month: number; year: number; locked: boolean; onResolve: (id: number, approved: boolean) => void }) {
  const [filter, setFilter] = useState('pending');
  const filtered = requests.filter(r => filter === 'all' || r.status === filter);
  return <><div className="page-heading"><div><div className="eyebrow">PHỐI HỢP TRONG NHÓM</div><h1>Yêu cầu nghỉ</h1><p>Duyệt yêu cầu giả lập cho tháng {month + 1}/{year}. Khi duyệt, ô lịch tương ứng sẽ được cập nhật.</p></div><Badge tone="warning">{requests.filter(r => r.status === 'pending').length} chờ xử lý</Badge></div>
    {locked && <div className="notice">Kỳ lịch đã chốt. Mở lại bản nháp ở trang Lịch trực để xử lý yêu cầu.</div>}
    <section className="panel"><div className="panel-toolbar"><h2><ClipboardCheck size={19} /> Yêu cầu của nhân sự</h2><select aria-label="Lọc trạng thái yêu cầu" value={filter} onChange={e => setFilter(e.target.value)}><option value="pending">Chờ duyệt</option><option value="approved">Đã duyệt</option><option value="rejected">Từ chối</option><option value="all">Tất cả</option></select></div>
    {filtered.length ? <div className="request-list">{filtered.map(request => <article className="request-card" key={request.id}><span className="person-avatar">ĐD</span><div className="request-info"><h3>{request.staffId} <span>· {request.day}/{month + 1}/{year}</span></h3><p>{request.reason}</p></div><ShiftBadge code={request.shift} />{request.status === 'pending' ? <div className="request-actions"><Button disabled={locked} onClick={() => onResolve(request.id, false)}><X size={15} /> Từ chối</Button><Button variant="primary" disabled={locked} onClick={() => onResolve(request.id, true)}><Check size={15} /> Duyệt</Button></div> : <Badge tone={request.status === 'approved' ? 'success' : 'neutral'}>{request.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối'}</Badge>}</article>)}</div> : <EmptyState>Không có yêu cầu trong trạng thái này.</EmptyState>}</section></>;
}

import { Search, Users } from 'lucide-react';
import { useState } from 'react';
import { staff, shiftHours } from '../data/demo';
import type { Roster } from '../types';
import { Badge, EmptyState } from '../components/ui';

export function StaffPage({ roster }: { roster: Roster }) {
  const [query, setQuery] = useState('');
  const people = staff.filter(person => person.id.toLowerCase().includes(query.toLowerCase()));
  return <><div className="page-heading"><div><div className="eyebrow">ĐỘI NGŨ CỦA KHOA</div><h1>Nhân sự</h1><p>Thông tin điều dưỡng và phân bố ca trong kỳ đang xem.</p></div><Badge>{staff.length} nhân sự giả lập</Badge></div>
    <section className="panel"><div className="panel-toolbar"><h2><Users size={19} /> Danh sách nhân sự</h2><label className="search-field"><Search size={16} /><input aria-label="Tìm nhân sự" placeholder="Tìm mã nhân sự…" value={query} onChange={e => setQuery(e.target.value)} /></label></div>
    {people.length ? <div className="staff-grid">{people.map(person => <article className="staff-card" key={person.id}><span className={`person-avatar team-${person.team}`}>{person.id.startsWith('Lead') ? 'ĐT' : 'ĐD'}</span><h3>{person.id}</h3><p>{person.role}</p><Badge>Tua {person.team}</Badge><div className="staff-metrics"><span><strong>{roster[person.id].filter(c => c === 'D').length}</strong>Ca ngày</span><span><strong>{roster[person.id].filter(c => c === 'N').length}</strong>Ca đêm</span><span><strong>{roster[person.id].reduce((n, c) => n + shiftHours(c), 0)}</strong>Giờ trực</span></div></article>)}</div> : <EmptyState>Không tìm thấy nhân sự.</EmptyState>}</section></>;
}

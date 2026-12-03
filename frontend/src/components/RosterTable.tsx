import { staff, shiftHours } from '../data/demo';
import type { Roster, ShiftCode } from '../types';
import { ShiftBadge, EmptyState } from './ui';

export function RosterTable({ roster, year, month, query, team, locked, onEdit }: {
  roster: Roster; year: number; month: number; query: string; team: string; locked: boolean;
  onEdit: (id: string, day: number, code: ShiftCode) => void;
}) {
  const people = staff.filter(p => p.id.toLowerCase().includes(query.toLowerCase()) && (!team || String(p.team) === team));
  const days = Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => new Date(year, month, i + 1));
  if (!people.length) return <EmptyState>Không có nhân sự phù hợp. Thử thay đổi từ khóa hoặc tua trực.</EmptyState>;
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Bảng lịch trực, cuộn ngang để xem cả tháng">
    <table className="roster-table"><caption className="sr-only">Lịch trực tháng {month + 1}/{year}. Chọn ô để sửa ca.</caption><thead><tr><th scope="col" className="person-col">Nhân sự <small>{people.length} người</small></th>{days.map((date, day) => <th scope="col" key={day} className={`${[0, 6].includes(date.getDay()) ? 'weekend' : ''} ${year === 2026 && month === 11 && day === 1 ? 'today' : ''}`}><small>{['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][date.getDay()]}</small>{date.getDate().toString().padStart(2, '0')}</th>)}<th scope="col">Giờ</th></tr></thead>
    <tbody>{people.map(person => <tr key={person.id}><th scope="row" className="person-col"><span className={`person-avatar team-${person.team}`}>{person.id.startsWith('Lead') ? 'ĐT' : 'ĐD'}</span><span>{person.id}<small>Tua {person.team}</small></span></th>{days.map((date, day) => <td key={day} className={[0, 6].includes(date.getDay()) ? 'weekend' : ''}><button className="shift-button" disabled={locked} aria-label={`${person.id}, ngày ${day + 1}/${month + 1}, ca ${roster[person.id][day] || 'trống'}`} onClick={() => onEdit(person.id, day, roster[person.id][day])}><ShiftBadge code={roster[person.id][day]} /></button></td>)}<td className="hours-total">{roster[person.id].reduce((total, code) => total + shiftHours(code), 0)}</td></tr>)}</tbody>
    <tfoot><tr><th scope="row" className="person-col">Nhân sự ca D / N</th>{days.map((_, day) => <td key={day}>{staff.filter(p => roster[p.id][day] === 'D').length}/{staff.filter(p => roster[p.id][day] === 'N').length}</td>)}<td>—</td></tr></tfoot></table>
  </div>;
}

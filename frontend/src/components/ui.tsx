import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { shifts } from '../data/demo';
import type { ShiftCode } from '../types';

export function Button({ variant = 'secondary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  return <button className={`button button--${variant} ${className}`} {...props} />;
}
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}
export function ShiftBadge({ code }: { code: ShiftCode }) {
  return <span className={`shift shift--${code || 'off'}`} title={shifts.find(s => s.code === code)?.label}>{code || '–'}</span>;
}
export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>;
}

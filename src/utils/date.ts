const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export const currentMonth = () => monthKey(new Date());

function parts(m: string) {
  const [y, mo] = m.split('-').map(Number);
  return { y, mo };
}

export function addMonths(m: string, n: number) {
  const { y, mo } = parts(m);
  return monthKey(new Date(y, mo - 1 + n, 1));
}

/** Quantos meses de `a` até `b` (b - a). */
export function diffMonths(a: string, b: string) {
  const pa = parts(a);
  const pb = parts(b);
  return (pb.y - pa.y) * 12 + (pb.mo - pa.mo);
}

export function monthLabel(m: string) {
  const { y, mo } = parts(m);
  return `${MONTHS[mo - 1]} ${y}`;
}

export function monthShort(m: string) {
  const { mo } = parts(m);
  return MONTHS_SHORT[mo - 1];
}

/** Data de vencimento no mês, ajustando dia 31 em meses mais curtos. */
export function dueDate(m: string, dueDay: number) {
  const { y, mo } = parts(m);
  const last = new Date(y, mo, 0).getDate();
  return new Date(y, mo - 1, Math.min(dueDay, last));
}

export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function daysUntil(date: Date) {
  const ms = date.getTime() - startOfToday().getTime();
  return Math.round(ms / 86400000);
}

export function formatDayMonth(d: Date) {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

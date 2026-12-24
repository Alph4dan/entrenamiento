export const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
export const MONTH_SHORT_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function toDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getEntryDateKey(entry) {
  if (!entry) return '';
  if (entry.dateKey) return entry.dateKey;
  if (typeof entry.date === 'string') return entry.date.slice(0, 10);
  return '';
}

export function getWeekdayMonSun(d) {
  const js = d.getDay();
  return js === 0 ? 7 : js;
}

export function getMonthWeeks(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - (getWeekdayMonSun(firstOfMonth) - 1));

  const end = new Date(lastOfMonth);
  end.setDate(lastOfMonth.getDate() + (7 - getWeekdayMonSun(lastOfMonth)));

  const weeks = [];
  const cursor = new Date(start);
  let idx = 1;
  while (cursor <= end) {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const dt = new Date(cursor);
      days.push({
        date: dt,
        key: toDateKey(dt),
        dayOfWeek: i + 1,
        dayNum: dt.getDate(),
        inMonth: dt.getMonth() === month
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    const first = days[0];
    const last = days[6];
    const rangeLabel =
      first.date.getMonth() === last.date.getMonth()
        ? `${first.dayNum}–${last.dayNum}`
        : `${first.dayNum}/${first.date.getMonth() + 1}–${last.dayNum}/${last.date.getMonth() + 1}`;
    weeks.push({
      index: idx,
      block: idx % 2 === 1 ? 'A' : 'B',
      rangeLabel,
      days
    });
    idx += 1;
  }
  return weeks;
}

export function formatHumanDate(key) {
  const d = parseDateKey(key);
  return `${d.getDate()} ${MONTH_SHORT_ES[d.getMonth()]} ${d.getFullYear()}`;
}

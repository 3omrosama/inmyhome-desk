import { StockStatus } from '../types/itsm';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayIso(): string {
  return formatIsoDate(new Date());
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatIsoDate(d);
}

export function addYearsIso(years: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + years);
  return formatIsoDate(d);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}

export function computeStockStatus(quantity: number, minThreshold: number): StockStatus {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= minThreshold) return 'low_stock';
  return 'in_stock';
}

export function extractNumericSuffix(id: string): number {
  const match = id.match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

export function nextSequentialId(
  prefix: string,
  existingIds: string[],
  floor = 100,
  padWidth = 0
): string {
  const maxExisting = existingIds.reduce(
    (max, id) => Math.max(max, extractNumericSuffix(id)),
    floor
  );
  const next = maxExisting + 1;
  const formatted = padWidth > 0 ? String(next).padStart(padWidth, '0') : String(next);
  return `${prefix}-${formatted}`;
}

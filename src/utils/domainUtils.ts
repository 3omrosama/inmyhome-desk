import {
  BilingualText,
  Language,
  StockStatus,
  TicketStatus,
  WorkspaceDataset,
} from '../types/itsm';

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

/**
 * Single canonical definition of an active/open ticket across Sidebar, Dashboard,
 * Locations, and Departments.
 */
export function isActiveTicketStatus(status: TicketStatus): boolean {
  return status === 'open' || status === 'in_progress' || status === 'pending';
}

export function matchesBilingual(a: BilingualText, b: BilingualText): boolean {
  const aEn = a.en.trim().toLowerCase();
  const aAr = a.ar.trim().toLowerCase();
  const bEn = b.en.trim().toLowerCase();
  const bAr = b.ar.trim().toLowerCase();
  return (aEn !== '' && aEn === bEn) || (aAr !== '' && aAr === bAr);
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

export function formatDecimal(value: number, lang: Language, decimals = 1): string {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatMinutesDuration(minutes: number, lang: Language): string {
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(Math.abs(minutes));
  return lang === 'ar' ? `${formatted} د` : `${formatted}m`;
}

export function formatHoursDuration(hours: number, lang: Language, decimals = 1): string {
  const formatted = formatDecimal(hours, lang, decimals);
  return lang === 'ar' ? `${formatted} س` : `${formatted}h`;
}

export function formatSlaTarget(target: string, lang: Language): string {
  const match = target.trim().match(/^(\d+(?:\.\d+)?)([hm])$/i);
  if (!match) return target;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    maximumFractionDigits: 1,
  }).format(value);
  if (unit === 'h') return lang === 'ar' ? `${formatted} س` : `${formatted}h`;
  return lang === 'ar' ? `${formatted} د` : `${formatted}m`;
}

export function countRecordsForLocation(
  dataset: Pick<
    WorkspaceDataset,
    'tickets' | 'assets' | 'inventory' | 'tasks' | 'requests' | 'maintenance' | 'employees'
  >,
  locationId: string
): number {
  return (
    dataset.tickets.filter((r) => r.locationId === locationId).length +
    dataset.assets.filter((r) => r.locationId === locationId).length +
    dataset.inventory.filter((r) => r.locationId === locationId).length +
    dataset.tasks.filter((r) => r.locationId === locationId).length +
    dataset.requests.filter((r) => r.locationId === locationId).length +
    dataset.maintenance.filter((r) => r.locationId === locationId).length +
    dataset.employees.filter((r) => r.locationId === locationId).length
  );
}


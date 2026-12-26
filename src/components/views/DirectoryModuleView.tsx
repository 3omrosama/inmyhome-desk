import React from 'react';
import { Plus } from 'lucide-react';
import {
  DEPARTMENTS_DATA,
  EMPLOYEES_DATA,
  LOCATIONS_DATA,
  VENDORS_DATA,
} from '../../data/sampleData';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp, formatNumber } from '../../i18n/translations';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { StatusText } from '../ui/StatusText';

interface DirectoryModuleViewProps {
  section: 'maintenance' | 'employees' | 'departments' | 'locations' | 'vendors';
}

export const DirectoryModuleView: React.FC<DirectoryModuleViewProps> = ({ section }) => {
  const { language, t, maintenance, setQuickActionModal } = useApp();

  const subtitles: Record<DirectoryModuleViewProps['section'], string> = {
    maintenance: t.modules.maintenanceSubtitle,
    employees: t.modules.employeesSubtitle,
    departments: t.modules.departmentsSubtitle,
    locations: t.modules.locationsSubtitle,
    vendors: t.modules.vendorsSubtitle,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{t.nav[section]}</h1>
          <p className="mt-0.5 text-xs text-ink-muted">{subtitles[section]}</p>
        </div>
        {section === 'maintenance' && (
          <button
            type="button"
            onClick={() => setQuickActionModal('maintenance')}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.dashboard.scheduleMaint}</span>
          </button>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          {section === 'maintenance' && (
            <table className="w-full min-w-[720px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                  <th className="px-5 py-3 text-start font-medium">{t.table.ticketId}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.subject}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.assetTag}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.vendor}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.date}</th>
                  <th className="px-5 py-3 text-start font-medium">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {maintenance.map((m) => (
                  <tr key={m.id} className="transition-colors hover:bg-surface-hover">
                    <td className="px-5 py-3.5 font-mono text-ink-muted tabular-nums">{m.id}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{m.title[language]}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {m.type[language]} · {m.location[language]}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-ink-secondary tabular-nums">
                      {m.assetTag}
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">{m.vendor[language]}</td>
                    <td className="px-4 py-3.5 font-mono text-ink-muted tabular-nums">
                      {m.scheduledDate}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusText status={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {section === 'employees' && (
            <table className="w-full min-w-[720px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                  <th className="px-5 py-3 text-start font-medium">{t.table.code}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.employee}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.department}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.location}</th>
                  <th className="px-5 py-3 text-end font-medium">{t.table.assignedAssets}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {EMPLOYEES_DATA.map((emp) => (
                  <tr key={emp.id} className="transition-colors hover:bg-surface-hover">
                    <td className="px-5 py-3.5 font-mono text-ink-muted tabular-nums">{emp.code}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={emp.avatarUrl}
                          alt={emp.name[language]}
                          initials={emp.initials}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-ink">{emp.name[language]}</p>
                          <p className="text-[11px] text-ink-muted">{emp.role[language]}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">{emp.department[language]}</td>
                    <td className="px-4 py-3.5 text-ink-secondary">{emp.location[language]}</td>
                    <td className="px-5 py-3.5 text-end font-mono font-semibold text-ink tabular-nums">
                      {formatNumber(emp.assignedAssets, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {section === 'departments' && (
            <table className="w-full min-w-[700px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                  <th className="px-5 py-3 text-start font-medium">{t.common.department}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.head}</th>
                  <th className="px-4 py-3 text-end font-medium">{t.table.staff}</th>
                  <th className="px-4 py-3 text-end font-medium">{t.table.activeTickets}</th>
                  <th className="px-4 py-3 text-end font-medium">{t.table.assignedAssets}</th>
                  <th className="px-5 py-3 text-end font-medium">{t.table.budget}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {DEPARTMENTS_DATA.map((dep) => (
                  <tr key={dep.id} className="transition-colors hover:bg-surface-hover">
                    <td className="px-5 py-3.5 font-medium text-ink">{dep.name[language]}</td>
                    <td className="px-4 py-3.5 text-ink-secondary">{dep.head[language]}</td>
                    <td className="px-4 py-3.5 text-end font-mono text-ink-secondary tabular-nums">
                      {formatNumber(dep.employeesCount, language)}
                    </td>
                    <td className="px-4 py-3.5 text-end font-mono text-ink tabular-nums">
                      {formatNumber(dep.activeTickets, language)}
                    </td>
                    <td className="px-4 py-3.5 text-end font-mono text-ink tabular-nums">
                      {formatNumber(dep.allocatedAssets, language)}
                    </td>
                    <td className="px-5 py-3.5 text-end font-mono font-medium text-ink tabular-nums whitespace-nowrap">
                      {formatCurrencyEgp(dep.annualBudgetEgp, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {section === 'locations' && (
            <table className="w-full min-w-[720px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                  <th className="px-5 py-3 text-start font-medium">{t.common.location}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.governorate}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.manager}</th>
                  <th className="px-4 py-3 text-end font-medium">{t.table.staff}</th>
                  <th className="px-4 py-3 text-end font-medium">{t.table.assignedAssets}</th>
                  <th className="px-5 py-3 text-end font-medium">{t.table.activeTickets}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {LOCATIONS_DATA.map((loc) => (
                  <tr key={loc.id} className="transition-colors hover:bg-surface-hover">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-ink">{loc.name[language]}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{loc.address[language]}</p>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">{loc.governorate[language]}</td>
                    <td className="px-4 py-3.5 text-ink-secondary">{loc.manager[language]}</td>
                    <td className="px-4 py-3.5 text-end font-mono text-ink-secondary tabular-nums">
                      {formatNumber(loc.staffCount, language)}
                    </td>
                    <td className="px-4 py-3.5 text-end font-mono text-ink tabular-nums">
                      {formatNumber(loc.assetsCount, language)}
                    </td>
                    <td className="px-5 py-3.5 text-end font-mono font-semibold text-ink tabular-nums">
                      {formatNumber(loc.openTickets, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {section === 'vendors' && (
            <table className="w-full min-w-[720px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                  <th className="px-5 py-3 text-start font-medium">{t.table.vendor}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.contact}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.phone}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.slaTier}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.expiry}</th>
                  <th className="px-5 py-3 text-end font-medium">{t.table.contracts}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {VENDORS_DATA.map((vnd) => (
                  <tr key={vnd.id} className="transition-colors hover:bg-surface-hover">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-ink">{vnd.name[language]}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{vnd.category[language]}</p>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">{vnd.contactName[language]}</td>
                    <td className="px-4 py-3.5 font-mono text-ink-secondary tabular-nums whitespace-nowrap" dir="ltr">
                      {vnd.phone}
                    </td>
                    <td className="px-4 py-3.5 text-ink">{vnd.slaTier[language]}</td>
                    <td className="px-4 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                      {vnd.contractExpiry}
                    </td>
                    <td className="px-5 py-3.5 text-end font-mono font-semibold text-ink tabular-nums">
                      {formatNumber(vnd.activeContracts, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
};

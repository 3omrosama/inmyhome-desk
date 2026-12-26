import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp, formatNumber } from '../../i18n/translations';
import { MaintenanceStatus } from '../../types/itsm';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { StatusText } from '../ui/StatusText';
import { EmptyState } from '../ui/EmptyState';
import {
  DirectoryEditTarget,
  DirectoryEntityModal,
} from '../modals/DirectoryEntityModal';
import { isActiveTicketStatus, matchesBilingual } from '../../utils/domainUtils';

interface DirectoryModuleViewProps {
  section: 'maintenance' | 'employees' | 'departments' | 'locations' | 'vendors';
}

export const DirectoryModuleView: React.FC<DirectoryModuleViewProps> = ({ section }) => {
  const {
    language,
    t,
    globalSearch,
    setGlobalSearch,
    maintenance,
    employees,
    departments,
    locations,
    vendors,
    tickets,
    assets,
    setQuickActionModal,
    updateMaintenanceStatus,
    deleteEmployee,
    deleteDepartment,
    deleteLocation,
    deleteVendor,
  } = useApp();

  const [editTarget, setEditTarget] = useState<DirectoryEditTarget | null>(null);
  const query = globalSearch.trim().toLowerCase();

  const subtitles: Record<DirectoryModuleViewProps['section'], string> = {
    maintenance: t.modules.maintenanceSubtitle,
    employees: t.modules.employeesSubtitle,
    departments: t.modules.departmentsSubtitle,
    locations: t.modules.locationsSubtitle,
    vendors: t.modules.vendorsSubtitle,
  };

  const filteredMaintenance = useMemo(
    () =>
      maintenance.filter((m) => {
        if (!query) return true;
        return `${m.id} ${m.title.en} ${m.title.ar} ${m.assetTag} ${m.vendor.en} ${m.vendor.ar} ${m.location.en} ${m.location.ar}`
          .toLowerCase()
          .includes(query);
      }),
    [maintenance, query]
  );

  const filteredEmployees = useMemo(
    () =>
      employees.filter((emp) => {
        if (!query) return true;
        return `${emp.code} ${emp.name.en} ${emp.name.ar} ${emp.role.en} ${emp.role.ar} ${emp.department.en} ${emp.department.ar} ${emp.location.en} ${emp.location.ar} ${emp.email}`
          .toLowerCase()
          .includes(query);
      }),
    [employees, query]
  );

  const filteredDepartments = useMemo(
    () =>
      departments.filter((dep) => {
        if (!query) return true;
        return `${dep.name.en} ${dep.name.ar} ${dep.head.en} ${dep.head.ar}`
          .toLowerCase()
          .includes(query);
      }),
    [departments, query]
  );

  const filteredLocations = useMemo(
    () =>
      locations.filter((loc) => {
        if (!query) return true;
        return `${loc.name.en} ${loc.name.ar} ${loc.governorate.en} ${loc.governorate.ar} ${loc.address.en} ${loc.address.ar} ${loc.manager.en} ${loc.manager.ar}`
          .toLowerCase()
          .includes(query);
      }),
    [locations, query]
  );

  const filteredVendors = useMemo(
    () =>
      vendors.filter((vnd) => {
        if (!query) return true;
        return `${vnd.name.en} ${vnd.name.ar} ${vnd.category.en} ${vnd.category.ar} ${vnd.contactName.en} ${vnd.contactName.ar} ${vnd.phone} ${vnd.slaTier.en} ${vnd.slaTier.ar}`
          .toLowerCase()
          .includes(query);
      }),
    [vendors, query]
  );

  const addButtonLabel =
    section === 'maintenance'
      ? t.dashboard.scheduleMaint
      : section === 'employees'
        ? t.directoryModal.addEmployee
        : section === 'departments'
          ? t.directoryModal.addDepartment
          : section === 'locations'
            ? t.directoryModal.addLocation
            : t.directoryModal.addVendor;

  const handlePrimaryAdd = () => {
    if (section === 'maintenance') {
      setQuickActionModal('maintenance');
    } else {
      setEditTarget({ type: section });
    }
  };

  const currentCount =
    section === 'maintenance'
      ? filteredMaintenance.length
      : section === 'employees'
        ? filteredEmployees.length
        : section === 'departments'
          ? filteredDepartments.length
          : section === 'locations'
            ? filteredLocations.length
            : filteredVendors.length;

  const maintStatuses: MaintenanceStatus[] = ['scheduled', 'in_progress', 'completed'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{t.nav[section]}</h1>
          <p className="mt-0.5 text-xs text-ink-muted">{subtitles[section]}</p>
        </div>
        <button
          type="button"
          onClick={handlePrimaryAdd}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{addButtonLabel}</span>
        </button>
      </div>

      <Card className="overflow-hidden">
        {currentCount === 0 ? (
          <EmptyState
            title={t.common.noResultsTitle}
            subtitle={t.common.noResultsSubtitle}
            actionLabel={query ? t.common.resetFilters : addButtonLabel}
            onAction={query ? () => setGlobalSearch('') : handlePrimaryAdd}
          />
        ) : (
          <div className="overflow-x-auto">
            {section === 'maintenance' && (
              <table className="w-full min-w-[760px] border-collapse text-start text-xs">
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
                  {filteredMaintenance.map((m) => (
                    <tr key={m.id} className="transition-colors hover:bg-surface-hover">
                      <td className="px-5 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                        {m.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">{m.title[language]}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {m.type[language]} · {m.location[language]}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-ink-secondary tabular-nums whitespace-nowrap">
                        {m.assetTag}
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">{m.vendor[language]}</td>
                      <td className="px-4 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                        {m.scheduledDate}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <StatusText status={m.status} />
                          <select
                            aria-label={`${t.common.status} ${m.id}`}
                            value={m.status}
                            onChange={(e) =>
                              updateMaintenanceStatus(m.id, e.target.value as MaintenanceStatus)
                            }
                            className="h-7 rounded-md border border-line bg-surface-elevated px-2 text-[11px] text-ink focus:border-accent focus:outline-none"
                          >
                            {maintStatuses.map((st) => (
                              <option key={st} value={st}>
                                {t.statuses[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {section === 'employees' && (
              <table className="w-full min-w-[760px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                    <th className="px-5 py-3 text-start font-medium">{t.table.code}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.employee}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.common.department}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.common.location}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.assignedAssets}</th>
                    <th className="px-5 py-3 text-end font-medium">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredEmployees.map((emp) => {
                    const liveAssigned = assets.filter((a) =>
                      matchesBilingual(a.assignedTo, emp.name)
                    ).length;
                    return (
                      <tr key={emp.id} className="transition-colors hover:bg-surface-hover">
                        <td className="px-5 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                          {emp.code}
                        </td>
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
                        <td className="px-4 py-3.5 text-ink-secondary">
                          {emp.department[language]}
                        </td>
                        <td className="px-4 py-3.5 text-ink-secondary">
                          {emp.location[language]}
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono font-semibold text-ink tabular-nums">
                          {formatNumber(liveAssigned, language)}
                        </td>
                        <td className="px-5 py-3.5 text-end">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditTarget({ type: 'employees', record: emp })}
                              aria-label={`${t.common.edit} ${emp.name[language]}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteEmployee(emp.id)}
                              aria-label={`${t.common.delete} ${emp.name[language]}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-[#EF4444]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {section === 'departments' && (
              <table className="w-full min-w-[740px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                    <th className="px-5 py-3 text-start font-medium">{t.common.department}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.head}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.staff}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.activeTickets}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.assignedAssets}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.budget}</th>
                    <th className="px-5 py-3 text-end font-medium">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredDepartments.map((dep) => {
                    const liveActiveTickets = tickets.filter(
                      (tk) =>
                        isActiveTicketStatus(tk.status) &&
                        matchesBilingual(tk.department, dep.name)
                    ).length;
                    const liveAllocatedAssets = assets.filter((a) =>
                      matchesBilingual(a.department, dep.name)
                    ).length;

                    return (
                      <tr key={dep.id} className="transition-colors hover:bg-surface-hover">
                        <td className="px-5 py-3.5 font-medium text-ink">{dep.name[language]}</td>
                        <td className="px-4 py-3.5 text-ink-secondary">{dep.head[language]}</td>
                        <td className="px-4 py-3.5 text-end font-mono text-ink-secondary tabular-nums">
                          {formatNumber(dep.employeesCount, language)}
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono text-ink tabular-nums">
                          {formatNumber(liveActiveTickets, language)}
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono text-ink tabular-nums">
                          {formatNumber(liveAllocatedAssets, language)}
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono font-medium text-ink tabular-nums whitespace-nowrap">
                          {formatCurrencyEgp(dep.annualBudgetEgp, language)}
                        </td>
                        <td className="px-5 py-3.5 text-end">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditTarget({ type: 'departments', record: dep })}
                              aria-label={`${t.common.edit} ${dep.name[language]}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteDepartment(dep.id)}
                              aria-label={`${t.common.delete} ${dep.name[language]}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-[#EF4444]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {section === 'locations' && (
              <table className="w-full min-w-[760px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                    <th className="px-5 py-3 text-start font-medium">{t.common.location}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.governorate}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.manager}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.staff}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.assignedAssets}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.activeTickets}</th>
                    <th className="px-5 py-3 text-end font-medium">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredLocations.map((loc) => {
                    const liveAssets = assets.filter((a) => a.locationId === loc.id).length;
                    const liveOpenTickets = tickets.filter(
                      (tk) => tk.locationId === loc.id && isActiveTicketStatus(tk.status)
                    ).length;

                    return (
                      <tr key={loc.id} className="transition-colors hover:bg-surface-hover">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-ink">{loc.name[language]}</p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {loc.address[language]}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-ink-secondary">
                          {loc.governorate[language]}
                        </td>
                        <td className="px-4 py-3.5 text-ink-secondary">
                          {loc.manager[language]}
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono text-ink-secondary tabular-nums">
                          {formatNumber(loc.staffCount, language)}
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono text-ink tabular-nums">
                          {formatNumber(liveAssets, language)}
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono font-semibold text-ink tabular-nums">
                          {formatNumber(liveOpenTickets, language)}
                        </td>
                        <td className="px-5 py-3.5 text-end">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditTarget({ type: 'locations', record: loc })}
                              aria-label={`${t.common.edit} ${loc.name[language]}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={locations.length <= 1}
                              onClick={() => deleteLocation(loc.id)}
                              aria-label={`${t.common.delete} ${loc.name[language]}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-[#EF4444] disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {section === 'vendors' && (
              <table className="w-full min-w-[760px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                    <th className="px-5 py-3 text-start font-medium">{t.table.vendor}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.contact}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.phone}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.slaTier}</th>
                    <th className="px-4 py-3 text-start font-medium">{t.table.expiry}</th>
                    <th className="px-4 py-3 text-end font-medium">{t.table.contracts}</th>
                    <th className="px-5 py-3 text-end font-medium">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredVendors.map((vnd) => (
                    <tr key={vnd.id} className="transition-colors hover:bg-surface-hover">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-ink">{vnd.name[language]}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {vnd.category[language]}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">
                        {vnd.contactName[language]}
                      </td>
                      <td
                        className="px-4 py-3.5 font-mono text-ink-secondary tabular-nums whitespace-nowrap"
                        dir="ltr"
                      >
                        {vnd.phone}
                      </td>
                      <td className="px-4 py-3.5 text-ink">{vnd.slaTier[language]}</td>
                      <td className="px-4 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                        {vnd.contractExpiry}
                      </td>
                      <td className="px-4 py-3.5 text-end font-mono font-semibold text-ink tabular-nums">
                        {formatNumber(vnd.activeContracts, language)}
                      </td>
                      <td className="px-5 py-3.5 text-end">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditTarget({ type: 'vendors', record: vnd })}
                            aria-label={`${t.common.edit} ${vnd.name[language]}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteVendor(vnd.id)}
                            aria-label={`${t.common.delete} ${vnd.name[language]}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-[#EF4444]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </Card>

      <DirectoryEntityModal target={editTarget} onClose={() => setEditTarget(null)} />
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  DepartmentRecord,
  DirectoryEntityType,
  EmployeeRecord,
  LocationRecord,
  VendorRecord,
} from '../../types/itsm';
import { addYearsIso, isValidIsoDate } from '../../utils/domainUtils';

export type DirectoryEditTarget =
  | { type: 'employees'; record?: EmployeeRecord }
  | { type: 'departments'; record?: DepartmentRecord }
  | { type: 'locations'; record?: LocationRecord }
  | { type: 'vendors'; record?: VendorRecord };

interface DirectoryEntityModalProps {
  target: DirectoryEditTarget | null;
  onClose: () => void;
}

export const DirectoryEntityModal: React.FC<DirectoryEntityModalProps> = ({
  target,
  onClose,
}) => {
  const {
    language,
    t,
    locations,
    departments,
    upsertEmployee,
    upsertDepartment,
    upsertLocation,
    upsertVendor,
  } = useApp();

  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');
  const [f5, setF5] = useState('');
  const [f6, setF6] = useState('');
  const [f7, setF7] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!target) return;
    setErrors({});

    if (target.type === 'employees') {
      const r = target.record;
      setF1(r ? r.name[language] : '');
      setF2(r ? r.role[language] : '');
      setF3(r ? r.department[language] : departments[0]?.name[language] ?? '');
      setF4(r ? r.locationId : locations[0]?.id ?? '');
      setF5(r ? r.email : '');
    } else if (target.type === 'departments') {
      const r = target.record;
      setF1(r ? r.name[language] : '');
      setF2(r ? r.head[language] : '');
      setF3(r ? String(r.employeesCount) : '12');
      setF4(r ? String(r.annualBudgetEgp) : '2500000');
    } else if (target.type === 'locations') {
      const r = target.record;
      setF1(r ? r.name[language] : '');
      setF2(r ? r.governorate[language] : '');
      setF3(r ? r.address[language] : '');
      setF4(r ? r.manager[language] : '');
      setF5(r ? String(r.staffCount) : '40');
    } else if (target.type === 'vendors') {
      const r = target.record;
      setF1(r ? r.name[language] : '');
      setF2(r ? r.category[language] : '');
      setF3(r ? r.contactName[language] : '');
      setF4(r ? r.phone : '+20 2 ');
      setF5(r ? r.slaTier[language] : '24/7 Gold (4h)');
      setF6(r ? r.contractExpiry : addYearsIso(1));
      setF7(r ? String(r.activeContracts) : '1');
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, language, locations, departments, onClose]);

  if (!target) return null;

  const titleByType: Record<DirectoryEntityType, string> = {
    employees: target.record ? t.directoryModal.editEmployee : t.directoryModal.addEmployee,
    departments: target.record
      ? t.directoryModal.editDepartment
      : t.directoryModal.addDepartment,
    locations: target.record ? t.directoryModal.editLocation : t.directoryModal.addLocation,
    vendors: target.record ? t.directoryModal.editVendor : t.directoryModal.addVendor,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErr: Record<string, string> = {};

    if (!f1.trim()) nextErr.f1 = t.validation.requiredField;
    if (!f2.trim()) nextErr.f2 = t.validation.requiredField;

    if (target.type === 'employees') {
      if (!f3.trim()) nextErr.f3 = t.validation.requiredField;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f5.trim())) {
        nextErr.f5 = t.validation.invalidEmail;
      }
    } else if (target.type === 'departments') {
      const staff = Number(f3);
      const budget = Number(f4);
      if (!Number.isInteger(staff) || staff < 0) nextErr.f3 = t.validation.invalidCount;
      if (Number.isNaN(budget) || budget < 0) nextErr.f4 = t.validation.invalidCost;
    } else if (target.type === 'locations') {
      if (!f3.trim()) nextErr.f3 = t.validation.requiredField;
      if (!f4.trim()) nextErr.f4 = t.validation.requiredField;
      const staff = Number(f5);
      if (!Number.isInteger(staff) || staff < 0) nextErr.f5 = t.validation.invalidCount;
    } else if (target.type === 'vendors') {
      if (!f3.trim()) nextErr.f3 = t.validation.requiredField;
      if (!f4.trim()) nextErr.f4 = t.validation.requiredField;
      if (!isValidIsoDate(f6)) nextErr.f6 = t.validation.invalidDate;
      const contracts = Number(f7);
      if (!Number.isInteger(contracts) || contracts < 0) nextErr.f7 = t.validation.invalidCount;
    }

    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }

    if (target.type === 'employees') {
      upsertEmployee({
        id: target.record?.id,
        name: f1.trim(),
        role: f2.trim(),
        department: f3.trim(),
        locationId: f4 || locations[0]?.id || '',
        email: f5.trim(),
      });
    } else if (target.type === 'departments') {
      upsertDepartment({
        id: target.record?.id,
        name: f1.trim(),
        head: f2.trim(),
        employeesCount: Number(f3),
        annualBudgetEgp: Math.round(Number(f4)),
      });
    } else if (target.type === 'locations') {
      upsertLocation({
        id: target.record?.id,
        name: f1.trim(),
        governorate: f2.trim(),
        address: f3.trim(),
        manager: f4.trim(),
        staffCount: Number(f5),
      });
    } else if (target.type === 'vendors') {
      upsertVendor({
        id: target.record?.id,
        name: f1.trim(),
        category: f2.trim(),
        contactName: f3.trim(),
        phone: f4.trim(),
        slaTier: f5.trim() || 'Standard',
        contractExpiry: f6,
        activeContracts: Number(f7),
      });
    }

    onClose();
  };

  const inputClass = (err?: string) =>
    `h-9 w-full rounded-lg border bg-surface-elevated px-3 text-xs text-ink placeholder:text-ink-muted focus:outline-none ${
      err ? 'border-[#EF4444] focus:border-[#EF4444]' : 'border-line focus:border-accent'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <form
        noValidate
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg rounded-xl border border-line-strong bg-shell shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">{titleByType[target.type]}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5 text-xs">
          {target.type === 'employees' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.fullName} *
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={f1}
                    onChange={(e) => setF1(e.target.value)}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f1}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.table.role} *
                  </label>
                  <input
                    type="text"
                    value={f2}
                    onChange={(e) => setF2(e.target.value)}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f2}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.common.department} *
                  </label>
                  <input
                    type="text"
                    value={f3}
                    onChange={(e) => setF3(e.target.value)}
                    className={inputClass(errors.f3)}
                  />
                  {errors.f3 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f3}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.common.location}
                  </label>
                  <select
                    value={f4}
                    onChange={(e) => setF4(e.target.value)}
                    className={inputClass()}
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name[language]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block font-medium text-ink-secondary">
                  {t.directoryModal.email} *
                </label>
                <input
                  type="email"
                  value={f5}
                  dir="ltr"
                  onChange={(e) => setF5(e.target.value)}
                  placeholder="name@company.example"
                  className={inputClass(errors.f5)}
                />
                {errors.f5 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f5}</p>}
              </div>
            </>
          )}

          {target.type === 'departments' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.departmentName} *
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={f1}
                    onChange={(e) => setF1(e.target.value)}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f1}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.headName} *
                  </label>
                  <input
                    type="text"
                    value={f2}
                    onChange={(e) => setF2(e.target.value)}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f2}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.staffCount} *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={f3}
                    onChange={(e) => setF3(e.target.value)}
                    className={`${inputClass(errors.f3)} font-mono`}
                  />
                  {errors.f3 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f3}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.annualBudget} *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    value={f4}
                    onChange={(e) => setF4(e.target.value)}
                    className={`${inputClass(errors.f4)} font-mono`}
                  />
                  {errors.f4 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f4}</p>}
                </div>
              </div>
            </>
          )}

          {target.type === 'locations' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.locationName} *
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={f1}
                    onChange={(e) => setF1(e.target.value)}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f1}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.governorate} *
                  </label>
                  <input
                    type="text"
                    value={f2}
                    onChange={(e) => setF2(e.target.value)}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f2}</p>}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block font-medium text-ink-secondary">
                  {t.directoryModal.address} *
                </label>
                <input
                  type="text"
                  value={f3}
                  onChange={(e) => setF3(e.target.value)}
                  className={inputClass(errors.f3)}
                />
                {errors.f3 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f3}</p>}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.manager} *
                  </label>
                  <input
                    type="text"
                    value={f4}
                    onChange={(e) => setF4(e.target.value)}
                    className={inputClass(errors.f4)}
                  />
                  {errors.f4 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f4}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.staffCount} *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={f5}
                    onChange={(e) => setF5(e.target.value)}
                    className={`${inputClass(errors.f5)} font-mono`}
                  />
                  {errors.f5 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f5}</p>}
                </div>
              </div>
            </>
          )}

          {target.type === 'vendors' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.vendorName} *
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={f1}
                    onChange={(e) => setF1(e.target.value)}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f1}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.common.category} *
                  </label>
                  <input
                    type="text"
                    value={f2}
                    onChange={(e) => setF2(e.target.value)}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f2}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.contactName} *
                  </label>
                  <input
                    type="text"
                    value={f3}
                    onChange={(e) => setF3(e.target.value)}
                    className={inputClass(errors.f3)}
                  />
                  {errors.f3 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f3}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.phone} *
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={f4}
                    onChange={(e) => setF4(e.target.value)}
                    className={`${inputClass(errors.f4)} font-mono`}
                  />
                  {errors.f4 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f4}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.slaTier}
                  </label>
                  <input
                    type="text"
                    value={f5}
                    onChange={(e) => setF5(e.target.value)}
                    className={inputClass()}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.contractExpiry} *
                  </label>
                  <input
                    type="date"
                    value={f6}
                    onChange={(e) => setF6(e.target.value)}
                    className={`${inputClass(errors.f6)} font-mono`}
                  />
                  {errors.f6 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f6}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.activeContracts} *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={f7}
                    onChange={(e) => setF7(e.target.value)}
                    className={`${inputClass(errors.f7)} font-mono`}
                  />
                  {errors.f7 && <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">{errors.f7}</p>}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-line px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-line bg-surface-elevated px-4 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            {t.common.save}
          </button>
        </div>
      </form>
    </div>
  );
};

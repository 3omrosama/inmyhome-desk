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
      if (f3.trim() === '' || !Number.isInteger(staff) || staff < 0)
        nextErr.f3 = t.validation.invalidCount;
      if (f4.trim() === '' || Number.isNaN(budget) || budget < 0)
        nextErr.f4 = t.validation.invalidCost;
    } else if (target.type === 'locations') {
      if (!f3.trim()) nextErr.f3 = t.validation.requiredField;
      if (!f4.trim()) nextErr.f4 = t.validation.requiredField;
      const staff = Number(f5);
      if (f5.trim() === '' || !Number.isInteger(staff) || staff < 0)
        nextErr.f5 = t.validation.invalidCount;
    } else if (target.type === 'vendors') {
      if (!f3.trim()) nextErr.f3 = t.validation.requiredField;
      if (!f4.trim()) nextErr.f4 = t.validation.requiredField;
      if (!isValidIsoDate(f6)) nextErr.f6 = t.validation.invalidDate;
      const contracts = Number(f7);
      if (f7.trim() === '' || !Number.isInteger(contracts) || contracts < 0)
        nextErr.f7 = t.validation.invalidCount;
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

  const clearError = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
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
      aria-labelledby="dir-modal-title"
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
          <h2 id="dir-modal-title" className="text-base font-semibold text-ink">
            {titleByType[target.type]}
          </h2>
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
                  <label htmlFor="dir-emp-name" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.fullName}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-emp-name"
                    type="text"
                    autoFocus
                    value={f1}
                    aria-invalid={Boolean(errors.f1)}
                    aria-describedby={errors.f1 ? 'dir-f1-err' : undefined}
                    onChange={(e) => {
                      setF1(e.target.value);
                      clearError('f1');
                    }}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && (
                    <p id="dir-f1-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f1}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-emp-role" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.table.role}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-emp-role"
                    type="text"
                    value={f2}
                    aria-invalid={Boolean(errors.f2)}
                    aria-describedby={errors.f2 ? 'dir-f2-err' : undefined}
                    onChange={(e) => {
                      setF2(e.target.value);
                      clearError('f2');
                    }}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && (
                    <p id="dir-f2-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f2}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dir-emp-dept" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.common.department}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-emp-dept"
                    type="text"
                    value={f3}
                    aria-invalid={Boolean(errors.f3)}
                    aria-describedby={errors.f3 ? 'dir-f3-err' : undefined}
                    onChange={(e) => {
                      setF3(e.target.value);
                      clearError('f3');
                    }}
                    className={inputClass(errors.f3)}
                  />
                  {errors.f3 && (
                    <p id="dir-f3-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f3}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-emp-loc" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.common.location}
                  </label>
                  <select
                    id="dir-emp-loc"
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
                <label htmlFor="dir-emp-email" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.directoryModal.email}{' '}
                  <span className="text-[#EF4444]" aria-hidden="true">*</span>
                </label>
                <input
                  id="dir-emp-email"
                  type="email"
                  value={f5}
                  dir="ltr"
                  aria-invalid={Boolean(errors.f5)}
                  aria-describedby={errors.f5 ? 'dir-f5-err' : undefined}
                  onChange={(e) => {
                    setF5(e.target.value);
                    clearError('f5');
                  }}
                  placeholder="name@company.example"
                  className={inputClass(errors.f5)}
                />
                {errors.f5 && (
                  <p id="dir-f5-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                    {errors.f5}
                  </p>
                )}
              </div>
            </>
          )}

          {target.type === 'departments' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dir-dep-name" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.departmentName}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-dep-name"
                    type="text"
                    autoFocus
                    value={f1}
                    aria-invalid={Boolean(errors.f1)}
                    aria-describedby={errors.f1 ? 'dir-f1-err' : undefined}
                    onChange={(e) => {
                      setF1(e.target.value);
                      clearError('f1');
                    }}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && (
                    <p id="dir-f1-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f1}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-dep-head" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.headName}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-dep-head"
                    type="text"
                    value={f2}
                    aria-invalid={Boolean(errors.f2)}
                    aria-describedby={errors.f2 ? 'dir-f2-err' : undefined}
                    onChange={(e) => {
                      setF2(e.target.value);
                      clearError('f2');
                    }}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && (
                    <p id="dir-f2-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f2}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dir-dep-staff" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.staffCount}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-dep-staff"
                    type="number"
                    min="0"
                    value={f3}
                    aria-invalid={Boolean(errors.f3)}
                    aria-describedby={errors.f3 ? 'dir-f3-err' : undefined}
                    onChange={(e) => {
                      setF3(e.target.value);
                      clearError('f3');
                    }}
                    className={`${inputClass(errors.f3)} font-mono`}
                  />
                  {errors.f3 && (
                    <p id="dir-f3-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f3}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-dep-budget" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.annualBudget}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-dep-budget"
                    type="number"
                    min="0"
                    step="10000"
                    value={f4}
                    aria-invalid={Boolean(errors.f4)}
                    aria-describedby={errors.f4 ? 'dir-f4-err' : undefined}
                    onChange={(e) => {
                      setF4(e.target.value);
                      clearError('f4');
                    }}
                    className={`${inputClass(errors.f4)} font-mono`}
                  />
                  {errors.f4 && (
                    <p id="dir-f4-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f4}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {target.type === 'locations' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dir-loc-name" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.locationName}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-loc-name"
                    type="text"
                    autoFocus
                    value={f1}
                    aria-invalid={Boolean(errors.f1)}
                    aria-describedby={errors.f1 ? 'dir-f1-err' : undefined}
                    onChange={(e) => {
                      setF1(e.target.value);
                      clearError('f1');
                    }}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && (
                    <p id="dir-f1-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f1}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-loc-gov" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.governorate}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-loc-gov"
                    type="text"
                    value={f2}
                    aria-invalid={Boolean(errors.f2)}
                    aria-describedby={errors.f2 ? 'dir-f2-err' : undefined}
                    onChange={(e) => {
                      setF2(e.target.value);
                      clearError('f2');
                    }}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && (
                    <p id="dir-f2-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f2}
                    </p>
                  )}
                </div>
              </div>
              <div>
                <label htmlFor="dir-loc-addr" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.directoryModal.address}{' '}
                  <span className="text-[#EF4444]" aria-hidden="true">*</span>
                </label>
                <input
                  id="dir-loc-addr"
                  type="text"
                  value={f3}
                  aria-invalid={Boolean(errors.f3)}
                  aria-describedby={errors.f3 ? 'dir-f3-err' : undefined}
                  onChange={(e) => {
                    setF3(e.target.value);
                    clearError('f3');
                  }}
                  className={inputClass(errors.f3)}
                />
                {errors.f3 && (
                  <p id="dir-f3-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                    {errors.f3}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dir-loc-mgr" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.manager}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-loc-mgr"
                    type="text"
                    value={f4}
                    aria-invalid={Boolean(errors.f4)}
                    aria-describedby={errors.f4 ? 'dir-f4-err' : undefined}
                    onChange={(e) => {
                      setF4(e.target.value);
                      clearError('f4');
                    }}
                    className={inputClass(errors.f4)}
                  />
                  {errors.f4 && (
                    <p id="dir-f4-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f4}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-loc-staff" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.staffCount}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-loc-staff"
                    type="number"
                    min="0"
                    value={f5}
                    aria-invalid={Boolean(errors.f5)}
                    aria-describedby={errors.f5 ? 'dir-f5-err' : undefined}
                    onChange={(e) => {
                      setF5(e.target.value);
                      clearError('f5');
                    }}
                    className={`${inputClass(errors.f5)} font-mono`}
                  />
                  {errors.f5 && (
                    <p id="dir-f5-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f5}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {target.type === 'vendors' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dir-vnd-name" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.vendorName}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-vnd-name"
                    type="text"
                    autoFocus
                    value={f1}
                    aria-invalid={Boolean(errors.f1)}
                    aria-describedby={errors.f1 ? 'dir-f1-err' : undefined}
                    onChange={(e) => {
                      setF1(e.target.value);
                      clearError('f1');
                    }}
                    className={inputClass(errors.f1)}
                  />
                  {errors.f1 && (
                    <p id="dir-f1-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f1}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-vnd-cat" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.common.category}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-vnd-cat"
                    type="text"
                    value={f2}
                    aria-invalid={Boolean(errors.f2)}
                    aria-describedby={errors.f2 ? 'dir-f2-err' : undefined}
                    onChange={(e) => {
                      setF2(e.target.value);
                      clearError('f2');
                    }}
                    className={inputClass(errors.f2)}
                  />
                  {errors.f2 && (
                    <p id="dir-f2-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f2}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dir-vnd-contact" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.contactName}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-vnd-contact"
                    type="text"
                    value={f3}
                    aria-invalid={Boolean(errors.f3)}
                    aria-describedby={errors.f3 ? 'dir-f3-err' : undefined}
                    onChange={(e) => {
                      setF3(e.target.value);
                      clearError('f3');
                    }}
                    className={inputClass(errors.f3)}
                  />
                  {errors.f3 && (
                    <p id="dir-f3-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f3}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-vnd-phone" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.phone}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-vnd-phone"
                    type="text"
                    dir="ltr"
                    value={f4}
                    aria-invalid={Boolean(errors.f4)}
                    aria-describedby={errors.f4 ? 'dir-f4-err' : undefined}
                    onChange={(e) => {
                      setF4(e.target.value);
                      clearError('f4');
                    }}
                    className={`${inputClass(errors.f4)} font-mono`}
                  />
                  {errors.f4 && (
                    <p id="dir-f4-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f4}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="dir-vnd-sla" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.slaTier}
                  </label>
                  <input
                    id="dir-vnd-sla"
                    type="text"
                    value={f5}
                    onChange={(e) => setF5(e.target.value)}
                    className={inputClass()}
                  />
                </div>
                <div>
                  <label htmlFor="dir-vnd-exp" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.contractExpiry}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-vnd-exp"
                    type="date"
                    value={f6}
                    aria-invalid={Boolean(errors.f6)}
                    aria-describedby={errors.f6 ? 'dir-f6-err' : undefined}
                    onChange={(e) => {
                      setF6(e.target.value);
                      clearError('f6');
                    }}
                    className={`${inputClass(errors.f6)} font-mono`}
                  />
                  {errors.f6 && (
                    <p id="dir-f6-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f6}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="dir-vnd-cnt" className="mb-1.5 block font-medium text-ink-secondary">
                    {t.directoryModal.activeContracts}{' '}
                    <span className="text-[#EF4444]" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="dir-vnd-cnt"
                    type="number"
                    min="0"
                    value={f7}
                    aria-invalid={Boolean(errors.f7)}
                    aria-describedby={errors.f7 ? 'dir-f7-err' : undefined}
                    onChange={(e) => {
                      setF7(e.target.value);
                      clearError('f7');
                    }}
                    className={`${inputClass(errors.f7)} font-mono`}
                  />
                  {errors.f7 && (
                    <p id="dir-f7-err" className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
                      {errors.f7}
                    </p>
                  )}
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

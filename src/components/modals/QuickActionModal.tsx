import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { LOCATIONS_DATA } from '../../data/sampleData';
import { useApp } from '../../context/AppContext';
import { AssetRecord, PriorityLevel } from '../../types/itsm';

export const QuickActionModal: React.FC = () => {
  const {
    language,
    t,
    quickActionModal,
    setQuickActionModal,
    addTicket,
    addAsset,
    addRequest,
    addMaintenance,
  } = useApp();

  const [title, setTitle] = useState('');
  const [secondary, setSecondary] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [locationId, setLocationId] = useState(LOCATIONS_DATA[0].id);
  const [assetCat, setAssetCat] = useState<AssetRecord['categoryKey']>('laptops');
  const [qty, setQty] = useState('1');
  const [cost, setCost] = useState('45000');
  const [date, setDate] = useState('2026-12-30');

  useEffect(() => {
    if (!quickActionModal) return;
    setTitle('');
    setSecondary('');
    setNotes('');
    setPriority('medium');
    setQty('1');
    setCost('45000');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickActionModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickActionModal, setQuickActionModal]);

  if (!quickActionModal) return null;

  const headingMap = {
    ticket: t.quickModal.ticketTitle,
    asset: t.quickModal.assetTitle,
    request: t.quickModal.requestTitle,
    maintenance: t.quickModal.maintenanceTitle,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (quickActionModal === 'ticket') {
      addTicket({
        title: title.trim(),
        description: notes.trim(),
        priority,
        locationId,
        categoryEn: 'General IT',
        categoryAr: 'دعم فني عام',
      });
    } else if (quickActionModal === 'asset') {
      addAsset({
        name: title.trim(),
        model: secondary.trim(),
        categoryKey: assetCat,
        locationId,
        valueEgp: Number(cost) || 45000,
      });
    } else if (quickActionModal === 'request') {
      addRequest({
        itemName: title.trim(),
        quantity: Math.max(1, Number(qty) || 1),
        estimatedCostEgp: Number(cost) || 0,
        priority,
        locationId,
      });
    } else if (quickActionModal === 'maintenance') {
      addMaintenance({
        title: title.trim(),
        assetTag: secondary.trim(),
        vendor: notes.trim(),
        scheduledDate: date,
        locationId,
      });
    }

    setQuickActionModal(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={() => setQuickActionModal(null)}
        aria-hidden="true"
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg rounded-xl border border-line-strong bg-shell shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">{headingMap[quickActionModal]}</h2>
          <button
            type="button"
            onClick={() => setQuickActionModal(null)}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5 text-xs">
          <div>
            <label htmlFor="qa-title" className="mb-1.5 block font-medium text-ink-secondary">
              {quickActionModal === 'asset'
                ? t.quickModal.assetNameLabel
                : quickActionModal === 'request'
                  ? t.quickModal.itemLabel
                  : t.quickModal.subjectLabel}
            </label>
            <input
              id="qa-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                quickActionModal === 'asset'
                  ? t.quickModal.assetNamePlaceholder
                  : quickActionModal === 'request'
                    ? t.quickModal.itemPlaceholder
                    : t.quickModal.subjectPlaceholder
              }
              className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qa-loc" className="mb-1.5 block font-medium text-ink-secondary">
                {t.common.location}
              </label>
              <select
                id="qa-loc"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {LOCATIONS_DATA.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name[language]}
                  </option>
                ))}
              </select>
            </div>

            {(quickActionModal === 'ticket' || quickActionModal === 'request') && (
              <div>
                <label htmlFor="qa-prio" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.common.priority}
                </label>
                <select
                  id="qa-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="critical">{t.priorities.critical}</option>
                  <option value="high">{t.priorities.high}</option>
                  <option value="medium">{t.priorities.medium}</option>
                  <option value="low">{t.priorities.low}</option>
                </select>
              </div>
            )}

            {quickActionModal === 'asset' && (
              <div>
                <label htmlFor="qa-cat" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.common.category}
                </label>
                <select
                  id="qa-cat"
                  value={assetCat}
                  onChange={(e) => setAssetCat(e.target.value as AssetRecord['categoryKey'])}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="laptops">{t.categories.laptops}</option>
                  <option value="monitors">{t.categories.monitors}</option>
                  <option value="networking">{t.categories.networking}</option>
                  <option value="servers">{t.categories.servers}</option>
                  <option value="mobile">{t.categories.mobile}</option>
                </select>
              </div>
            )}

            {quickActionModal === 'maintenance' && (
              <div>
                <label htmlFor="qa-date" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.quickModal.scheduledDateLabel}
                </label>
                <input
                  id="qa-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            )}
          </div>

          {quickActionModal === 'asset' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="qa-model" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.quickModal.modelLabel}
                </label>
                <input
                  id="qa-model"
                  type="text"
                  value={secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  placeholder={t.quickModal.modelPlaceholder}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="qa-val" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.quickModal.estCostLabel}
                </label>
                <input
                  id="qa-val"
                  type="number"
                  min="0"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          )}

          {quickActionModal === 'request' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="qa-qty" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.quickModal.quantityLabel}
                </label>
                <input
                  id="qa-qty"
                  type="number"
                  min="1"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="qa-cost" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.quickModal.estCostLabel}
                </label>
                <input
                  id="qa-cost"
                  type="number"
                  min="0"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          )}

          {quickActionModal === 'maintenance' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="qa-tag" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.quickModal.assetTagLabel}
                </label>
                <input
                  id="qa-tag"
                  type="text"
                  value={secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  placeholder="IT-NET-0109"
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="qa-vendor" className="mb-1.5 block font-medium text-ink-secondary">
                  {t.quickModal.vendorLabel}
                </label>
                <input
                  id="qa-vendor"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="NileNet Solutions"
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          )}

          {quickActionModal === 'ticket' && (
            <div>
              <label htmlFor="qa-notes" className="mb-1.5 block font-medium text-ink-secondary">
                {t.quickModal.descriptionLabel}
              </label>
              <textarea
                id="qa-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.quickModal.descriptionPlaceholder}
                className="w-full rounded-lg border border-line bg-surface-elevated px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-line px-5 py-3.5">
          <button
            type="button"
            onClick={() => setQuickActionModal(null)}
            className="h-9 rounded-lg border border-line bg-surface-elevated px-4 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            {t.common.create}
          </button>
        </div>
      </form>
    </div>
  );
};

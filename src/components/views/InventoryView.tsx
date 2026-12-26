import React, { useMemo, useState } from 'react';
import { Minus, PackagePlus, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp, formatNumber } from '../../i18n/translations';
import { StockStatus } from '../../types/itsm';
import { Card } from '../ui/Card';
import { StatusText } from '../ui/StatusText';
import { EmptyState } from '../ui/EmptyState';
import { RequestedItems } from '../dashboard/RequestedItems';

export const InventoryView: React.FC = () => {
  const {
    language,
    t,
    inventory,
    globalSearch,
    setGlobalSearch,
    adjustInventoryQuantity,
    setQuickActionModal,
  } = useApp();
  const [filter, setFilter] = useState<'all' | StockStatus>('all');

  const query = globalSearch.trim().toLowerCase();

  const rows = useMemo(
    () =>
      inventory.filter((item) => {
        if (filter !== 'all' && item.status !== filter) return false;
        if (query) {
          const hay = `${item.sku} ${item.name.en} ${item.name.ar} ${item.category.en} ${item.category.ar} ${item.location.en} ${item.location.ar}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      }),
    [inventory, filter, query]
  );

  const tabs: Array<'all' | StockStatus> = ['all', 'in_stock', 'low_stock', 'out_of_stock'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{t.nav.inventory}</h1>
          <p className="mt-0.5 text-xs text-ink-muted">{t.modules.inventorySubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setQuickActionModal('request')}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <PackagePlus className="h-3.5 w-3.5" />
          <span>{t.dashboard.requestStock}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-1 overflow-x-auto border-b border-line px-5 py-3">
              {tabs.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filter === st
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
                  }`}
                >
                  {st === 'all' ? t.dashboard.allFilter : t.statuses[st]}
                </button>
              ))}
            </div>

            {rows.length === 0 ? (
              <EmptyState
                title={t.common.noResultsTitle}
                subtitle={t.common.noResultsSubtitle}
                actionLabel={t.common.resetFilters}
                onAction={() => {
                  setFilter('all');
                  setGlobalSearch('');
                }}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-start text-xs">
                  <thead>
                    <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                      <th className="px-5 py-3 text-start font-medium">{t.table.sku}</th>
                      <th className="px-4 py-3 text-start font-medium">{t.table.item}</th>
                      <th className="px-4 py-3 text-start font-medium">{t.common.status}</th>
                      <th className="px-4 py-3 text-end font-medium">{t.table.qty}</th>
                      <th className="px-4 py-3 text-end font-medium">{t.table.minQty}</th>
                      <th className="px-5 py-3 text-end font-medium">{t.table.unitCost}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-surface-hover">
                        <td className="px-5 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                          {item.sku}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-ink">{item.name[language]}</p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {item.category[language]} · {item.location[language]}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusText status={item.status} />
                        </td>
                        <td className="px-4 py-3.5 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={item.quantity === 0}
                              onClick={() => adjustInventoryQuantity(item.id, -1)}
                              aria-label={`${t.modules.decreaseStock} (${item.sku})`}
                              className="flex h-6 w-6 items-center justify-center rounded border border-line bg-surface-elevated text-ink-secondary transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[28px] text-center font-mono font-semibold text-ink tabular-nums">
                              {formatNumber(item.quantity, language)}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustInventoryQuantity(item.id, 1)}
                              aria-label={`${t.modules.increaseStock} (${item.sku})`}
                              className="flex h-6 w-6 items-center justify-center rounded border border-line bg-surface-elevated text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-end font-mono text-ink-muted tabular-nums">
                          {formatNumber(item.minThreshold, language)}
                        </td>
                        <td className="px-5 py-3.5 text-end font-mono text-ink-secondary tabular-nums whitespace-nowrap">
                          {formatCurrencyEgp(item.unitCostEgp, language)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="xl:col-span-4">
          <RequestedItems ignoreDashboardFilters />
        </div>
      </div>
    </div>
  );
};

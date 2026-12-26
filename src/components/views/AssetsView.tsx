import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp } from '../../i18n/translations';
import { AssetStatus } from '../../types/itsm';
import { Card } from '../ui/Card';
import { StatusText } from '../ui/StatusText';
import { EmptyState } from '../ui/EmptyState';

type AssetSort = 'tag' | 'value_desc';

export const AssetsView: React.FC = () => {
  const {
    language,
    t,
    assets,
    globalSearch,
    setGlobalSearch,
    setSelectedAssetId,
    setQuickActionModal,
  } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all');
  const [sortBy, setSortBy] = useState<AssetSort>('tag');

  const query = globalSearch.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = assets.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (query) {
        const hay = `${item.tag} ${item.name.en} ${item.name.ar} ${item.model} ${item.serial} ${item.assignedTo.en} ${item.assignedTo.ar} ${item.location.en} ${item.location.ar} ${item.category.en} ${item.category.ar}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'value_desc') return b.valueEgp - a.valueEgp;
      return a.tag.localeCompare(b.tag);
    });
  }, [assets, statusFilter, query, sortBy]);

  const tabs: Array<'all' | AssetStatus> = ['all', 'in_use', 'available', 'maintenance', 'retired'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{t.nav.assets}</h1>
          <p className="mt-0.5 text-xs text-ink-muted">{t.modules.assetsSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setQuickActionModal('asset')}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t.dashboard.registerAsset}</span>
        </button>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto">
            {tabs.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-accent-soft text-accent'
                    : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
                }`}
              >
                {st === 'all' ? t.dashboard.allFilter : t.statuses[st]}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as AssetSort)}
            aria-label={t.common.sortBy}
            className="h-8 self-start rounded-lg border border-line bg-surface-elevated px-2.5 text-xs text-ink focus:border-accent focus:outline-none sm:self-auto"
          >
            <option value="tag">{t.modules.sortTagAsc}</option>
            <option value="value_desc">{t.modules.sortValueDesc}</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title={t.common.noResultsTitle}
            subtitle={t.common.noResultsSubtitle}
            actionLabel={t.common.resetFilters}
            onAction={() => {
              setStatusFilter('all');
              setGlobalSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                  <th className="px-5 py-3 text-start font-medium">{t.table.assetTag}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.assetName}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.status}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.assignee}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.location}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.warranty}</th>
                  <th className="px-5 py-3 text-end font-medium">{t.table.value}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    onClick={() => setSelectedAssetId(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedAssetId(item.id);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none"
                  >
                    <td className="px-5 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                      {item.tag}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{item.name[language]}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{item.model}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={item.status} />
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">
                      {item.assignedTo[language]}
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                      {item.location[language]}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                      {item.warrantyUntil}
                    </td>
                    <td className="px-5 py-3.5 text-end font-mono font-medium text-ink tabular-nums whitespace-nowrap">
                      {formatCurrencyEgp(item.valueEgp, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

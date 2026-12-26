import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp } from '../../i18n/translations';
import { AssetStatus } from '../../types/itsm';
import { Drawer } from '../ui/Drawer';
import { StatusText } from '../ui/StatusText';
import { matchesBilingual } from '../../utils/domainUtils';

export const AssetDetailDrawer: React.FC = () => {
  const {
    language,
    t,
    assets,
    locations,
    employees,
    selectedAssetId,
    setSelectedAssetId,
    updateAsset,
  } = useApp();

  const asset = assets.find((item) => item.id === selectedAssetId) ?? null;
  const statuses: AssetStatus[] = ['in_use', 'available', 'maintenance', 'retired'];

  const matchedEmp = asset
    ? employees.find((e) => matchesBilingual(e.name, asset.assignedTo))
    : undefined;

  return (
    <Drawer
      open={Boolean(asset)}
      onClose={() => setSelectedAssetId(null)}
      title={asset ? asset.tag : ''}
      subtitle={asset ? `${asset.category[language]} · ${t.modules.assetDrawerSubtitle}` : undefined}
    >
      {asset && (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-semibold text-ink">{asset.name[language]}</h3>
            <p className="mt-1 text-xs text-ink-muted">{asset.model}</p>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <StatusText status={asset.status} />
              <span className="text-ink-muted" aria-hidden="true">·</span>
              <span className="font-mono text-ink-muted tabular-nums">{asset.serial}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-line pt-4 text-xs">
            <div>
              <p className="text-ink-muted">{t.table.value}</p>
              <p className="mt-1 font-mono font-semibold text-ink tabular-nums">
                {formatCurrencyEgp(asset.valueEgp, language)}
              </p>
            </div>
            <div>
              <p className="text-ink-muted">{t.table.warranty}</p>
              <p className="mt-1 font-mono text-ink tabular-nums">{asset.warrantyUntil}</p>
            </div>
            <div>
              <p className="text-ink-muted">{t.common.department}</p>
              <p className="mt-1 font-medium text-ink">{asset.department[language]}</p>
            </div>
            <div>
              <p className="text-ink-muted">{t.common.location}</p>
              <p className="mt-1 font-medium text-ink">{asset.location[language]}</p>
            </div>
          </div>

          <div className="space-y-4 border-t border-line pt-4">
            <div>
              <label
                htmlFor="asset-drawer-status"
                className="mb-1.5 block text-xs font-medium text-ink-muted"
              >
                {t.common.status}
              </label>
              <select
                id="asset-drawer-status"
                value={asset.status}
                onChange={(e) =>
                  updateAsset(asset.id, { status: e.target.value as AssetStatus })
                }
                className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                {statuses.map((st) => (
                  <option key={st} value={st}>
                    {t.statuses[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="asset-drawer-owner"
                className="mb-1.5 block text-xs font-medium text-ink-muted"
              >
                {t.common.assignee}
              </label>
              <select
                id="asset-drawer-owner"
                value={matchedEmp?.id ?? 'pool'}
                onChange={(e) =>
                  updateAsset(asset.id, { assignedEmployeeId: e.target.value })
                }
                className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                <option value="pool">{t.common.centralItPool}</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name[language]} · {emp.department[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="asset-drawer-loc"
                className="mb-1.5 block text-xs font-medium text-ink-muted"
              >
                {t.common.location}
              </label>
              <select
                id="asset-drawer-loc"
                value={asset.locationId}
                onChange={(e) => updateAsset(asset.id, { locationId: e.target.value })}
                className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name[language]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
};

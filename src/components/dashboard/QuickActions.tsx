import React from 'react';
import { ArrowUpRight, HardDrive, PackagePlus, Plus, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Card, CardHeader } from '../ui/Card';
import { QuickActionType } from '../../types/itsm';

export const QuickActions: React.FC = () => {
  const { t, setQuickActionModal, setActiveSection } = useApp();

  const actions: Array<{
    type: QuickActionType;
    label: string;
    icon: React.FC<{ className?: string; strokeWidth?: number }>;
    primary?: boolean;
  }> = [
    { type: 'ticket', label: t.dashboard.newTicket, icon: Plus, primary: true },
    { type: 'asset', label: t.dashboard.registerAsset, icon: HardDrive },
    { type: 'request', label: t.dashboard.requestStock, icon: PackagePlus },
    { type: 'maintenance', label: t.dashboard.scheduleMaint, icon: Wrench },
  ];

  return (
    <Card className="flex h-full flex-col justify-between">
      <CardHeader
        title={t.dashboard.quickActionsTitle}
        action={
          <button
            type="button"
            onClick={() => setActiveSection('reports')}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:underline whitespace-nowrap"
          >
            <span>{t.dashboard.exportReport}</span>
            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </button>
        }
      />
      <div className="grid grid-cols-2 gap-2.5 px-5 pb-5">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.type}
              type="button"
              onClick={() => setQuickActionModal(action.type)}
              className={`flex min-h-[52px] items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-start text-xs font-medium transition-colors duration-150 ${
                action.primary
                  ? 'border-accent bg-accent text-white hover:bg-accent-hover'
                  : 'border-line bg-surface-elevated text-ink hover:border-line-strong hover:bg-surface-hover'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${action.primary ? 'text-white' : 'text-ink-muted'}`}
                strokeWidth={1.8}
              />
              <span className="leading-snug">{action.label}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
};

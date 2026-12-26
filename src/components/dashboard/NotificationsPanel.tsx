import React from 'react';
import { AlertTriangle, CheckCircle2, PackageX, Ticket, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';
import { NotificationItem } from '../../types/itsm';

const ICON_MAP: Record<
  NotificationItem['type'],
  { icon: React.FC<{ className?: string; strokeWidth?: number }>; color: string }
> = {
  sla: { icon: AlertTriangle, color: 'text-[#B91C1C] dark:text-[#F87171]' },
  inventory: { icon: PackageX, color: 'text-[#B45309] dark:text-[#FBBF24]' },
  approval: { icon: CheckCircle2, color: 'text-accent' },
  maintenance: { icon: Wrench, color: 'text-ink-secondary' },
  ticket: { icon: Ticket, color: 'text-accent' },
};

export const NotificationsPanel: React.FC = () => {
  const {
    language,
    t,
    visibleNotifications,
    locationFilter,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveSection,
  } = useApp();

  const scoped =
    locationFilter === 'all'
      ? visibleNotifications
      : visibleNotifications.filter((n) => !n.locationId || n.locationId === locationFilter);

  const unreadScopedCount = scoped.filter((n) => !n.read).length;

  return (
    <Card>
      <CardHeader
        title={t.dashboard.notificationsTitle}
        subtitle={t.dashboard.notificationsSubtitle}
        action={
          <div className="flex items-center gap-3">
            {unreadScopedCount > 0 && (
              <>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {formatNumber(unreadScopedCount, language)} {t.dashboard.unread}
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs font-medium text-accent transition-colors hover:underline whitespace-nowrap"
                >
                  {t.common.markAllRead}
                </button>
              </>
            )}
          </div>
        }
      />

      {scoped.length === 0 ? (
        <div className="border-t border-line px-5 py-8 text-center text-xs text-ink-muted">
          {t.dashboard.emptyNotifications}
        </div>
      ) : (
        <div className="grid grid-cols-1 divide-y divide-line border-t border-line md:grid-cols-2 md:divide-y-0 md:divide-x md:rtl:divide-x-reverse xl:grid-cols-4">
          {scoped.slice(0, 4).map((item) => {
            const meta = ICON_MAP[item.type];
            const Icon = meta.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  markNotificationRead(item.id);
                  setActiveSection(item.targetSection);
                }}
                className={`flex flex-col gap-1.5 px-5 py-4 text-start transition-colors hover:bg-surface-hover ${
                  item.read ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.color}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                    <span className="truncate text-ink">{item.title[language]}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-ink-muted tabular-nums">
                    {item.time[language]}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {item.detail[language]}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
};

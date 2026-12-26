import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatNumber, formatPercent } from '../../i18n/translations';
import { Avatar } from '../ui/Avatar';
import { Card } from '../ui/Card';

export const WelcomeCard: React.FC = () => {
  const {
    language,
    t,
    currentUser,
    tickets,
    requests,
    maintenance,
    locationFilter,
    timeframe,
  } = useApp();

  const maxDays = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;

  const filteredTickets = tickets.filter(
    (item) =>
      item.daysAgo <= maxDays &&
      (locationFilter === 'all' || item.locationId === locationFilter)
  );

  const openCount = filteredTickets.filter(
    (item) =>
      item.status === 'open' || item.status === 'in_progress' || item.status === 'pending'
  ).length;

  const pendingApprovals = requests.filter(
    (r) =>
      r.status === 'pending_approval' &&
      r.daysAgo <= maxDays &&
      (locationFilter === 'all' || r.locationId === locationFilter)
  ).length;

  const maintDue = maintenance.filter(
    (m) =>
      m.status !== 'completed' &&
      (locationFilter === 'all' || m.locationId === locationFilter)
  ).length;

  const slaBreached = filteredTickets.filter((item) => item.slaRemainingMinutes < 0).length;
  const slaRate =
    filteredTickets.length === 0
      ? 100
      : ((filteredTickets.length - slaBreached) / filteredTickets.length) * 100;

  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? t.dashboard.greetingMorning
      : hour < 18
        ? t.dashboard.greetingAfternoon
        : t.dashboard.greetingEvening;

  const metrics = [
    {
      label: t.dashboard.openTicketsLabel,
      value: formatNumber(openCount, language),
      tone: 'text-ink',
    },
    {
      label: t.dashboard.slaComplianceLabel,
      value: formatPercent(slaRate, language, 1),
      tone:
        slaRate >= 92
          ? 'text-[#047857] dark:text-[#34D399]'
          : 'text-[#B45309] dark:text-[#FBBF24]',
    },
    {
      label: t.dashboard.pendingApprovalsLabel,
      value: formatNumber(pendingApprovals, language),
      tone: 'text-ink',
    },
    {
      label: t.dashboard.scheduledMaintLabel,
      value: formatNumber(maintDue, language),
      tone: 'text-ink',
    },
  ];

  return (
    <Card className="flex h-full flex-col justify-between">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar
            src={currentUser.avatarUrl}
            alt={currentUser.name[language]}
            initials={currentUser.initials}
            size="lg"
          />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {greeting}, {currentUser.name[language]}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-secondary">
              <span>{currentUser.role[language]}</span>
              <span aria-hidden="true" className="text-ink-muted">·</span>
              <span>{currentUser.location[language]}</span>
              <span aria-hidden="true" className="text-ink-muted">·</span>
              <span className="font-mono text-ink-muted tabular-nums">
                {currentUser.employeeCode}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">{t.dashboard.welcomeSummary}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-y divide-line border-t border-line sm:grid-cols-4 sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse">
        {metrics.map((metric) => (
          <div key={metric.label} className="px-5 py-3.5">
            <p className="text-xs text-ink-muted">{metric.label}</p>
            <p
              className={`mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums ${metric.tone}`}
            >
              {metric.value}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
};

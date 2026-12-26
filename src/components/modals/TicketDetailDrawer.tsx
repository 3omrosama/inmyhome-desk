import React from 'react';
import { useApp } from '../../context/AppContext';
import { PriorityLevel, TicketStatus } from '../../types/itsm';
import { Drawer } from '../ui/Drawer';
import { Avatar } from '../ui/Avatar';
import { PriorityText, StatusText } from '../ui/StatusText';
import {
  formatMinutesDuration,
  formatSlaTarget,
  matchesBilingual,
} from '../../utils/domainUtils';

export const TicketDetailDrawer: React.FC = () => {
  const {
    language,
    t,
    tickets,
    employees,
    selectedTicketId,
    setSelectedTicketId,
    updateTicketStatus,
    updateTicketPriority,
    updateTicketAssignee,
  } = useApp();

  const ticket = tickets.find((item) => item.id === selectedTicketId) ?? null;

  const statuses: TicketStatus[] = ['open', 'in_progress', 'pending', 'resolved', 'closed'];
  const priorities: PriorityLevel[] = ['critical', 'high', 'medium', 'low'];

  const currentAssigneeEmp = ticket
    ? employees.find((e) => matchesBilingual(e.name, ticket.assignee))
    : undefined;

  return (
    <Drawer
      open={Boolean(ticket)}
      onClose={() => setSelectedTicketId(null)}
      title={ticket ? ticket.id : ''}
      subtitle={ticket ? `${ticket.category[language]} · ${ticket.location[language]}` : undefined}
    >
      {ticket && (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-semibold leading-snug text-ink">
              {ticket.title[language]}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs">
              <StatusText status={ticket.status} />
              <span className="text-ink-muted" aria-hidden="true">·</span>
              <PriorityText priority={ticket.priority} />
              <span className="text-ink-muted" aria-hidden="true">·</span>
              <span className="font-mono text-ink-muted tabular-nums">
                {ticket.relativeTime[language]}
              </span>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <p className="text-xs font-medium text-ink-muted">{t.dashboard.description}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              {ticket.description[language]}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-line pt-4 text-xs">
            <div>
              <p className="text-ink-muted">{t.dashboard.requester}</p>
              <p className="mt-1 font-medium text-ink">{ticket.requester[language]}</p>
              <p className="text-[11px] text-ink-muted">{ticket.department[language]}</p>
            </div>
            <div>
              <p className="text-ink-muted">{t.common.assignee}</p>
              <div className="mt-1 flex items-center gap-2">
                <Avatar
                  src={ticket.assigneeAvatar}
                  alt={ticket.assignee[language]}
                  initials={ticket.assigneeInitials}
                  size="xs"
                />
                <span className="font-medium text-ink">{ticket.assignee[language]}</span>
              </div>
            </div>
            <div>
              <p className="text-ink-muted">{t.dashboard.slaRemaining}</p>
              <p
                className={`mt-1 font-mono font-semibold tabular-nums ${
                  ticket.slaRemainingMinutes < 0
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : 'text-[#047857] dark:text-[#34D399]'
                }`}
              >
                {ticket.slaRemainingMinutes < 0
                  ? `${t.dashboard.breachedBy} ${formatMinutesDuration(ticket.slaRemainingMinutes, language)}`
                  : `${formatMinutesDuration(ticket.slaRemainingMinutes, language)} / ${formatSlaTarget(ticket.slaTargetLabel, language)}`}
              </p>
            </div>
            <div>
              <p className="text-ink-muted">{t.table.date}</p>
              <p className="mt-1 font-mono text-ink tabular-nums">{ticket.createdAt}</p>
            </div>
          </div>

          <div className="space-y-4 border-t border-line pt-4">
            <div>
              <label
                htmlFor="drawer-status"
                className="mb-1.5 block text-xs font-medium text-ink-muted"
              >
                {t.dashboard.updateStatus}
              </label>
              <select
                id="drawer-status"
                value={ticket.status}
                onChange={(e) => updateTicketStatus(ticket.id, e.target.value as TicketStatus)}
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
                htmlFor="drawer-priority"
                className="mb-1.5 block text-xs font-medium text-ink-muted"
              >
                {t.dashboard.updatePriority}
              </label>
              <select
                id="drawer-priority"
                value={ticket.priority}
                onChange={(e) => updateTicketPriority(ticket.id, e.target.value as PriorityLevel)}
                className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {t.priorities[p]}
                  </option>
                ))}
              </select>
            </div>

            {employees.length > 0 && (
              <div>
                <label
                  htmlFor="drawer-assignee"
                  className="mb-1.5 block text-xs font-medium text-ink-muted"
                >
                  {t.dashboard.updateAssignee}
                </label>
                <select
                  id="drawer-assignee"
                  value={currentAssigneeEmp?.id ?? ''}
                  onChange={(e) => {
                    if (e.target.value) updateTicketAssignee(ticket.id, e.target.value);
                  }}
                  className="h-9 w-full rounded-lg border border-line bg-surface-elevated px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                >
                  {!currentAssigneeEmp && (
                    <option value="">{ticket.assignee[language]}</option>
                  )}
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name[language]} ({emp.role[language]})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
};

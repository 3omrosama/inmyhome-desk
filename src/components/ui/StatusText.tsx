import React from 'react';
import {
  AssetStatus,
  MaintenanceStatus,
  PriorityLevel,
  RequestStatus,
  StockStatus,
  TicketStatus,
} from '../../types/itsm';
import { useApp } from '../../context/AppContext';

export type DisplayStatus =
  | TicketStatus
  | AssetStatus
  | StockStatus
  | RequestStatus
  | MaintenanceStatus;

const STATUS_COLOR: Record<DisplayStatus, string> = {
  open: 'text-[#1D4ED8] dark:text-[#60A5FA]',
  in_progress: 'text-[#B45309] dark:text-[#FBBF24]',
  pending: 'text-[#B45309] dark:text-[#FCD34D]',
  resolved: 'text-[#047857] dark:text-[#34D399]',
  closed: 'text-ink-muted',
  in_use: 'text-[#1D4ED8] dark:text-[#60A5FA]',
  available: 'text-[#047857] dark:text-[#34D399]',
  maintenance: 'text-[#B45309] dark:text-[#FBBF24]',
  retired: 'text-ink-muted',
  in_stock: 'text-[#047857] dark:text-[#34D399]',
  low_stock: 'text-[#B45309] dark:text-[#FBBF24]',
  out_of_stock: 'text-[#B91C1C] dark:text-[#F87171]',
  pending_approval: 'text-[#B45309] dark:text-[#FBBF24]',
  approved: 'text-[#047857] dark:text-[#34D399]',
  declined: 'text-[#B91C1C] dark:text-[#F87171]',
  ordered: 'text-[#1D4ED8] dark:text-[#60A5FA]',
  fulfilled: 'text-[#047857] dark:text-[#34D399]',
  scheduled: 'text-[#1D4ED8] dark:text-[#60A5FA]',
  completed: 'text-[#047857] dark:text-[#34D399]',
};

const PRIORITY_COLOR: Record<PriorityLevel, string> = {
  critical: 'text-[#B91C1C] dark:text-[#F87171]',
  high: 'text-[#C2410C] dark:text-[#FB923C]',
  medium: 'text-[#B45309] dark:text-[#FBBF24]',
  low: 'text-ink-secondary',
};

export const StatusText: React.FC<{ status: DisplayStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const { t } = useApp();
  const label = t.statuses[status];
  return (
    <span
      className={`inline-block whitespace-nowrap text-xs font-medium ${STATUS_COLOR[status]} ${className}`}
    >
      {label}
    </span>
  );
};

export const PriorityText: React.FC<{ priority: PriorityLevel; className?: string }> = ({
  priority,
  className = '',
}) => {
  const { t } = useApp();
  return (
    <span
      className={`inline-block whitespace-nowrap text-xs font-medium ${PRIORITY_COLOR[priority]} ${className}`}
    >
      {t.priorities[priority]}
    </span>
  );
};

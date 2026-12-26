import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';
import { PriorityText } from '../ui/StatusText';
import { EmptyState } from '../ui/EmptyState';

export const TasksOverview: React.FC = () => {
  const {
    language,
    t,
    tasks,
    addTask,
    toggleTaskStatus,
    locationFilter,
    setLocationFilter,
    timeframe,
  } = useApp();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const maxDays = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;

  const visibleTasks = tasks.filter(
    (task) =>
      task.daysAgo <= maxDays &&
      (locationFilter === 'all' || task.locationId === locationFilter)
  );

  const doneCount = visibleTasks.filter((task) => task.status === 'done').length;
  const ratio =
    visibleTasks.length > 0 ? Math.round((doneCount / visibleTasks.length) * 100) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskTitle.trim().length < 3) return;
    addTask(newTaskTitle.trim(), locationFilter);
    setNewTaskTitle('');
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.tasksOverviewTitle}
        subtitle={t.dashboard.tasksOverviewSubtitle}
        action={
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {formatNumber(doneCount, language)}/{formatNumber(visibleTasks.length, language)}{' '}
            {t.dashboard.tasksCompleted}
          </span>
        }
      />

      <div className="px-5 pb-3">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${ratio}%` }}
          />
        </div>
      </div>

      {/* Lightweight inline task entry */}
      <form onSubmit={handleAdd} className="flex items-center gap-2 border-b border-line px-5 pb-3">
        <input
          type="text"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder={t.dashboard.addTaskPlaceholder}
          aria-label={t.dashboard.addTaskPlaceholder}
          className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-surface-elevated px-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={newTaskTitle.trim().length < 3}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-line bg-surface-elevated px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t.dashboard.addTaskAction}</span>
        </button>
      </form>

      {visibleTasks.length === 0 ? (
        <EmptyState
          title={t.dashboard.noTasksTitle}
          subtitle={t.dashboard.noTasksSubtitle}
          actionLabel={locationFilter !== 'all' ? t.common.resetFilters : undefined}
          onAction={locationFilter !== 'all' ? () => setLocationFilter('all') : undefined}
        />
      ) : (
        <ul className="flex-1 divide-y divide-line">
          {visibleTasks.map((task) => {
            const isDone = task.status === 'done';
            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => toggleTaskStatus(task.id)}
                  className="flex w-full items-start gap-3 px-5 py-3 text-start transition-colors hover:bg-surface-hover"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      isDone
                        ? 'border-accent bg-accent text-white'
                        : 'border-line-strong bg-surface-elevated'
                    }`}
                  >
                    {isDone && <Check className="h-3 w-3" strokeWidth={2.5} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-medium leading-snug ${
                        isDone ? 'text-ink-muted line-through' : 'text-ink'
                      }`}
                    >
                      {task.title[language]}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted">
                      <PriorityText priority={task.priority} className="text-[11px]" />
                      <span aria-hidden="true">·</span>
                      <span>{task.assignee[language]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{task.dueLabel[language]}</span>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

import React from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Card, CardHeader } from '../ui/Card';
import { PriorityText } from '../ui/StatusText';

export const TasksOverview: React.FC = () => {
  const { language, t, tasks, toggleTaskStatus, locationFilter } = useApp();

  const visibleTasks =
    locationFilter === 'all'
      ? tasks
      : tasks.filter((task) => task.locationId === locationFilter);

  const displayTasks = visibleTasks.length > 0 ? visibleTasks : tasks;
  const doneCount = displayTasks.filter((task) => task.status === 'done').length;
  const ratio =
    displayTasks.length > 0 ? Math.round((doneCount / displayTasks.length) * 100) : 0;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.tasksOverviewTitle}
        subtitle={t.dashboard.tasksOverviewSubtitle}
        action={
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {doneCount}/{displayTasks.length} {t.dashboard.tasksCompleted}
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

      <ul className="flex-1 divide-y divide-line">
        {displayTasks.map((task) => {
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
    </Card>
  );
};

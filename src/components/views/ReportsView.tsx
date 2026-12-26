import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber, formatPercent } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';

export const ReportsView: React.FC = () => {
  const { language, t, isRtl, monthlyTrends } = useApp();

  const data = monthlyTrends.map((row) => ({
    month: row.month[language],
    created: row.created,
    resolved: row.resolved,
    sla: row.sla,
  }));

  const ordered = isRtl ? [...data].reverse() : data;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t.nav.reports}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">{t.modules.reportsSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t.modules.ticketTrendTitle}
            subtitle={t.modules.ticketTrendSubtitle}
            action={
              <div className="flex items-center gap-3 text-[11px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#3B82F6]" aria-hidden="true" />
                  {t.modules.volumeCreated}
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#10B981]" aria-hidden="true" />
                  {t.modules.volumeResolved}
                </span>
              </div>
            }
          />
          <div className="h-[280px] w-full px-3 pb-5" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordered} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatNumber(v, language)}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v: unknown, name: unknown) => [
                    formatNumber(Number(v), language),
                    String(name),
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Bar
                  dataKey="created"
                  name={t.modules.volumeCreated}
                  fill="#3B82F6"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="resolved"
                  name={t.modules.volumeResolved}
                  fill="#10B981"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t.modules.slaTrendTitle}
            subtitle={t.modules.slaTrendSubtitle}
          />
          <div className="h-[280px] w-full px-3 pb-5" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ordered} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                <defs>
                  <linearGradient id="slaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                />
                <YAxis
                  domain={[88, 100]}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatPercent(v, language, 0)}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v: unknown) => [
                    formatPercent(Number(v), language, 1),
                    t.modules.compliancePct,
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sla"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#slaFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink">
              {t.modules.reportsHistoricalNoteTitle}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              {t.modules.reportsHistoricalNoteBody}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

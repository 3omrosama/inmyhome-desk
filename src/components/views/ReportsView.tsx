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
import { MONTHLY_TRENDS_DATA } from '../../data/sampleData';
import { useApp } from '../../context/AppContext';
import { Card, CardHeader } from '../ui/Card';

export const ReportsView: React.FC = () => {
  const { language, t, isRtl } = useApp();

  const data = MONTHLY_TRENDS_DATA.map((row) => ({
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
                  tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                />
                <Tooltip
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
                  tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v: unknown) => [`${v}%`, t.modules.compliancePct]}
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
    </div>
  );
};

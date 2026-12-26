import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { INVENTORY_CATEGORY_MATRIX } from '../../data/sampleData';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';

export const InventoryAnalytics: React.FC = () => {
  const { language, t, isRtl, locationFilter } = useApp();

  const scale = locationFilter === 'all' ? 1 : 0.34;

  const chartData = useMemo(
    () =>
      INVENTORY_CATEGORY_MATRIX.map((row) => ({
        name: t.categories[row.key],
        inStock: Math.max(1, Math.round(row.inStock * scale)),
        lowStock: Math.round(row.lowStock * scale),
        outOfStock: Math.round(row.outOfStock * scale),
      })),
    [t.categories, scale]
  );

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.inventoryAnalyticsTitle}
        subtitle={t.dashboard.inventoryAnalyticsSubtitle}
        action={
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-secondary">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#3B82F6]" aria-hidden="true" />
              {t.dashboard.inStockLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F59E0B]" aria-hidden="true" />
              {t.dashboard.lowStockLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#EF4444]" aria-hidden="true" />
              {t.dashboard.outOfStockLabel}
            </span>
          </div>
        }
      />

      <div className="h-[228px] w-full px-3 pb-4" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={isRtl ? [...chartData].reverse() : chartData}
            margin={{ top: 8, right: 12, left: -14, bottom: 4 }}
            barGap={3}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="name"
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
              cursor={{ fill: 'var(--bg-surface-hover)', opacity: 0.45 }}
              formatter={(value: unknown, name: unknown) => [
                formatNumber(Number(value), language),
                String(name),
              ]}
              contentStyle={{
                backgroundColor: 'var(--chart-tooltip-bg)',
                borderColor: 'var(--chart-tooltip-border)',
                borderRadius: '8px',
                fontSize: '12px',
                color: 'var(--text-primary)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
              }}
              itemStyle={{ color: 'var(--text-primary)' }}
            />
            <Bar
              dataKey="inStock"
              name={t.dashboard.inStockLabel}
              fill="#3B82F6"
              radius={[3, 3, 0, 0]}
              maxBarSize={18}
              isAnimationActive={false}
            />
            <Bar
              dataKey="lowStock"
              name={t.dashboard.lowStockLabel}
              fill="#F59E0B"
              radius={[3, 3, 0, 0]}
              maxBarSize={18}
              isAnimationActive={false}
            />
            <Bar
              dataKey="outOfStock"
              name={t.dashboard.outOfStockLabel}
              fill="#EF4444"
              radius={[3, 3, 0, 0]}
              maxBarSize={18}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

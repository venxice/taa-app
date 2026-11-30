'use client';

import { BarChart3 } from 'lucide-react';
import { Select } from '@/components/ui/Input';
import { formatPeso } from '@/lib/format';
import type { CollectionTrend } from './payment-types';

/** Monthly confirmed collections as a simple CSS bar chart (no chart library). */
export function CollectionTrendSection({
  data,
  year,
  onYearChange,
}: {
  data?: CollectionTrend | null;
  year: number;
  onYearChange: (year: number) => void;
}) {
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, index) => currentYear - index);
  const months = data?.months ?? [];
  const max = Math.max(1, ...months.map((month) => month.total));

  return (
    <section className="overflow-hidden rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-900/5 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <BarChart3 size={18} className="text-brand-700" /> Total collection by month
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Confirmed payments collected in {year}
            {data ? ` · ${formatPeso(data.total)} total` : ''}
          </p>
        </div>
        <label className="shrink-0">
          <span className="sr-only">Year</span>
          <Select value={year} onChange={(event) => onYearChange(Number(event.target.value))} className="h-9 w-28">
            {years.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </Select>
        </label>
      </div>

      {!data ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading collection data…</p>
      ) : (
        <>
          <div className="mt-5 flex h-44 items-end gap-1.5 sm:gap-2.5" role="img" aria-label={`Monthly collection chart for ${year}`}>
            {months.map((month) => (
              <div key={month.month} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
                <div className="relative flex flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-brand-700 to-brand-400 transition-all duration-300 group-hover:from-brand-800 group-hover:to-brand-500"
                    style={{ height: month.total > 0 ? `${Math.max(4, (month.total / max) * 100)}%` : '2px' }}
                    title={`${month.label}: ${formatPeso(month.total)} (${month.count} payment${month.count === 1 ? '' : 's'})`}
                  />
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-lg group-hover:block">
                    {formatPeso(month.total)}
                  </span>
                </div>
                <span className="mt-2 truncate text-center text-[10px] font-medium text-slate-500 sm:text-xs">{month.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Hover or tap a bar to see the exact amount. Months with no confirmed payments show no bar.
          </p>
        </>
      )}
    </section>
  );
}

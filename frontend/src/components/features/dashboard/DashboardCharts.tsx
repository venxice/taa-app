'use client';

import type { ReactNode } from 'react';
import { formatPeso } from '@/lib/format';

type Breakdown = { status: string; count: number; amount: number };
type StatusCount = { status: string; count: number };
type TypeCount = { type: string; count: number };
type MonthBucket = { month: number; label: string; total: number; count: number };

export interface DashboardChartsData {
  paymentBreakdown?: Breakdown[];
  incidentsByStatus?: StatusCount[];
  incidentTypes?: TypeCount[];
  monthlyCollections?: MonthBucket[];
  monthlyPaid?: MonthBucket[];
  year?: number;
}

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  confirmed: { label: 'Confirmed', color: '#15803D', bg: 'bg-brand-700' },
  pending: { label: 'Pending', color: '#65A30D', bg: 'bg-lime-600' },
  overdue: { label: 'Overdue', color: '#B45309', bg: 'bg-amber-700' },
  rejected: { label: 'Rejected', color: '#94A3B8', bg: 'bg-slate-400' },
  investigating: { label: 'Investigating', color: '#22A447', bg: 'bg-brand-500' },
  resolved: { label: 'Resolved', color: '#166534', bg: 'bg-brand-800' },
};

function statusMeta(status: string) {
  return STATUS_META[status] || { label: status.replace(/_/g, ' '), color: '#64748B', bg: 'bg-slate-400' };
}

function ChartCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-brand-100/80 bg-gradient-to-br from-white via-white to-brand-50/40 shadow-card">
      <div className="p-4 sm:p-5">
        <h3 className="text-sm font-semibold tracking-tight text-slate-900">{title}</h3>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        <div className="mt-4">{children}</div>
      </div>
    </section>
  );
}

function Donut({ items }: { items: { label: string; value: number; color: string }[] }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = items.filter((i) => i.value > 0).map((item) => {
    const pct = total ? item.value / total : 0;
    const dash = pct * circumference;
    const seg = { ...item, dash, gap: circumference - dash, offset: -offset };
    offset += dash;
    return seg;
  });

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#DCFCE7" strokeWidth="12" />
          {segments.map((seg) => (
            <circle
              key={seg.label}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="12"
              strokeDasharray={`${seg.dash} ${seg.gap}`}
              strokeDashoffset={seg.offset}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold text-slate-900">{total}</span>
          <span className="text-[11px] text-slate-500">total</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="truncate text-slate-600">{item.label}</span>
            </div>
            <span className="shrink-0 font-semibold text-slate-800">
              {item.value}
              <span className="ml-1 font-normal text-slate-400">{total ? `${Math.round((item.value / total) * 100)}%` : '0%'}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MonthlyBars({ data, ariaLabel, valueLabel }: { data: MonthBucket[]; ariaLabel: string; valueLabel: string }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  const total = data.reduce((s, d) => s + d.total, 0);
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <span className="text-xs text-slate-500">{valueLabel}</span>
        <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-sm font-semibold text-brand-800">{formatPeso(total)}</span>
      </div>
      <div className="relative" role="img" aria-label={ariaLabel}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-7 top-0 flex flex-col justify-between">
          {[0, 1, 2, 3].map((line) => <span key={line} className="border-t border-dashed border-brand-100/90" />)}
        </div>
        <div className="relative flex h-36 items-end gap-1 sm:gap-1.5">
          {data.map((d) => (
            <div key={d.month} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
              <div className="relative flex flex-1 items-end">
                <div
                  className="w-full rounded-t-md bg-brand-500 transition-all duration-300 group-hover:bg-brand-700"
                  style={{ height: d.total > 0 ? `${Math.max(4, (d.total / max) * 100)}%` : '2px' }}
                  title={`${d.label}: ${formatPeso(d.total)}${d.count ? ` · ${d.count} payment${d.count === 1 ? '' : 's'}` : ''}`}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-lg group-hover:block">
                  {formatPeso(d.total)}
                </span>
              </div>
              <span className="mt-1.5 truncate text-center text-[10px] font-medium text-slate-500">{d.label}</span>
            </div>
          ))}
        </div>
        {total === 0 && <p className="mt-2 text-center text-[11px] text-slate-400">No confirmed payments recorded yet.</p>}
      </div>
    </div>
  );
}

function HorizontalBars({ items }: { items: { label: string; value: number; color: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) return <p className="text-sm text-slate-500">No data available.</p>;
  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div key={item.label} className="grid grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-2 sm:grid-cols-[minmax(0,9rem)_1fr_auto]">
          <span className="truncate text-xs text-slate-600" title={item.label}>{item.label}</span>
          <div className="h-2 overflow-hidden rounded-full bg-brand-50" aria-label={`${item.value} ${item.label}`}>
            <div className="h-full rounded-full transition-all" style={{ width: `${(item.value / max) * 100}%`, backgroundColor: item.color }} />
          </div>
          <span className="w-6 text-right text-xs font-semibold text-slate-700">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

export function StaffDashboardCharts({ charts }: { charts?: DashboardChartsData }) {
  const payments = (charts?.paymentBreakdown ?? []).map((p) => ({ ...statusMeta(p.status), value: p.count, amount: p.amount }));
  const incidents = (charts?.incidentsByStatus ?? []).map((i) => ({ label: statusMeta(i.status).label, value: i.count, color: statusMeta(i.status).color }));
  const types = (charts?.incidentTypes ?? []).map((t, idx) => ({
    label: t.type,
    value: t.count,
    color: ['#14532D', '#166534', '#15803D', '#16A34A', '#22C55E', '#4ADE80', '#65A30D', '#84CC16'][idx % 8],
  }));
  const year = charts?.year ?? new Date().getFullYear();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Monthly collections" description={`Confirmed payments collected in ${year}, compared by month.`}>
        <MonthlyBars data={charts?.monthlyCollections ?? []} ariaLabel={`Monthly collections for ${year}`} valueLabel={`Total collected in ${year}`} />
      </ChartCard>

      <ChartCard title="Payment status overview" description="Current dues by status across all residents.">
        <Donut items={payments.map((p) => ({ label: `${p.label}`, value: p.value, color: p.color }))} />
        <div className="mt-3 grid grid-cols-2 gap-2">
          {payments.map((p) => (
            <div key={p.label} className="rounded-lg bg-brand-50/80 px-2.5 py-2 ring-1 ring-inset ring-brand-100/70">
              <p className="text-[11px] text-brand-700">{p.label}</p>
              <p className="text-xs font-semibold text-brand-900">{formatPeso(p.amount)}</p>
            </div>
          ))}
        </div>
      </ChartCard>

      <ChartCard title="Incident reports by status" description="Track open, investigating, resolved, and rejected reports.">
        <HorizontalBars items={incidents} />
      </ChartCard>

      <ChartCard title="Incident types" description="Most reported incident classifications.">
        {types.length > 0 ? <HorizontalBars items={types} /> : <p className="text-sm text-slate-500">No incident reports yet.</p>}
      </ChartCard>
    </div>
  );
}

export function ResidentDashboardCharts({ charts }: { charts?: DashboardChartsData }) {
  const payments = (charts?.paymentBreakdown ?? []).map((p) => ({ ...statusMeta(p.status), value: p.count, amount: p.amount, status: p.status }));
  const incidents = (charts?.incidentsByStatus ?? []).map((i) => ({ label: statusMeta(i.status).label, value: i.count, color: statusMeta(i.status).color }));
  const year = charts?.year ?? new Date().getFullYear();
  const paidAmount = payments.find((p) => p.status === 'confirmed')?.amount ?? 0;
  const dueAmount = payments.filter((p) => p.status !== 'confirmed').reduce((s, p) => s + p.amount, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="My dues overview" description="Your payment records by current status.">
        <Donut items={payments.map((p) => ({ label: p.label, value: p.value, color: p.color }))} />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-brand-50 px-2.5 py-2">
            <p className="text-[11px] text-brand-700">Total paid</p>
            <p className="text-xs font-semibold text-brand-900">{formatPeso(paidAmount)}</p>
          </div>
            <div className="rounded-lg bg-brand-50/80 px-2.5 py-2 ring-1 ring-inset ring-brand-100/70">
            <p className="text-[11px] text-brand-700">Outstanding</p>
            <p className="text-xs font-semibold text-brand-900">{formatPeso(dueAmount)}</p>
          </div>
        </div>
      </ChartCard>

      <ChartCard title="My payments this year" description={`Confirmed payments you made in ${year}.`}>
        <MonthlyBars data={charts?.monthlyPaid ?? []} ariaLabel={`My monthly payments for ${year}`} valueLabel={`Paid in ${year}`} />
      </ChartCard>

      <ChartCard title="My incident reports" description="Status of incident reports you submitted.">
        {incidents.some((i) => i.value > 0) ? <HorizontalBars items={incidents} /> : <p className="text-sm text-slate-500">No incident reports submitted yet.</p>}
      </ChartCard>

      <ChartCard title="Payment summary" description="A quick breakdown of your dues amounts.">
        <div className="space-y-2">
          {payments.map((p) => (
            <div key={p.label} className="flex items-center justify-between rounded-lg bg-brand-50/70 px-3 py-2 text-xs ring-1 ring-inset ring-brand-100/60">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="text-slate-600">{p.label}</span>
              </div>
              <div className="text-right">
                <span className="font-semibold text-slate-800">{formatPeso(p.amount)}</span>
                <span className="ml-2 text-slate-400">{p.value} item{p.value === 1 ? '' : 's'}</span>
              </div>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}

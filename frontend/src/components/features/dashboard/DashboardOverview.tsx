'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CircleDollarSign,
  Megaphone,
  UsersRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import { formatPeso } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import type { UserRole } from '@shared/roles';
import { ResidentDashboardCharts, StaffDashboardCharts, type DashboardChartsData } from './DashboardCharts';

interface DashboardStats {
  announcements?: number;
  myIncidents?: number;
  pendingPayments?: number;
  pendingVerifications?: number;
  openIncidents?: number;
  activeOfficials?: number;
  totalResidents?: number;
  charts?: DashboardChartsData;
}

const routes: Record<UserRole, { payments: string; incidents: string; users: string; announcements: string }> = {
  resident: { payments: '/resident/payments', incidents: '/resident/incidents', users: '/resident/profile', announcements: '/resident/announcements' },
  hoa_officer: { payments: '/hoa/payments', incidents: '/hoa/incidents', users: '/hoa/users', announcements: '/hoa/announcements' },
  admin: { payments: '/admin/payments', incidents: '/admin/incidents', users: '/admin/users', announcements: '/admin/announcements' },
};

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  emphasis = false,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  href: string;
  emphasis?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group relative min-w-0 overflow-hidden rounded-2xl border bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 sm:p-5 ${emphasis ? 'border-brand-200' : 'border-slate-200/80'}`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${emphasis ? 'bg-brand-500' : 'bg-brand-100 group-hover:bg-brand-400'}`} />
      <div className="flex items-start justify-between gap-2 pl-1.5">
        <div className="min-w-0">
          <p className="text-xs font-medium leading-snug text-slate-500 sm:text-sm">{label}</p>
          <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{value}</p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100 sm:h-10 sm:w-10">
          <Icon size={18} strokeWidth={1.9} />
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 pl-1.5 text-[11px] text-slate-400 sm:text-xs">
        <span className="truncate">{hint}</span>
        <ArrowUpRight size={14} className="shrink-0 text-brand-700 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}

export function DashboardOverview({ role }: { role: UserRole }) {
  const { data: stats, loading, error } = useApi<DashboardStats>('/dashboard');
  const hrefs = routes[role];
  const breakdown = stats?.charts?.paymentBreakdown ?? [];
  const outstanding = breakdown.filter((item) => ['pending', 'overdue', 'rejected'].includes(item.status));
  const outstandingAmount = outstanding.reduce((sum, item) => sum + item.amount, 0);
  const outstandingCount = outstanding.reduce((sum, item) => sum + item.count, 0);
  const confirmed = breakdown.find((item) => item.status === 'confirmed');
  const display = (value: string | number) => loading ? '…' : error ? '—' : value;
  const hint = (value: string) => error ? 'Temporarily unavailable' : value;

  const metrics = role === 'resident'
    ? [
        { label: 'Outstanding dues', value: formatPeso(outstandingAmount), hint: `${outstandingCount} item${outstandingCount === 1 ? '' : 's'} need attention`, icon: Wallet, href: hrefs.payments, emphasis: outstandingCount > 0 },
        { label: 'Paid contributions', value: formatPeso(confirmed?.amount ?? 0), hint: `${confirmed?.count ?? 0} confirmed payment${confirmed?.count === 1 ? '' : 's'}`, icon: CheckCircle2, href: hrefs.payments },
        { label: 'My reports', value: stats?.myIncidents ?? 0, hint: 'Reports submitted by you', icon: AlertTriangle, href: hrefs.incidents },
        { label: 'Community notices', value: stats?.announcements ?? 0, hint: 'Updates from your HOA', icon: Megaphone, href: hrefs.announcements },
      ]
    : [
        { label: 'Resident applications', value: stats?.pendingVerifications ?? 0, hint: 'Waiting for verification', icon: UsersRound, href: hrefs.users, emphasis: Boolean(stats?.pendingVerifications) },
        { label: 'Open incidents', value: stats?.openIncidents ?? 0, hint: 'Pending or under investigation', icon: AlertTriangle, href: hrefs.incidents, emphasis: Boolean(stats?.openIncidents) },
        { label: 'Payments to review', value: stats?.pendingPayments ?? 0, hint: 'Submissions awaiting review', icon: CircleDollarSign, href: hrefs.payments, emphasis: Boolean(stats?.pendingPayments) },
        { label: 'Registered residents', value: stats?.totalResidents ?? 0, hint: `${stats?.activeOfficials ?? 0} active HOA officials`, icon: UsersRound, href: hrefs.users },
      ];

  return (
    <div className="space-y-5 pb-6 sm:space-y-6">
      <section aria-label="Dashboard summary cards" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard
            key={metric.label}
            {...metric}
            value={display(metric.value)}
            hint={hint(metric.hint)}
          />
        ))}
      </section>

      <section aria-label="Dashboard graphs">
        {role === 'resident'
          ? <ResidentDashboardCharts charts={stats?.charts} />
          : <StaffDashboardCharts charts={stats?.charts} />}
      </section>
    </div>
  );
}

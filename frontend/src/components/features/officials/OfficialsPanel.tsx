'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Camera, Users, Plus, Pencil, Trash2, UserMinus, Phone, Mail, CalendarDays, Search } from 'lucide-react';
import { useApi } from '@/lib/useApi';
import { api, post, put, del } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField } from '@/components/ui/Field';
import { Input, Select } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/format';
import { PageHeader } from '@/components/ui/PageHeader';
import { OFFICIAL_POSITIONS, OFFICIAL_YEARS } from '@shared/officials';

interface Official {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  position: string;
  positionOrder: number;
  termFrom?: string | null;
  termTo?: string | null;
  isActive: boolean;
  contactNumber?: string;
  email?: string;
  avatar?: string | null;
}

const EMPTY_FORM = {
  firstName: '',
  middleName: '',
  lastName: '',
  position: '',
  positionOrder: '0',
  contactNumber: '',
  email: '',
  termFrom: '',
  termTo: '',
  avatar: '',
};

export function OfficialsPanel({ canManage = false }: { canManage?: boolean }) {
  const { user } = useAuth();
  const canEdit = user?.role === 'admin';
  const [yearFilter, setYearFilter] = useState<string>(String(OFFICIAL_YEARS[0]));
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');

  const params = new URLSearchParams();
  // Current-year view shows serving officials only; a vacated position is an
  // open seat. Historical year views include the officers who served then.
  if (yearFilter === String(OFFICIAL_YEARS[0]) || yearFilter === 'all') {
    params.set('active', 'true');
  }
  if (yearFilter !== 'all') params.set('year', yearFilter);
  if (query) params.set('search', query);
  const qsStr = params.toString();
  const { data, loading, error, refetch } = useApi<{ officials: Official[] }>(
    `/officials${qsStr ? `?${qsStr}` : ''}`,
    [yearFilter, query]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Official | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [target, setTarget] = useState<Official | null>(null);
  const [vacateTarget, setVacateTarget] = useState<Official | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [vacating, setVacating] = useState(false);

  const officials = data?.officials ?? [];
  // Fixed positions are always listed; an absent officer is shown as vacant.
  const showVacancies = !query && yearFilter !== 'all';
  const byPosition = new Map<string, Official>();
  officials.forEach((official) => {
    if (!byPosition.has(official.position)) byPosition.set(official.position, official);
  });
  const otherOfficials = officials.filter(
    (official) => !(OFFICIAL_POSITIONS as readonly string[]).includes(official.position)
  );

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setPhotoPreview('');
    setModalOpen(true);
  }

  function openEdit(o: Official) {
    setEditing(o);
    setForm({
      firstName: o.firstName,
      middleName: o.middleName || '',
      lastName: o.lastName,
      position: o.position,
      positionOrder: String(o.positionOrder),
      contactNumber: o.contactNumber || '',
      email: o.email || '',
      termFrom: o.termFrom ? o.termFrom.slice(0, 10) : '',
      termTo: o.termTo ? o.termTo.slice(0, 10) : '',
      avatar: o.avatar || '',
    });
    setPhotoFile(null);
    setPhotoPreview(o.avatar || '');
    setModalOpen(true);
  }

  async function uploadPhoto(file: File) {
    const fd = new FormData();
    fd.append('image', file);
    const res = await api.post('/officials/upload', fd, {
      headers: { 'Content-Type': undefined },
    });
    return res.data?.data?.url as string;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName || !form.lastName || !form.position) {
      toast.error('First name, last name and position are required');
      return;
    }
    setSaving(true);
    try {
      let avatar = form.avatar || '';
      if (photoFile) {
        avatar = await uploadPhoto(photoFile);
      }
      const payload = {
        ...form,
        avatar: avatar || null,
        positionOrder: Number(form.positionOrder) || 0,
        termFrom: form.termFrom || null,
        termTo: form.termTo || null,
      };
      if (editing) {
        await put(`/officials/${editing.id}`, payload);
        toast.success('Official updated');
      } else {
        await post('/officials', payload);
        toast.success('Official added');
      }
      setModalOpen(false);
      await refetch();
    } catch (err) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Save failed'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!target) return;
    setDeleting(true);
    try {
      await del(`/officials/${target.id}`);
      toast.success('Official removed');
      setTarget(null);
      await refetch();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(false);
    }
  }

  async function handleVacate() {
    if (!vacateTarget) return;
    setVacating(true);
    try {
      await put(`/officials/${vacateTarget.id}`, { isActive: false });
      toast.success(`${vacateTarget.position} is now vacant`);
      setVacateTarget(null);
      await refetch();
    } catch {
      toast.error('Could not vacate this position');
    } finally {
      setVacating(false);
    }
  }

  function officialCard(o: Official) {
    const name = [o.firstName, o.middleName, o.lastName].filter(Boolean).join(' ');
    return (
      <div
        key={o.id}
        className="group relative flex flex-col rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-900/5 transition hover:shadow-soft animate-slide-up"
      >
        <div className="flex items-center gap-3">
          <Avatar name={name} src={o.avatar?.trim() || undefined} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-snug text-slate-900">
              {name}
              {o.suffix ? `, ${o.suffix}` : ''}
            </p>
            <p className="mt-0.5 truncate text-sm font-medium text-brand-700">{o.position}</p>
          </div>
        </div>

        {(o.termFrom || o.contactNumber || o.email) && (
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-[13px] text-slate-500">
            {o.termFrom && (
              <div className="flex items-start gap-2.5">
                <CalendarDays size={15} className="mt-px shrink-0 text-slate-400" />
                <span className="leading-snug">
                  {formatDate(o.termFrom)} – {o.termTo ? formatDate(o.termTo) : 'Present'}
                </span>
              </div>
            )}
            {o.contactNumber && (
              <div className="flex items-start gap-2.5">
                <Phone size={15} className="mt-px shrink-0 text-slate-400" />
                <span className="leading-snug">{o.contactNumber}</span>
              </div>
            )}
            {o.email && (
              <div className="flex items-start gap-2.5">
                <Mail size={15} className="mt-px shrink-0 text-slate-400" />
                <span className="break-all leading-snug">{o.email}</span>
              </div>
            )}
          </div>
        )}

        {canManage && (
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
            {canEdit && (
              <div className="flex items-center gap-1 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                <button
                  onClick={() => openEdit(o)}
                  title="Edit"
                  aria-label={`Edit ${name}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => setVacateTarget(o)}
                  title="Vacate seat"
                  aria-label={`Vacate ${o.position}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-amber-50 hover:text-amber-700"
                >
                  <UserMinus size={15} />
                </button>
                {canEdit && (
                  <button
                    onClick={() => setTarget(o)}
                    title="Delete"
                    aria-label={`Remove ${name}`}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title={canManage ? 'Officials' : 'HOA Officials'}
        description={canManage ? 'Manage the current Homeowners’ Association officers.' : 'Meet the current Homeowners’ Association officers.'}
        action={(
          <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
            <label className="w-28 shrink-0">
              <span className="sr-only">Filter officials by year</span>
              <Select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Filter officials by year"
                className="h-10 px-2.5 pr-8 text-sm sm:h-11"
              >
                <option value="all">All years</option>
                {OFFICIAL_YEARS.map((year) => (
                  <option key={year} value={String(year)}>{year}</option>
                ))}
              </Select>
            </label>
            {canEdit && (
              <Button
                type="button"
                onClick={openCreate}
                className="h-10 w-10 shrink-0 p-0 sm:h-11 sm:w-auto sm:px-4"
                aria-label="Add official"
                title="Add official"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Add Official</span>
              </Button>
            )}
          </div>
        )}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search.trim());
        }}
        className="relative w-full sm:max-w-sm"
      >
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search officials by name or role"
          className="pl-10"
          aria-label="Search officials by name or position"
        />
      </form>

      {loading ? (
        <div className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-slate-900/5">
          <SkeletonList rows={2} />
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-red-500 shadow-card ring-1 ring-slate-900/5">
          {error}
        </div>
      ) : officials.length === 0 && !showVacancies ? (
        <div className="rounded-2xl bg-white shadow-card ring-1 ring-slate-900/5">
          <EmptyState icon={Users} title="No officials found" description="HOA officers will appear here." />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {showVacancies
            ? OFFICIAL_POSITIONS.map((position) =>
                byPosition.get(position) ? (
                  officialCard(byPosition.get(position)!)
                ) : (
                  <div
                    key={position}
                    className="flex flex-col justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-5 text-center"
                  >
                    <p className="font-semibold text-slate-700">{position}</p>
                    <p className="mt-2 text-sm font-medium text-amber-700">No officer assigned</p>
                    <p className="mt-1 text-xs text-slate-400">The position is currently vacant.</p>
                  </div>
                )
              )
            : officials.map((official) => officialCard(official))}
          {showVacancies && otherOfficials.map((official) => officialCard(official))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Official' : 'Add Official'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-2 ring-white shadow">
              {photoPreview ? (
                <img src={photoPreview} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  <Camera size={24} />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Official photo</p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                  Upload photo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setPhotoFile(file);
                      setPhotoPreview(URL.createObjectURL(file));
                    }}
                  />
                </label>
                {(photoPreview || form.avatar) && (
                  <button
                    type="button"
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview('');
                      setForm({ ...form, avatar: '' });
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="First Name" required>
              <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </FormField>
            <FormField label="Last Name" required>
              <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Middle Name">
              <Input value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} />
            </FormField>
            <FormField label="Position" required>
              <Select
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                required
              >
                <option value="">Select a position</option>
                {OFFICIAL_POSITIONS.map((position) => (
                  <option key={position} value={position}>{position}</option>
                ))}
              </Select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Order">
              <Input
                type="number"
                min="0"
                value={form.positionOrder}
                onChange={(e) => setForm({ ...form, positionOrder: e.target.value })}
              />
            </FormField>
            <FormField label="Term From">
              <Input
                type="date"
                value={form.termFrom}
                onChange={(e) => setForm({ ...form, termFrom: e.target.value })}
              />
            </FormField>
            <FormField label="Term To">
              <Input type="date" value={form.termTo} onChange={(e) => setForm({ ...form, termTo: e.target.value })} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Contact Number">
              <Input
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
              />
            </FormField>
            <FormField label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Add Official'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!vacateTarget}
        onClose={() => setVacateTarget(null)}
        onConfirm={handleVacate}
        loading={vacating}
        compact
        title="Vacate this seat?"
        description={`${vacateTarget?.firstName} ${vacateTarget?.lastName} will leave the current roster, and ${vacateTarget?.position} will show as No officer assigned.`}
        confirmLabel="Vacate seat"
      />

      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove official?"
        description={`${target?.firstName} ${target?.lastName} will be removed from the officials list.`}
        confirmLabel="Remove"
      />
    </div>
  );
}

import { useForm, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Dialog } from '../../components/Dialog';
import { IconClose, IconEye, IconEyeOff, IconPhone, IconPlus, IconSearch, IconWrench } from '../../components/Icons';
import { AppLayout } from '../../layouts/AppLayout';
import { initialsOf } from '../../lib/format';
import type { SharedProps, UserAccount, UserRole, Workshop } from '../../types/ebengkel';

interface UsersIndexProps {
    users: UserAccount[];
    workshops: Workshop[];
}

type RoleFilter = 'all' | 'dprd_admin' | 'bengkel' | 'inactive';

function RoleSegmentedControl({
    value,
    onChange,
    namePrefix,
}: {
    value: UserRole;
    onChange: (next: UserRole) => void;
    namePrefix: string;
}) {
    return (
        <div
            role="radiogroup"
            aria-label="Pilih peran akun"
            className="grid grid-cols-2 gap-1 rounded-[14px] bg-surface-inset p-1"
        >
            {(
                [
                    { id: 'dprd_admin', title: 'Admin DPRD', desc: 'Pantau & master data' },
                    { id: 'bengkel', title: 'PIC Bengkel', desc: 'Input & kerjakan servis' },
                ] as const
            ).map((opt) => {
                const active = value === opt.id;
                return (
                    <button
                        key={`${namePrefix}-${opt.id}`}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(opt.id)}
                        className={`rounded-[10px] px-3 py-2 text-left transition-colors active:scale-[0.98] ${
                            active
                                ? 'bg-surface text-ink shadow-sm ring-1 ring-line'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        <span className="block text-xs font-semibold">{opt.title}</span>
                        <span className="block text-[11px] text-ink-muted">{opt.desc}</span>
                    </button>
                );
            })}
        </div>
    );
}

function PasswordInput({
    id,
    value,
    onChange,
    required,
    placeholder,
}: {
    id: string;
    value: string;
    onChange: (next: string) => void;
    required?: boolean;
    placeholder?: string;
}) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <input
                id={id}
                type={visible ? 'text' : 'password'}
                minLength={8}
                required={required}
                autoComplete="new-password"
                className="field-input pr-12"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
            />
            <button
                type="button"
                onClick={() => setVisible((prev) => !prev)}
                aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink"
            >
                {visible ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
            </button>
        </div>
    );
}

function UserGroupCard({
    heading,
    items,
    currentUserId,
    onEdit,
}: {
    heading: string;
    items: UserAccount[];
    currentUserId?: number;
    onEdit: (user: UserAccount) => void;
}) {
    if (items.length === 0) {
        return null;
    }

    return (
        <section className="space-y-2">
            <h2 className="px-1 text-[15px] font-semibold tracking-[-0.01em] text-ink">
                {heading} <span className="font-mono text-xs font-medium text-ink-muted">({items.length})</span>
            </h2>

            <div className="panel overflow-hidden">
                <ul className="divide-y divide-line">
                    {items.map((u) => {
                        const isSelf = u.id === currentUserId;
                        const isDprd = u.role === 'dprd_admin';
                        return (
                            <li
                                key={u.id}
                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-inset/50 sm:flex-nowrap sm:px-5"
                            >
                                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                    <span
                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${
                                            u.is_active ? (isDprd ? 'bg-brand' : 'bg-plate') : 'bg-ink-muted'
                                        }`}
                                        aria-hidden="true"
                                    >
                                        {initialsOf(u.name)}
                                    </span>

                                    <div className="min-w-0 flex-1 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="truncate text-[15px] font-semibold text-ink">{u.name}</p>
                                            {isSelf && (
                                                <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-[12px] font-semibold text-brand-on-tint">
                                                    Anda
                                                </span>
                                            )}
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                                                    u.is_active ? 'bg-ok-tint text-ok' : 'bg-danger-tint text-danger'
                                                }`}
                                            >
                                                {u.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-ink-muted">
                                            <span className="font-mono text-ink-secondary">@{u.username}</span>
                                            {u.workshop?.nama && (
                                                <span className="inline-flex items-center gap-1 truncate">
                                                    <IconWrench className="h-3.5 w-3.5" />
                                                    {u.workshop.nama}
                                                </span>
                                            )}
                                            {u.phone && (
                                                <span className="inline-flex items-center gap-1 tabular-nums">
                                                    <IconPhone className="h-3.5 w-3.5" />
                                                    {u.phone}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => onEdit(u)}
                                    className="btn-secondary min-h-[38px] shrink-0 px-4 text-[13px]"
                                >
                                    Kelola
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}

export default function UsersIndex({ users, workshops }: UsersIndexProps) {
    const { authUser } = usePage<SharedProps>().props;
    const [q, setQ] = useState('');
    const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
    const [addOpen, setAddOpen] = useState(false);
    const [editing, setEditing] = useState<UserAccount | null>(null);

    const addForm = useForm({
        name: '',
        username: '',
        password: '',
        role: 'bengkel' as UserRole,
        workshop_id: workshops[0] ? String(workshops[0].id) : '',
        phone: '',
    });

    const editForm = useForm({
        name: '',
        username: '',
        role: 'dprd_admin' as UserRole,
        workshop_id: '',
        phone: '',
        is_active: true,
        new_password: '',
    });

    const counts = useMemo(() => {
        let admin = 0;
        let bengkel = 0;
        let inactive = 0;
        for (const u of users) {
            if (u.role === 'dprd_admin') {
                admin += 1;
            } else {
                bengkel += 1;
            }
            if (!u.is_active) {
                inactive += 1;
            }
        }
        return { all: users.length, admin, bengkel, inactive };
    }, [users]);

    const filtered = useMemo(() => {
        const needle = q.trim().toLowerCase();
        return users.filter((u) => {
            if (roleFilter === 'dprd_admin' && u.role !== 'dprd_admin') {
                return false;
            }
            if (roleFilter === 'bengkel' && u.role !== 'bengkel') {
                return false;
            }
            if (roleFilter === 'inactive' && u.is_active) {
                return false;
            }
            if (!needle) {
                return true;
            }
            const hay = `${u.name} ${u.username} ${u.workshop?.nama ?? ''} ${u.phone ?? ''}`.toLowerCase();
            return hay.includes(needle);
        });
    }, [users, q, roleFilter]);

    const adminUsers = filtered.filter((u) => u.role === 'dprd_admin');
    const bengkelUsers = filtered.filter((u) => u.role === 'bengkel');

    function openEdit(u: UserAccount) {
        setEditing(u);
        editForm.clearErrors();
        editForm.setData({
            name: u.name,
            username: u.username,
            role: u.role,
            workshop_id: u.workshop_id ? String(u.workshop_id) : workshops[0] ? String(workshops[0].id) : '',
            phone: u.phone ?? '',
            is_active: u.is_active,
            new_password: '',
        });
    }

    function submitAdd(event: React.FormEvent) {
        event.preventDefault();
        addForm.post('/users', {
            onSuccess: () => {
                setAddOpen(false);
                addForm.reset();
            },
        });
    }

    function submitEdit(event: React.FormEvent) {
        event.preventDefault();
        if (!editing) {
            return;
        }
        editForm.patch(`/users/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    }

    return (
        <AppLayout title="Kelola Akun">
            <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
                        Kelola Akun
                    </h1>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        addForm.clearErrors();
                        setAddOpen(true);
                    }}
                    className="btn-primary w-full rounded-full sm:w-auto"
                >
                    <IconPlus className="h-4 w-4" />
                    Tambah Akun
                </button>
            </header>

            {/* Instant search + calm iOS filter chips... */}
            <section aria-label="Filter daftar akun" className="mb-6 space-y-3">
                <div className="relative">
                    <label htmlFor="user-search" className="sr-only">
                        Cari nama, username, atau bengkel
                    </label>
                    <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                        id="user-search"
                        type="search"
                        className="field-input rounded-full pr-10 pl-10"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Cari nama, username, atau bengkel..."
                    />
                    {q && (
                        <button
                            type="button"
                            onClick={() => setQ('')}
                            aria-label="Hapus pencarian"
                            className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink"
                        >
                            <IconClose className="h-4 w-4" />
                        </button>
                    )}
                </div>

                <div className="ios-scroll-chips flex items-center gap-2 overflow-x-auto pb-0.5">
                    {(
                        [
                            { id: 'all', label: `Semua (${counts.all})` },
                            { id: 'dprd_admin', label: `Admin DPRD (${counts.admin})` },
                            { id: 'bengkel', label: `PIC Bengkel (${counts.bengkel})` },
                            ...(counts.inactive > 0
                                ? [{ id: 'inactive', label: `Nonaktif (${counts.inactive})` }]
                                : []),
                        ] as Array<{ id: RoleFilter; label: string }>
                    ).map((tab) => {
                        const active = roleFilter === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setRoleFilter(tab.id)}
                                aria-pressed={active}
                                className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors active:scale-95 ${
                                    active
                                        ? 'border-brand bg-brand text-white'
                                        : 'border-line bg-surface text-ink-secondary hover:bg-surface-inset hover:text-ink'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </section>

            {filtered.length === 0 ? (
                <div className="panel px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">Tidak ada akun yang cocok.</p>
                    <p className="mt-1 text-xs text-ink-muted">
                        Coba ubah kata kunci pencarian atau reset filter peran.
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setQ('');
                            setRoleFilter('all');
                        }}
                        className="btn-secondary mt-4 rounded-full"
                    >
                        Tampilkan Semua
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    <UserGroupCard
                        heading="Admin DPRD"
                        items={adminUsers}
                        currentUserId={authUser?.id}
                        onEdit={openEdit}
                    />
                    <UserGroupCard
                        heading="PIC Bengkel Rekanan"
                        items={bengkelUsers}
                        currentUserId={authUser?.id}
                        onEdit={openEdit}
                    />
                </div>
            )}

            <Dialog open={addOpen} onClose={() => setAddOpen(false)} title="Tambah Akun Baru">
                <form onSubmit={submitAdd} className="space-y-4">
                    <div>
                        <p className="mb-1.5 text-xs font-medium text-ink-secondary">Peran akses</p>
                        <RoleSegmentedControl
                            namePrefix="add-role"
                            value={addForm.data.role}
                            onChange={(role) => addForm.setData('role', role)}
                        />
                    </div>

                    {addForm.data.role === 'bengkel' && (
                        <div>
                            <label htmlFor="u-add-ws" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Bengkel rekanan
                            </label>
                            <select
                                id="u-add-ws"
                                className="field-input"
                                value={addForm.data.workshop_id}
                                onChange={(e) => addForm.setData('workshop_id', e.target.value)}
                            >
                                {workshops.map((w) => (
                                    <option key={w.id} value={w.id}>
                                        {w.nama}
                                    </option>
                                ))}
                            </select>
                            {addForm.errors.workshop_id && (
                                <p className="mt-1 text-xs text-danger">{addForm.errors.workshop_id}</p>
                            )}
                        </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="u-add-name" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Nama lengkap
                            </label>
                            <input
                                id="u-add-name"
                                type="text"
                                required
                                className="field-input"
                                value={addForm.data.name}
                                onChange={(e) => addForm.setData('name', e.target.value)}
                                placeholder="Nama petugas / PIC"
                            />
                            {addForm.errors.name && <p className="mt-1 text-xs text-danger">{addForm.errors.name}</p>}
                        </div>
                        <div>
                            <label
                                htmlFor="u-add-username"
                                className="mb-1 block text-xs font-medium text-ink-secondary"
                            >
                                Username login
                            </label>
                            <input
                                id="u-add-username"
                                type="text"
                                minLength={3}
                                maxLength={50}
                                autoCapitalize="none"
                                spellCheck={false}
                                required
                                className="field-input font-mono"
                                value={addForm.data.username}
                                onChange={(e) => addForm.setData('username', e.target.value)}
                                placeholder="contoh: bengkel4"
                            />
                            {addForm.errors.username && (
                                <p className="mt-1 text-xs text-danger">{addForm.errors.username}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="u-add-pw" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Kata sandi awal (min 8 karakter)
                            </label>
                            <PasswordInput
                                id="u-add-pw"
                                value={addForm.data.password}
                                onChange={(v) => addForm.setData('password', v)}
                                required
                                placeholder="Minimal 8 karakter"
                            />
                            {addForm.errors.password && (
                                <p className="mt-1 text-xs text-danger">{addForm.errors.password}</p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="u-add-phone" className="mb-1 block text-xs font-medium text-ink-secondary">
                                No. HP / WA (opsional)
                            </label>
                            <input
                                id="u-add-phone"
                                type="tel"
                                className="field-input font-mono"
                                value={addForm.data.phone}
                                onChange={(e) => addForm.setData('phone', e.target.value)}
                                placeholder="08..."
                            />
                            {addForm.errors.phone && <p className="mt-1 text-xs text-danger">{addForm.errors.phone}</p>}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={addForm.processing} className="btn-primary">
                            {addForm.processing ? 'Menyimpan...' : 'Simpan Akun'}
                        </button>
                    </div>
                </form>
            </Dialog>

            <Dialog open={editing !== null} onClose={() => setEditing(null)} title="Kelola Akun Pengguna">
                <form onSubmit={submitEdit} className="space-y-4">
                    <div>
                        <p className="mb-1.5 text-xs font-medium text-ink-secondary">Peran akses</p>
                        <RoleSegmentedControl
                            namePrefix="edit-role"
                            value={editForm.data.role}
                            onChange={(role) => editForm.setData('role', role)}
                        />
                    </div>

                    {editForm.data.role === 'bengkel' && (
                        <div>
                            <label htmlFor="u-edit-ws" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Bengkel rekanan
                            </label>
                            <select
                                id="u-edit-ws"
                                className="field-input"
                                value={editForm.data.workshop_id}
                                onChange={(e) => editForm.setData('workshop_id', e.target.value)}
                            >
                                {workshops.map((w) => (
                                    <option key={w.id} value={w.id}>
                                        {w.nama}
                                    </option>
                                ))}
                            </select>
                            {editForm.errors.workshop_id && (
                                <p className="mt-1 text-xs text-danger">{editForm.errors.workshop_id}</p>
                            )}
                        </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="u-edit-name" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Nama lengkap
                            </label>
                            <input
                                id="u-edit-name"
                                type="text"
                                required
                                className="field-input"
                                value={editForm.data.name}
                                onChange={(e) => editForm.setData('name', e.target.value)}
                            />
                            {editForm.errors.name && <p className="mt-1 text-xs text-danger">{editForm.errors.name}</p>}
                        </div>
                        <div>
                            <label
                                htmlFor="u-edit-username"
                                className="mb-1 block text-xs font-medium text-ink-secondary"
                            >
                                Username login
                            </label>
                            <input
                                id="u-edit-username"
                                type="text"
                                minLength={3}
                                maxLength={50}
                                autoCapitalize="none"
                                spellCheck={false}
                                required
                                className="field-input font-mono"
                                value={editForm.data.username}
                                onChange={(e) => editForm.setData('username', e.target.value)}
                            />
                            {editForm.errors.username && (
                                <p className="mt-1 text-xs text-danger">{editForm.errors.username}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="u-edit-pw" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Reset kata sandi (opsional)
                            </label>
                            <PasswordInput
                                id="u-edit-pw"
                                value={editForm.data.new_password}
                                onChange={(v) => editForm.setData('new_password', v)}
                                placeholder="Kosongkan jika tetap"
                            />
                            {editForm.errors.new_password && (
                                <p className="mt-1 text-xs text-danger">{editForm.errors.new_password}</p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="u-edit-phone" className="mb-1 block text-xs font-medium text-ink-secondary">
                                No. HP / WA (opsional)
                            </label>
                            <input
                                id="u-edit-phone"
                                type="tel"
                                className="field-input font-mono"
                                value={editForm.data.phone}
                                onChange={(e) => editForm.setData('phone', e.target.value)}
                                placeholder="08..."
                            />
                            {editForm.errors.phone && (
                                <p className="mt-1 text-xs text-danger">{editForm.errors.phone}</p>
                            )}
                        </div>
                    </div>

                    {/* iOS-style switch for active status... */}
                    <div className="flex items-center justify-between gap-3 rounded-[14px] bg-surface-inset px-3.5 py-3">
                        <div>
                            <p id="u-edit-active-label" className="text-sm font-medium text-ink">
                                Status akun: {editForm.data.is_active ? 'Aktif' : 'Nonaktif'}
                            </p>
                            <p className="text-xs text-ink-muted">
                                {editForm.data.is_active
                                    ? 'Akun dapat masuk ke E-Bengkel.'
                                    : 'Akun sementara tidak dapat masuk.'}
                            </p>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={editForm.data.is_active}
                            aria-labelledby="u-edit-active-label"
                            onClick={() => editForm.setData('is_active', !editForm.data.is_active)}
                            className={`relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full transition-colors duration-200 ${
                                editForm.data.is_active ? 'bg-[#28a745]' : 'bg-line-strong'
                            }`}
                        >
                            <span
                                className={`inline-block h-[27px] w-[27px] rounded-full bg-white shadow-sm transition-transform duration-200 ease-out ${
                                    editForm.data.is_active ? 'translate-x-[22px]' : 'translate-x-[2px]'
                                }`}
                            />
                        </button>
                    </div>
                    {editForm.errors.is_active && <p className="text-xs text-danger">{editForm.errors.is_active}</p>}

                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={editForm.processing} className="btn-primary">
                            {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </form>
            </Dialog>
        </AppLayout>
    );
}

import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { IconPlus, IconSearch } from '../../components/Icons';
import { PlateBadge } from '../../components/PlateBadge';
import { CategoryBadge, StatusBadge } from '../../components/StatusBadge';
import { AppLayout } from '../../layouts/AppLayout';
import { CATEGORY_LABELS, formatDateTime, formatKm, formatRupiah, STATUS_LABELS } from '../../lib/format';
import type { ServiceCategory, ServiceRequest, ServiceStatus, SharedProps, Workshop } from '../../types/ebengkel';

interface Filters {
    q: string;
    status: ServiceStatus | null;
    kategori: ServiceCategory | null;
    workshop_id: number | null;
    tahun: number;
}

interface IndexProps {
    requests: ServiceRequest[];
    workshops: Workshop[];
    filters: Filters;
    tahun: number;
}

const ALL_STATUSES: ServiceStatus[] = [
    'diajukan',
    'diterima_bengkel',
    'dikerjakan',
    'menunggu_verifikasi',
    'selesai',
    'ditolak',
    'dibatalkan',
];

const ALL_CATEGORIES: ServiceCategory[] = ['ringan', 'sedang', 'berat'];

export default function ServiceRequestsIndex({ requests, workshops, filters, tahun }: IndexProps) {
    const { authUser } = usePage<SharedProps>().props;
    const isDprd = authUser?.role === 'dprd_admin';

    const [q, setQ] = useState(filters.q ?? '');
    const [status, setStatus] = useState<string>(filters.status ?? '');
    const [kategori, setKategori] = useState<string>(filters.kategori ?? '');
    const [workshopId, setWorkshopId] = useState<string>(filters.workshop_id ? String(filters.workshop_id) : '');

    function applyFilter(event?: React.FormEvent) {
        event?.preventDefault();
        router.get(
            '/service-requests',
            {
                q: q.trim() || undefined,
                status: status || undefined,
                kategori: kategori || undefined,
                workshop_id: workshopId || undefined,
                tahun,
            },
            { preserveState: true, preserveScroll: true },
        );
    }

    function resetFilter() {
        setQ('');
        setStatus('');
        setKategori('');
        setWorkshopId('');
        router.get('/service-requests', { tahun });
    }

    const hasActiveFilter = Boolean(filters.q || filters.status || filters.kategori || filters.workshop_id);

    return (
        <AppLayout title="Transaksi Servis" wide>
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Transaksi Servis {tahun}</h1>
                    <p className="mt-1 text-sm text-ink-secondary">
                        <strong className="font-mono tabular-nums">{requests.length}</strong> tiket
                        {isDprd ? ' · pantau' : ''}
                    </p>
                </div>
                {!isDprd && (
                    <Link href="/service-requests/create" className="btn-primary w-full sm:w-auto">
                        <IconPlus className="h-4 w-4" />
                        Input Servis Baru
                    </Link>
                )}
            </div>

            <form onSubmit={applyFilter} className="panel mb-5 grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-5">
                <div className="md:col-span-2 lg:col-span-2">
                    <label htmlFor="filter-q" className="mb-1 block text-xs font-medium text-ink-secondary">
                        Cari nopol, kode tiket, driver, atau keluhan
                    </label>
                    <div className="relative">
                        <IconSearch className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                        <input
                            id="filter-q"
                            type="search"
                            className="field-input pl-9"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Contoh: L 7590 AP atau SRV-2026"
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor="filter-status" className="mb-1 block text-xs font-medium text-ink-secondary">
                        Status
                    </label>
                    <select
                        id="filter-status"
                        className="field-input"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                    >
                        <option value="">Semua status</option>
                        {ALL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {STATUS_LABELS[s]}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="filter-kategori" className="mb-1 block text-xs font-medium text-ink-secondary">
                        Kategori
                    </label>
                    <select
                        id="filter-kategori"
                        className="field-input"
                        value={kategori}
                        onChange={(e) => setKategori(e.target.value)}
                    >
                        <option value="">Semua kategori</option>
                        {ALL_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {CATEGORY_LABELS[c]}
                            </option>
                        ))}
                    </select>
                </div>

                {isDprd ? (
                    <div>
                        <label htmlFor="filter-bengkel" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Bengkel
                        </label>
                        <select
                            id="filter-bengkel"
                            className="field-input"
                            value={workshopId}
                            onChange={(e) => setWorkshopId(e.target.value)}
                        >
                            <option value="">Semua bengkel</option>
                            {workshops.map((w) => (
                                <option key={w.id} value={w.id}>
                                    {w.nama}
                                </option>
                            ))}
                        </select>
                    </div>
                ) : (
                    <div className="flex items-end gap-2">
                        <button type="submit" className="btn-primary flex-1">
                            Terapkan
                        </button>
                        {hasActiveFilter && (
                            <button type="button" onClick={resetFilter} className="btn-secondary">
                                Reset
                            </button>
                        )}
                    </div>
                )}

                {isDprd && (
                    <div className="flex flex-wrap gap-2 md:col-span-2 lg:col-span-5">
                        <button type="submit" className="btn-primary">
                            Terapkan Filter
                        </button>
                        {hasActiveFilter && (
                            <button type="button" onClick={resetFilter} className="btn-secondary">
                                Reset Filter
                            </button>
                        )}
                    </div>
                )}
            </form>

            {requests.length === 0 ? (
                <div className="panel px-5 py-12 text-center">
                    <p className="text-sm font-medium text-ink-muted">
                        {hasActiveFilter ? 'Tidak ada hasil filter.' : 'Belum ada transaksi servis.'}
                    </p>
                    <div className="mt-4 flex justify-center gap-2">
                        {hasActiveFilter ? (
                            <button type="button" onClick={resetFilter} className="btn-secondary">
                                Reset Filter
                            </button>
                        ) : (
                            !isDprd && (
                                <Link href="/service-requests/create" className="btn-primary">
                                    Input Servis Baru
                                </Link>
                            )
                        )}
                    </div>
                </div>
            ) : (
                <>
                    {/* Mobile & tablet cards... */}
                    <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
                        {requests.map((req) => (
                            <li key={req.id} className="perf-row">
                                <Link
                                    href={`/service-requests/${req.id}`}
                                    className="panel block p-4 transition-colors hover:bg-surface-inset"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        {req.vehicle && <PlateBadge nopol={req.vehicle.nopol_utama} size="sm" />}
                                        <StatusBadge status={req.status} />
                                    </div>
                                    <p className="mt-2 font-mono text-[12.5px] text-ink-muted">{req.kode_tiket}</p>
                                    <p className="mt-1.5 line-clamp-2 text-[15px] font-semibold text-ink">
                                        {req.keluhan}
                                    </p>
                                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[13px] text-ink-secondary">
                                        <CategoryBadge category={req.kategori} isDarurat={req.is_darurat} />
                                        <span className="tabular-nums">{formatKm(req.km_servis)}</span>
                                        <span className="font-semibold text-ink tabular-nums">
                                            {formatRupiah(req.total_biaya)}
                                        </span>
                                    </div>
                                    <p className="mt-2 text-[13px] text-ink-muted">
                                        {req.nama_driver} · {formatDateTime(req.tanggal_masuk)}
                                    </p>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    {/* Desktop audit table... */}
                    <div className="panel hidden overflow-x-auto lg:block">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-line bg-surface-inset text-xs font-semibold text-ink-secondary">
                                    <th className="px-4 py-3">Tiket & Kendaraan</th>
                                    <th className="px-4 py-3">Kategori</th>
                                    <th className="px-4 py-3">Driver / Keluhan</th>
                                    <th className="px-4 py-3">Bengkel</th>
                                    <th className="px-4 py-3 text-right">KM</th>
                                    <th className="px-4 py-3 text-right">Biaya Tercatat</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {requests.map((req) => (
                                    <tr key={req.id} className="perf-row transition-colors hover:bg-surface-inset/60">
                                        <td className="px-4 py-3 align-top">
                                            <Link href={`/service-requests/${req.id}`} className="block space-y-1">
                                                {req.vehicle && (
                                                    <PlateBadge nopol={req.vehicle.nopol_utama} size="sm" />
                                                )}
                                                <div className="font-mono text-xs text-brand-on-tint underline-offset-2 hover:underline">
                                                    {req.kode_tiket}
                                                </div>
                                                <div className="text-xs text-ink-muted">
                                                    {formatDateTime(req.tanggal_masuk)}
                                                </div>
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <CategoryBadge category={req.kategori} isDarurat={req.is_darurat} />
                                        </td>
                                        <td className="max-w-[260px] px-4 py-3 align-top">
                                            <div className="text-[13.5px] font-semibold text-ink">
                                                {req.nama_driver}
                                            </div>
                                            <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-secondary">
                                                {req.keluhan}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3 align-top text-[13px] text-ink-secondary">
                                            {req.workshop?.nama ?? '-'}
                                        </td>
                                        <td className="px-4 py-3 text-right align-top text-[13px] text-ink tabular-nums">
                                            {formatKm(req.km_servis)}
                                        </td>
                                        <td className="px-4 py-3 text-right align-top text-[13.5px] font-semibold text-ink tabular-nums">
                                            {formatRupiah(req.total_biaya)}
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <StatusBadge status={req.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </AppLayout>
    );
}

import { Link, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Dialog } from '../../components/Dialog';
import { IconChevronLeft, IconChevronRight, IconClose, IconPlus, IconSearch } from '../../components/Icons';
import { PlateBadge } from '../../components/PlateBadge';
import { QuotaStrip } from '../../components/QuotaStrip';
import { AppLayout } from '../../layouts/AppLayout';
import { formatKm, formatRupiah } from '../../lib/format';
import type { QuotaSnapshot, Vehicle } from '../../types/ebengkel';

interface VehicleRow {
    vehicle: Vehicle;
    quotas: QuotaSnapshot[];
    has_exhausted: boolean;
}

interface Filters {
    q: string;
    tahun: number;
    hanya_menipis: boolean;
}

interface VehiclesIndexProps {
    vehicles: VehicleRow[];
    filters: Filters;
    tahun: number;
}

type QuotaFilter = 'all' | 'low' | 'safe';

const MOBILE_PAGE_SIZE = 10;

function isRowLow(row: VehicleRow): boolean {
    if (row.has_exhausted) {
        return true;
    }
    return row.quotas.some((q) => q.kuota_total > 0 && q.sisa <= 1 && q.kuota_terpakai > 0);
}

function shortTypeLabel(full: string): string {
    return full.replace(/^Kendaraan Dinas\s+/i, '').replace(/\s+DPRD$/i, '');
}

function MiniQuotaChips({ quotas }: { quotas: QuotaSnapshot[] }) {
    const map: Array<{ code: 'R' | 'S' | 'B'; q?: QuotaSnapshot }> = [
        { code: 'R', q: quotas.find((x) => x.kategori === 'ringan') },
        { code: 'S', q: quotas.find((x) => x.kategori === 'sedang') },
        { code: 'B', q: quotas.find((x) => x.kategori === 'berat') },
    ];

    return (
        <div className="flex shrink-0 items-center gap-1">
            {map.map(({ code, q }) => {
                const total = q?.kuota_total ?? 0;
                const rem = q?.sisa ?? 0;
                const exhausted = total > 0 && rem === 0;
                const low = total > 0 && rem === 1 && (q?.kuota_terpakai ?? 0) > 0;
                const tone =
                    total === 0
                        ? 'bg-surface-inset text-ink-muted'
                        : exhausted
                          ? 'bg-danger-tint text-danger'
                          : low
                            ? 'bg-warn-tint text-warn'
                            : 'bg-surface-inset text-ink-secondary';

                return (
                    <span
                        key={code}
                        className={`inline-flex items-center gap-0.5 rounded-[7px] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${tone}`}
                        title={`${code}: sisa ${rem} dari ${total}`}
                    >
                        <span className="font-semibold">{code}</span>
                        <span>
                            {rem}/{total}
                        </span>
                    </span>
                );
            })}
        </div>
    );
}

export default function VehiclesIndex({ vehicles, filters, tahun }: VehiclesIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [quotaFilter, setQuotaFilter] = useState<QuotaFilter>(filters.hanya_menipis ? 'low' : 'all');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [mobilePage, setMobilePage] = useState(1);
    const [showAllMobile, setShowAllMobile] = useState(false);
    const [addOpen, setAddOpen] = useState(false);

    const addForm = useForm({
        no_urut: String(vehicles.length + 1),
        jenis_kendaraan: 'Kendaraan Dinas Operasional',
        merk_tipe: '',
        nopol_utama: '',
        nopol_alternatif: '',
        no_register: '',
        limit_ref_rp: '36940000',
        last_km: '0',
        kuota_ringan: '2',
        kuota_sedang: '1',
        kuota_berat: '1',
    });

    const stats = useMemo(() => {
        let low = 0;
        for (const row of vehicles) {
            if (isRowLow(row)) {
                low += 1;
            }
        }
        return { total: vehicles.length, low, safe: vehicles.length - low };
    }, [vehicles]);

    const vehicleTypes = useMemo(() => {
        const counts = new Map<string, number>();
        for (const row of vehicles) {
            counts.set(row.vehicle.jenis_kendaraan, (counts.get(row.vehicle.jenis_kendaraan) ?? 0) + 1);
        }
        return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    }, [vehicles]);

    const filtered = useMemo(() => {
        const needle = q.trim().toLowerCase();
        return vehicles.filter((row) => {
            if (quotaFilter === 'low' && !isRowLow(row)) {
                return false;
            }
            if (quotaFilter === 'safe' && isRowLow(row)) {
                return false;
            }
            if (typeFilter !== 'all' && row.vehicle.jenis_kendaraan !== typeFilter) {
                return false;
            }
            if (!needle) {
                return true;
            }
            const v = row.vehicle;
            const hay =
                `${v.nopol_utama} ${v.nopol_alternatif ?? ''} ${v.merk_tipe} ${v.jenis_kendaraan} ${v.no_register}`.toLowerCase();
            return hay.includes(needle);
        });
    }, [vehicles, q, quotaFilter, typeFilter]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / MOBILE_PAGE_SIZE));
    const safeMobilePage = Math.min(mobilePage, totalPages);
    const mobileRows = showAllMobile
        ? filtered
        : filtered.slice((safeMobilePage - 1) * MOBILE_PAGE_SIZE, safeMobilePage * MOBILE_PAGE_SIZE);

    function resetFilters() {
        setQ('');
        setQuotaFilter('all');
        setTypeFilter('all');
        setMobilePage(1);
    }

    function selectQuotaFilter(next: QuotaFilter) {
        setQuotaFilter(next);
        setMobilePage(1);
    }

    function selectTypeFilter(next: string) {
        setTypeFilter(next);
        setMobilePage(1);
    }

    function submitAdd(event: React.FormEvent) {
        event.preventDefault();
        addForm.post('/vehicles', {
            onSuccess: () => {
                setAddOpen(false);
                addForm.reset();
            },
        });
    }

    const hasActiveFilter = q.trim().length > 0 || quotaFilter !== 'all' || typeFilter !== 'all';

    return (
        <AppLayout title="Armada & Kuota" wide>
            <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
                        Armada & Kuota {tahun}
                    </h1>
                    <p className="mt-1 text-sm text-ink-secondary">
                        <span className="font-mono text-ink tabular-nums">{filtered.length}</span>/{stats.total} unit ·{' '}
                        <span className="font-mono text-xs text-ink">R</span> Ringan ·{' '}
                        <span className="font-mono text-xs text-ink">S</span> Sedang ·{' '}
                        <span className="font-mono text-xs text-ink">B</span> Berat
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setAddOpen(true)}
                    className="btn-primary w-full rounded-full sm:w-auto"
                >
                    <IconPlus className="h-4 w-4" />
                    Tambah Kendaraan
                </button>
            </header>

            {/* Instant live search + horizontal quick-filter pills to eliminate mobile scroll fatigue... */}
            <section aria-label="Pencarian dan filter armada" className="mb-5 space-y-3">
                <div className="relative">
                    <label htmlFor="veh-q" className="sr-only">
                        Cari nopol, merk, jenis dinas, atau nomor register
                    </label>
                    <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                        id="veh-q"
                        type="search"
                        className="field-input rounded-full pr-10 pl-10"
                        value={q}
                        onChange={(e) => {
                            setQ(e.target.value);
                            setMobilePage(1);
                        }}
                        placeholder="Cari nopol, merk, atau jenis dinas..."
                    />
                    {q && (
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                setMobilePage(1);
                            }}
                            aria-label="Hapus kata kunci"
                            className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink"
                        >
                            <IconClose className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {/* Quota status pills... */}
                <div className="ios-scroll-chips flex items-center gap-2 overflow-x-auto pb-0.5">
                    {(
                        [
                            { id: 'all', label: `Semua (${stats.total})` },
                            { id: 'low', label: `Menipis / Habis (${stats.low})` },
                            { id: 'safe', label: `Aman (${stats.safe})` },
                        ] as Array<{ id: QuotaFilter; label: string }>
                    ).map((tab) => {
                        const active = quotaFilter === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => selectQuotaFilter(tab.id)}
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

                    {vehicleTypes.length > 1 && (
                        <span className="h-5 w-px shrink-0 bg-line-strong" aria-hidden="true" />
                    )}

                    {vehicleTypes.length > 1 &&
                        vehicleTypes.map(([typeName, count]) => {
                            const active = typeFilter === typeName;
                            return (
                                <button
                                    key={typeName}
                                    type="button"
                                    onClick={() => selectTypeFilter(active ? 'all' : typeName)}
                                    aria-pressed={active}
                                    className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors active:scale-95 ${
                                        active
                                            ? 'border-brand-on-tint bg-brand-tint text-brand-on-tint'
                                            : 'border-line bg-surface text-ink-secondary hover:bg-surface-inset hover:text-ink'
                                    }`}
                                >
                                    {shortTypeLabel(typeName)} ({count})
                                </button>
                            );
                        })}
                </div>
            </section>

            {filtered.length === 0 ? (
                <div className="panel px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">Tidak ada kendaraan sesuai filter ini.</p>
                    <p className="mt-1 text-xs text-ink-muted">
                        Ubah kata kunci pencarian atau tampilkan semua unit kembali.
                    </p>
                    {hasActiveFilter && (
                        <button type="button" onClick={resetFilters} className="btn-secondary mt-4 rounded-full">
                            Reset Filter
                        </button>
                    )}
                </div>
            ) : (
                <>
                    {/* Compact grouped iOS list on mobile/tablet so 27 units never cause scroll fatigue... */}
                    <section className="lg:hidden">
                        <div className="panel overflow-hidden">
                            <ul className="divide-y divide-line">
                                {mobileRows.map(({ vehicle, quotas }) => (
                                    <li key={vehicle.id} className="perf-row">
                                        <Link
                                            href={`/vehicles/${vehicle.id}`}
                                            className="flex items-center justify-between gap-2.5 px-3.5 py-3 transition-colors active:bg-surface-inset hover:bg-surface-inset/60"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <PlateBadge nopol={vehicle.nopol_utama} size="sm" />
                                                    <span className="min-w-0 truncate text-sm font-semibold text-ink">
                                                        {vehicle.merk_tipe}
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="truncate text-[11px] text-ink-muted">
                                                        #{vehicle.no_urut} · {shortTypeLabel(vehicle.jenis_kendaraan)} ·{' '}
                                                        <span className="font-mono tabular-nums">
                                                            {formatKm(vehicle.last_km)}
                                                        </span>
                                                    </span>
                                                    <MiniQuotaChips quotas={quotas} />
                                                </div>
                                            </div>
                                            <IconChevronRight className="h-4 w-4 text-ink-muted" />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {filtered.length > MOBILE_PAGE_SIZE && (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                                {!showAllMobile ? (
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            disabled={safeMobilePage <= 1}
                                            onClick={() => setMobilePage((p) => Math.max(1, p - 1))}
                                            aria-label="Halaman sebelumnya"
                                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink disabled:opacity-40"
                                        >
                                            <IconChevronLeft className="h-4 w-4" />
                                        </button>
                                        <span className="px-2 font-mono text-xs text-ink-secondary tabular-nums">
                                            {safeMobilePage}/{totalPages}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={safeMobilePage >= totalPages}
                                            onClick={() => setMobilePage((p) => Math.min(totalPages, p + 1))}
                                            aria-label="Halaman berikutnya"
                                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink disabled:opacity-40"
                                        >
                                            <IconChevronRight className="h-4 w-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <span className="text-xs text-ink-muted">
                                        Semua {filtered.length} unit ditampilkan
                                    </span>
                                )}

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAllMobile((prev) => !prev);
                                        setMobilePage(1);
                                    }}
                                    className="inline-flex min-h-[38px] items-center rounded-full border border-line bg-surface px-3.5 text-xs font-semibold text-brand-on-tint hover:bg-brand-tint"
                                >
                                    {showAllMobile ? 'Ringkas (10/hal)' : `Lihat semua (${filtered.length})`}
                                </button>
                            </div>
                        )}
                    </section>

                    {/* Desktop full matrix table... */}
                    <div className="panel hidden overflow-x-auto lg:block">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-line bg-surface-inset text-xs font-semibold text-ink-secondary">
                                    <th className="px-4 py-3">No</th>
                                    <th className="px-4 py-3">Plat & Merk</th>
                                    <th className="px-4 py-3">Peruntukan</th>
                                    <th className="px-4 py-3">Sisa Kuota ({tahun})</th>
                                    <th className="px-4 py-3 text-right">KM Terakhir</th>
                                    <th className="px-4 py-3 text-right">Ref. Pagu/Thn</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {filtered.map(({ vehicle, quotas }) => {
                                    const r = quotas.find((x) => x.kategori === 'ringan');
                                    const s = quotas.find((x) => x.kategori === 'sedang');
                                    const b = quotas.find((x) => x.kategori === 'berat');
                                    return (
                                        <tr
                                            key={vehicle.id}
                                            className="perf-row transition-colors hover:bg-surface-inset/60"
                                        >
                                            <td className="px-4 py-3 font-mono text-xs text-ink-muted tabular-nums">
                                                {vehicle.no_urut}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Link href={`/vehicles/${vehicle.id}`} className="block space-y-1">
                                                    <PlateBadge
                                                        nopol={vehicle.nopol_utama}
                                                        altNopol={vehicle.nopol_alternatif}
                                                        size="sm"
                                                    />
                                                    <span className="block text-sm font-semibold text-ink hover:text-brand-on-tint">
                                                        {vehicle.merk_tipe}
                                                    </span>
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-ink-secondary">
                                                <div>{vehicle.jenis_kendaraan}</div>
                                                <div className="font-mono text-[11px] text-ink-muted">
                                                    {vehicle.no_register}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <QuotaStrip
                                                    ringanTotal={r?.kuota_total ?? 0}
                                                    ringanUsed={r?.kuota_terpakai ?? 0}
                                                    sedangTotal={s?.kuota_total ?? 0}
                                                    sedangUsed={s?.kuota_terpakai ?? 0}
                                                    beratTotal={b?.kuota_total ?? 0}
                                                    beratUsed={b?.kuota_terpakai ?? 0}
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono text-xs text-ink tabular-nums">
                                                {formatKm(vehicle.last_km)}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono text-xs text-ink-muted tabular-nums">
                                                {formatRupiah(vehicle.limit_ref_rp)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            <Dialog open={addOpen} onClose={() => setAddOpen(false)} title="Tambah Kendaraan Dinas">
                <form onSubmit={submitAdd} className="space-y-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="add-no" className="mb-1 block text-xs font-medium text-ink-secondary">
                                No. urut RKBMD
                            </label>
                            <input
                                id="add-no"
                                type="number"
                                min={1}
                                required
                                className="field-input font-mono tabular-nums"
                                value={addForm.data.no_urut}
                                onChange={(e) => addForm.setData('no_urut', e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="add-nopol" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Nomor polisi utama
                            </label>
                            <input
                                id="add-nopol"
                                type="text"
                                required
                                className="field-input font-mono uppercase"
                                value={addForm.data.nopol_utama}
                                onChange={(e) => addForm.setData('nopol_utama', e.target.value)}
                                placeholder="L 1234 AP"
                            />
                            {addForm.errors.nopol_utama && (
                                <p className="mt-1 text-xs text-danger">{addForm.errors.nopol_utama}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="add-merk" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Merk / tipe
                            </label>
                            <input
                                id="add-merk"
                                type="text"
                                required
                                className="field-input"
                                value={addForm.data.merk_tipe}
                                onChange={(e) => addForm.setData('merk_tipe', e.target.value)}
                                placeholder="Innova Zenix"
                            />
                        </div>
                        <div>
                            <label htmlFor="add-alt" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Plat alternatif (opsional)
                            </label>
                            <input
                                id="add-alt"
                                type="text"
                                className="field-input font-mono uppercase"
                                value={addForm.data.nopol_alternatif}
                                onChange={(e) => addForm.setData('nopol_alternatif', e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="add-jenis" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Peruntukan / jenis kendaraan
                        </label>
                        <input
                            id="add-jenis"
                            type="text"
                            required
                            className="field-input"
                            value={addForm.data.jenis_kendaraan}
                            onChange={(e) => addForm.setData('jenis_kendaraan', e.target.value)}
                        />
                    </div>

                    <div>
                        <label htmlFor="add-reg" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Nomor register RKBMD
                        </label>
                        <input
                            id="add-reg"
                            type="text"
                            required
                            className="field-input font-mono"
                            value={addForm.data.no_register}
                            onChange={(e) => addForm.setData('no_register', e.target.value)}
                        />
                        {addForm.errors.no_register && (
                            <p className="mt-1 text-xs text-danger">{addForm.errors.no_register}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                        <div>
                            <label htmlFor="add-r" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Kuota Ringan
                            </label>
                            <input
                                id="add-r"
                                type="number"
                                min={0}
                                className="field-input font-mono tabular-nums"
                                value={addForm.data.kuota_ringan}
                                onChange={(e) => addForm.setData('kuota_ringan', e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="add-s" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Kuota Sedang
                            </label>
                            <input
                                id="add-s"
                                type="number"
                                min={0}
                                className="field-input font-mono tabular-nums"
                                value={addForm.data.kuota_sedang}
                                onChange={(e) => addForm.setData('kuota_sedang', e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="add-b" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Kuota Berat
                            </label>
                            <input
                                id="add-b"
                                type="number"
                                min={0}
                                className="field-input font-mono tabular-nums"
                                value={addForm.data.kuota_berat}
                                onChange={(e) => addForm.setData('kuota_berat', e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={addForm.processing} className="btn-primary">
                            {addForm.processing ? 'Menyimpan...' : 'Simpan Kendaraan'}
                        </button>
                    </div>
                </form>
            </Dialog>
        </AppLayout>
    );
}

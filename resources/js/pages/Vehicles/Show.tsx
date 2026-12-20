import { Link, useForm } from '@inertiajs/react';
import { IconBack } from '../../components/Icons';
import { PlateBadge } from '../../components/PlateBadge';
import { CategoryBadge, StatusBadge } from '../../components/StatusBadge';
import { AppLayout } from '../../layouts/AppLayout';
import { CATEGORY_LABELS, formatDateTime, formatKm, formatRupiah } from '../../lib/format';
import type { ServiceCategory, ServiceRequest, Vehicle, VehicleQuota } from '../../types/ebengkel';

interface VehiclesShowProps {
    vehicle: Vehicle;
    quotas: VehicleQuota[];
    requests: ServiceRequest[];
    tahun: number;
}

export default function VehiclesShow({ vehicle, quotas, requests, tahun }: VehiclesShowProps) {
    const editForm = useForm({
        jenis_kendaraan: vehicle.jenis_kendaraan,
        merk_tipe: vehicle.merk_tipe,
        nopol_alternatif: vehicle.nopol_alternatif ?? '',
        limit_ref_rp: String(vehicle.limit_ref_rp),
        last_km: String(vehicle.last_km),
        is_active: vehicle.is_active,
    });

    function saveVehicle(event: React.FormEvent) {
        event.preventDefault();
        editForm.patch(`/vehicles/${vehicle.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout title={vehicle.nopol_utama}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <Link
                        href="/vehicles"
                        className="mb-2 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-on-tint"
                    >
                        <IconBack className="h-4 w-4" />
                        Kembali ke Kendaraan & Kuota
                    </Link>
                    <div className="flex flex-wrap items-center gap-3">
                        <PlateBadge nopol={vehicle.nopol_utama} altNopol={vehicle.nopol_alternatif} size="lg" />
                        <h1 className="text-2xl font-bold text-ink">{vehicle.merk_tipe}</h1>
                    </div>
                    <p className="mt-1 text-sm text-ink-secondary">
                        {vehicle.jenis_kendaraan} | Register:{' '}
                        <span className="font-mono text-xs">{vehicle.no_register}</span>
                    </p>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                <section className="panel space-y-4 p-5">
                    <h2 className="text-base font-semibold text-ink">Kuota Servis Tahun {tahun}</h2>
                    <div className="space-y-3">
                        {(['ringan', 'sedang', 'berat'] as ServiceCategory[]).map((cat) => {
                            const existing = quotas.find((q) => q.kategori === cat);
                            return (
                                <QuotaEditorRow
                                    key={cat}
                                    vehicleId={vehicle.id}
                                    tahun={tahun}
                                    kategori={cat}
                                    total={existing?.kuota_total ?? 0}
                                    used={existing?.kuota_terpakai ?? 0}
                                    hargaRef={existing?.satuan_harga_ref ?? 0}
                                />
                            );
                        })}
                    </div>
                </section>

                <section className="panel p-5">
                    <h2 className="mb-4 text-base font-semibold text-ink">Edit Identitas Kendaraan</h2>
                    <form onSubmit={saveVehicle} className="space-y-3">
                        <div>
                            <label htmlFor="v-merk" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Merk / tipe
                            </label>
                            <input
                                id="v-merk"
                                type="text"
                                required
                                className="field-input"
                                value={editForm.data.merk_tipe}
                                onChange={(e) => editForm.setData('merk_tipe', e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="v-jenis" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Jenis / peruntukan
                            </label>
                            <input
                                id="v-jenis"
                                type="text"
                                required
                                className="field-input"
                                value={editForm.data.jenis_kendaraan}
                                onChange={(e) => editForm.setData('jenis_kendaraan', e.target.value)}
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label htmlFor="v-alt" className="mb-1 block text-xs font-medium text-ink-secondary">
                                    Plat alternatif
                                </label>
                                <input
                                    id="v-alt"
                                    type="text"
                                    className="field-input font-mono uppercase"
                                    value={editForm.data.nopol_alternatif}
                                    onChange={(e) => editForm.setData('nopol_alternatif', e.target.value)}
                                />
                            </div>
                            <div>
                                <label htmlFor="v-km" className="mb-1 block text-xs font-medium text-ink-secondary">
                                    KM terakhir
                                </label>
                                <input
                                    id="v-km"
                                    type="number"
                                    min={0}
                                    className="field-input font-mono tabular-nums"
                                    value={editForm.data.last_km}
                                    onChange={(e) => editForm.setData('last_km', e.target.value)}
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="v-limit" className="mb-1 block text-xs font-medium text-ink-secondary">
                                Referensi limit anggaran/tahun (Rp, informasi saja)
                            </label>
                            <input
                                id="v-limit"
                                type="number"
                                min={0}
                                className="field-input font-mono tabular-nums"
                                value={editForm.data.limit_ref_rp}
                                onChange={(e) => editForm.setData('limit_ref_rp', e.target.value)}
                            />
                        </div>
                        <label htmlFor="v-active" className="flex items-center gap-2 text-sm text-ink-secondary">
                            <input
                                id="v-active"
                                type="checkbox"
                                checked={editForm.data.is_active}
                                onChange={(e) => editForm.setData('is_active', e.target.checked)}
                                className="h-5 w-5 accent-brand"
                            />
                            Kendaraan aktif (bisa diajukan servis)
                        </label>
                        <button type="submit" disabled={editForm.processing} className="btn-primary w-full">
                            {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </form>
                </section>
            </div>

            <section className="panel mt-6 overflow-hidden">
                <div className="border-b border-line px-5 py-3.5">
                    <h2 className="text-base font-semibold text-ink">Riwayat Servis Unit ({requests.length})</h2>
                </div>
                {requests.length === 0 ? (
                    <p className="px-5 py-8 text-sm text-ink-muted">
                        Belum ada transaksi servis yang tercatat untuk kendaraan ini.
                    </p>
                ) : (
                    <ul className="divide-y divide-line">
                        {requests.map((r) => (
                            <li key={r.id}>
                                <Link
                                    href={`/service-requests/${r.id}`}
                                    className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-surface-inset/60 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-semibold text-brand-on-tint">
                                                {r.kode_tiket}
                                            </span>
                                            <CategoryBadge category={r.kategori} isDarurat={r.is_darurat} />
                                            <StatusBadge status={r.status} />
                                        </div>
                                        <p className="text-sm text-ink">{r.keluhan}</p>
                                        <p className="text-xs text-ink-muted">
                                            {r.workshop?.nama ?? '-'} | Driver: {r.nama_driver} |{' '}
                                            {formatKm(r.km_servis)} | {formatDateTime(r.tanggal_masuk)}
                                        </p>
                                    </div>
                                    <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                                        {formatRupiah(r.total_biaya)}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </AppLayout>
    );
}

function QuotaEditorRow({
    vehicleId,
    tahun,
    kategori,
    total,
    used,
    hargaRef,
}: {
    vehicleId: number;
    tahun: number;
    kategori: ServiceCategory;
    total: number;
    used: number;
    hargaRef: number;
}) {
    const form = useForm({
        tahun,
        kategori,
        kuota_total: String(total),
        satuan_harga_ref: String(hargaRef),
    });

    function save(event: React.FormEvent) {
        event.preventDefault();
        form.put(`/vehicles/${vehicleId}/quotas`, { preserveScroll: true });
    }

    const sisa = Math.max(0, total - used);

    return (
        <form
            onSubmit={save}
            className="grid gap-3 rounded-[14px] border border-line bg-surface-inset p-3.5 sm:grid-cols-[1fr_90px_140px_auto]"
        >
            <div>
                <p className="text-sm font-semibold text-ink">{CATEGORY_LABELS[kategori]}</p>
                <p className="font-mono text-xs text-ink-muted tabular-nums">
                    Terpakai {used} | Sisa {sisa}/{total}
                </p>
                {form.errors.kuota_total && (
                    <p className="mt-1 text-xs font-medium text-danger">{form.errors.kuota_total}</p>
                )}
            </div>
            <div>
                <label
                    htmlFor={`q-total-${kategori}`}
                    className="mb-1 block text-[11px] font-medium text-ink-secondary"
                >
                    Total kali
                </label>
                <input
                    id={`q-total-${kategori}`}
                    type="number"
                    min={used}
                    max={50}
                    className="field-input bg-surface font-mono tabular-nums"
                    value={form.data.kuota_total}
                    onChange={(e) => form.setData('kuota_total', e.target.value)}
                />
            </div>
            <div>
                <label htmlFor={`q-ref-${kategori}`} className="mb-1 block text-[11px] font-medium text-ink-secondary">
                    Ref. harga (Rp)
                </label>
                <input
                    id={`q-ref-${kategori}`}
                    type="number"
                    min={0}
                    className="field-input bg-surface font-mono tabular-nums"
                    value={form.data.satuan_harga_ref}
                    onChange={(e) => form.setData('satuan_harga_ref', e.target.value)}
                />
            </div>
            <div className="flex items-end">
                <button type="submit" disabled={form.processing} className="btn-secondary w-full sm:w-auto">
                    Simpan
                </button>
            </div>
        </form>
    );
}

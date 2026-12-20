import { Link, useForm } from '@inertiajs/react';
import { IconAlert, IconBack, IconCheck } from '../../components/Icons';
import { PlateBadge } from '../../components/PlateBadge';
import { QuotaStrip } from '../../components/QuotaStrip';
import { AppLayout } from '../../layouts/AppLayout';
import { CATEGORY_LABELS, formatKm } from '../../lib/format';
import type { ServiceCategory, Workshop } from '../../types/ebengkel';

interface VehicleChoice {
    id: number;
    no_urut: number;
    nopol_utama: string;
    nopol_alternatif: string | null;
    merk_tipe: string;
    jenis_kendaraan: string;
    last_km: number;
    ringan_total: number;
    ringan_terpakai: number;
    sedang_total: number;
    sedang_terpakai: number;
    berat_total: number;
    berat_terpakai: number;
}

interface CreateProps {
    vehicles: VehicleChoice[];
    workshop: Workshop;
    tahun: number;
}

export default function ServiceRequestsCreate({ vehicles, workshop, tahun }: CreateProps) {
    const initialVehicle = vehicles[0];
    const form = useForm({
        vehicle_id: initialVehicle ? String(initialVehicle.id) : '',
        tahun_anggaran: String(tahun),
        nama_driver: '',
        km_servis: initialVehicle ? String(initialVehicle.last_km) : '0',
        alasan_km_turun: '',
        keluhan: '',
        is_darurat: false,
        kategori: 'ringan' as ServiceCategory,
        override_duplikat: false,
        estimasi_waktu: '',
        catatan_bengkel: '',
    });

    const selectedVehicle = vehicles.find((v) => String(v.id) === form.data.vehicle_id);
    const effectiveCategory: ServiceCategory = form.data.is_darurat ? 'berat' : form.data.kategori;

    const quotaPair = selectedVehicle
        ? effectiveCategory === 'ringan'
            ? { total: selectedVehicle.ringan_total, used: selectedVehicle.ringan_terpakai }
            : effectiveCategory === 'sedang'
              ? { total: selectedVehicle.sedang_total, used: selectedVehicle.sedang_terpakai }
              : { total: selectedVehicle.berat_total, used: selectedVehicle.berat_terpakai }
        : { total: 0, used: 0 };

    const quotaRemaining = Math.max(0, quotaPair.total - quotaPair.used);
    const isQuotaBlocked = Boolean(selectedVehicle) && quotaRemaining === 0;
    const kmNumber = Number(form.data.km_servis || 0);
    const kmLower = Boolean(selectedVehicle) && kmNumber < (selectedVehicle?.last_km ?? 0);

    function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        form.post('/service-requests');
    }

    return (
        <AppLayout title="Ajukan Servis Baru">
            <div className="mb-5">
                <Link
                    href="/service-requests"
                    className="mb-3 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-on-tint"
                >
                    <IconBack className="h-4 w-4" />
                    Kembali ke daftar transaksi
                </Link>
                <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Ajukan Servis Kendaraan</h1>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
                <div className="space-y-5">
                    <section className="panel space-y-4 p-5">
                        <h2 className="text-base font-semibold text-ink">1. Kendaraan & Bengkel</h2>

                        <div>
                            <label htmlFor="vehicle_id" className="mb-1.5 block text-sm font-medium text-ink">
                                Kendaraan dinas
                            </label>
                            <select
                                id="vehicle_id"
                                className="field-input"
                                value={form.data.vehicle_id}
                                onChange={(e) => {
                                    const nextId = e.target.value;
                                    const v = vehicles.find((item) => String(item.id) === nextId);
                                    form.setData((prev) => ({
                                        ...prev,
                                        vehicle_id: nextId,
                                        km_servis: v ? String(v.last_km) : prev.km_servis,
                                    }));
                                }}
                                required
                            >
                                {vehicles.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        #{v.no_urut} {v.nopol_utama} - {v.merk_tipe} ({v.jenis_kendaraan})
                                    </option>
                                ))}
                            </select>
                            {form.errors.vehicle_id && (
                                <p className="mt-1.5 text-xs font-medium text-danger">{form.errors.vehicle_id}</p>
                            )}
                        </div>

                        <div>
                            <p className="mb-1.5 text-sm font-medium text-ink">Bengkel pelaksana</p>
                            <div className="rounded-[12px] border border-line bg-surface-inset px-3.5 py-2.5">
                                <p className="text-sm font-semibold text-ink">{workshop.nama}</p>
                                {workshop.alamat && <p className="mt-0.5 text-xs text-ink-muted">{workshop.alamat}</p>}
                            </div>
                        </div>
                    </section>

                    <section className="panel space-y-4 p-5">
                        <h2 className="text-base font-semibold text-ink">2. Kategori & Detail Keluhan</h2>

                        <label
                            htmlFor="is_darurat"
                            className="flex items-start gap-3 rounded-[14px] border border-danger/30 bg-danger-tint p-3.5"
                        >
                            <input
                                id="is_darurat"
                                type="checkbox"
                                checked={form.data.is_darurat}
                                onChange={(e) => form.setData('is_darurat', e.target.checked)}
                                className="mt-0.5 h-5 w-5 accent-danger"
                            />
                            <span className="text-sm">
                                <span className="block font-semibold text-danger">Servis Darurat</span>
                                <span className="block text-xs text-ink-secondary">Otomatis memakai kuota Berat.</span>
                            </span>
                        </label>

                        <fieldset disabled={form.data.is_darurat}>
                            <legend className="mb-1.5 text-sm font-medium text-ink">Kategori servis</legend>
                            <div className="grid gap-2.5 sm:grid-cols-3">
                                {(['ringan', 'sedang', 'berat'] as ServiceCategory[]).map((cat) => {
                                    const active = effectiveCategory === cat;
                                    const pair = selectedVehicle
                                        ? cat === 'ringan'
                                            ? { t: selectedVehicle.ringan_total, u: selectedVehicle.ringan_terpakai }
                                            : cat === 'sedang'
                                              ? { t: selectedVehicle.sedang_total, u: selectedVehicle.sedang_terpakai }
                                              : { t: selectedVehicle.berat_total, u: selectedVehicle.berat_terpakai }
                                        : { t: 0, u: 0 };
                                    const rem = Math.max(0, pair.t - pair.u);

                                    return (
                                        <label
                                            key={cat}
                                            className={`flex min-h-[56px] flex-col justify-center rounded-[12px] border p-3 text-sm transition-colors ${
                                                active
                                                    ? 'border-brand-on-tint bg-brand-tint text-brand-on-tint'
                                                    : 'border-line-strong bg-surface text-ink hover:bg-surface-inset'
                                            } ${form.data.is_darurat ? 'opacity-65' : ''}`}
                                        >
                                            <span className="flex items-center gap-2 font-semibold">
                                                <input
                                                    type="radio"
                                                    name="kategori"
                                                    value={cat}
                                                    checked={effectiveCategory === cat}
                                                    onChange={() => form.setData('kategori', cat)}
                                                    className="accent-brand"
                                                />
                                                {CATEGORY_LABELS[cat]}
                                            </span>
                                            <span className="mt-1 pl-5 font-mono text-xs tabular-nums">
                                                Sisa {rem}/{pair.t}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                            {form.errors.kategori && (
                                <p className="mt-1.5 text-xs font-medium text-danger">{form.errors.kategori}</p>
                            )}
                        </fieldset>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="nama_driver" className="mb-1.5 block text-sm font-medium text-ink">
                                    Nama lengkap pengemudi
                                </label>
                                <input
                                    id="nama_driver"
                                    type="text"
                                    required
                                    className="field-input"
                                    value={form.data.nama_driver}
                                    onChange={(e) => form.setData('nama_driver', e.target.value)}
                                    placeholder="Nama pengemudi yang menyerahkan unit"
                                />
                                {form.errors.nama_driver && (
                                    <p className="mt-1 text-xs font-medium text-danger">{form.errors.nama_driver}</p>
                                )}
                            </div>
                            <div>
                                <label htmlFor="km_servis" className="mb-1.5 block text-sm font-medium text-ink">
                                    Odometer / KM saat ini
                                </label>
                                <input
                                    id="km_servis"
                                    type="number"
                                    min={0}
                                    required
                                    className="field-input font-mono tabular-nums"
                                    value={form.data.km_servis}
                                    onChange={(e) => form.setData('km_servis', e.target.value)}
                                />
                                {form.errors.km_servis && (
                                    <p className="mt-1 text-xs font-medium text-danger">{form.errors.km_servis}</p>
                                )}
                            </div>
                        </div>

                        {kmLower && (
                            <div className="rounded-[14px] border border-warn/40 bg-warn-tint p-3.5">
                                <label htmlFor="alasan_km_turun" className="mb-1 block text-xs font-semibold text-warn">
                                    KM lebih rendah dari catatan terakhir ({formatKm(selectedVehicle?.last_km ?? 0)}).
                                    Wajib isi alasan:
                                </label>
                                <textarea
                                    id="alasan_km_turun"
                                    rows={2}
                                    required
                                    className="field-input bg-surface"
                                    value={form.data.alasan_km_turun}
                                    onChange={(e) => form.setData('alasan_km_turun', e.target.value)}
                                    placeholder="Contoh: penggantian panel speedometer atau koreksi input sebelumnya"
                                />
                                {form.errors.alasan_km_turun && (
                                    <p className="mt-1 text-xs font-medium text-danger">
                                        {form.errors.alasan_km_turun}
                                    </p>
                                )}
                            </div>
                        )}

                        <div>
                            <label htmlFor="keluhan" className="mb-1.5 block text-sm font-medium text-ink">
                                Kerusakan / keluhan
                            </label>
                            <textarea
                                id="keluhan"
                                rows={4}
                                required
                                className="field-input"
                                value={form.data.keluhan}
                                onChange={(e) => form.setData('keluhan', e.target.value)}
                                placeholder="Tuliskan keluhan kendaraan secara spesifik agar bengkel mudah memeriksa"
                            />
                            {form.errors.keluhan && (
                                <p className="mt-1 text-xs font-medium text-danger">{form.errors.keluhan}</p>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="estimasi_waktu" className="mb-1.5 block text-sm font-medium text-ink">
                                    Estimasi awal (opsional)
                                </label>
                                <input
                                    id="estimasi_waktu"
                                    type="text"
                                    className="field-input"
                                    value={form.data.estimasi_waktu}
                                    onChange={(e) => form.setData('estimasi_waktu', e.target.value)}
                                    placeholder="Contoh: 2 hari kerja"
                                />
                            </div>
                            <div>
                                <label htmlFor="catatan_bengkel" className="mb-1.5 block text-sm font-medium text-ink">
                                    Catatan bengkel (opsional)
                                </label>
                                <input
                                    id="catatan_bengkel"
                                    type="text"
                                    className="field-input"
                                    value={form.data.catatan_bengkel}
                                    onChange={(e) => form.setData('catatan_bengkel', e.target.value)}
                                    placeholder="Catatan kondisi awal unit saat masuk"
                                />
                            </div>
                        </div>

                        <label
                            htmlFor="override_duplikat"
                            className="flex items-start gap-2.5 text-xs text-ink-secondary"
                        >
                            <input
                                id="override_duplikat"
                                type="checkbox"
                                checked={form.data.override_duplikat}
                                onChange={(e) => form.setData('override_duplikat', e.target.checked)}
                                className="mt-0.5 h-4 w-4 accent-brand"
                            />
                            <span>
                                Izinkan tiket baru jika kendaraan masih punya tiket aktif di kategori yang sama.
                            </span>
                        </label>
                    </section>
                </div>

                {/* Sticky quota summary sidebar... */}
                <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
                    {selectedVehicle && (
                        <section className="panel space-y-4 p-5">
                            <div>
                                <p className="text-xs font-medium text-ink-muted">Ringkasan Unit Dipilih</p>
                                <div className="mt-2">
                                    <PlateBadge
                                        nopol={selectedVehicle.nopol_utama}
                                        altNopol={selectedVehicle.nopol_alternatif}
                                        size="lg"
                                    />
                                </div>
                                <p className="mt-2 text-sm font-semibold text-ink">{selectedVehicle.merk_tipe}</p>
                                <p className="text-xs text-ink-secondary">{selectedVehicle.jenis_kendaraan}</p>
                                <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
                                    KM terakhir: {formatKm(selectedVehicle.last_km)}
                                </p>
                            </div>

                            <div className="border-t border-line pt-4">
                                <p className="mb-2 text-xs font-medium text-ink-secondary">Sisa Kuota Tahun {tahun}</p>
                                <QuotaStrip
                                    ringanTotal={selectedVehicle.ringan_total}
                                    ringanUsed={selectedVehicle.ringan_terpakai}
                                    sedangTotal={selectedVehicle.sedang_total}
                                    sedangUsed={selectedVehicle.sedang_terpakai}
                                    beratTotal={selectedVehicle.berat_total}
                                    beratUsed={selectedVehicle.berat_terpakai}
                                />
                            </div>

                            {isQuotaBlocked ? (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2 rounded-[14px] bg-danger-tint p-3 text-xs font-medium text-danger"
                                >
                                    <IconAlert className="mt-0.5 h-4 w-4" />
                                    <span>
                                        {quotaPair.total === 0
                                            ? `Kuota ${CATEGORY_LABELS[effectiveCategory]} tidak tersedia.`
                                            : `Kuota ${CATEGORY_LABELS[effectiveCategory]} habis (${quotaPair.used}/${quotaPair.total}).`}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex items-start gap-2 rounded-[14px] bg-ok-tint p-3 text-xs font-medium text-ok">
                                    <IconCheck className="mt-0.5 h-4 w-4" />
                                    <span>
                                        Kuota {CATEGORY_LABELS[effectiveCategory]} tersedia ({quotaRemaining} sisa).
                                    </span>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={form.processing || isQuotaBlocked}
                                className="btn-primary w-full"
                            >
                                {form.processing ? 'Mengunci kuota...' : 'Kirim Pengajuan & Kunci Kuota'}
                            </button>
                        </section>
                    )}
                </aside>
            </form>
        </AppLayout>
    );
}

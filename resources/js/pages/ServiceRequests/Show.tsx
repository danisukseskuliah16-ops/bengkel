import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Dialog } from '../../components/Dialog';
import { EvidenceUploader } from '../../components/EvidenceUploader';
import { IconAlert, IconBack, IconCheck, IconDownload, IconFilePdf, IconPen, IconTrash } from '../../components/Icons';
import { PlateBadge } from '../../components/PlateBadge';
import { QuotaStrip } from '../../components/QuotaStrip';
import { SignaturePad } from '../../components/SignaturePad';
import { CategoryBadge, StatusBadge } from '../../components/StatusBadge';
import { AppLayout } from '../../layouts/AppLayout';
import {
    EVIDENCE_LABELS,
    formatDateTime,
    formatFileSize,
    formatKm,
    formatRupiah,
    SIGNATURE_LABELS,
    STATUS_LABELS,
} from '../../lib/format';
import { buildBuktiServisPdf, buildPermohonanPdf } from '../../lib/pdf';
import type {
    EvidenceKind,
    ItemKind,
    ServiceEvidence,
    ServiceRequest,
    ServiceStatus,
    SharedProps,
    SignatureRole,
    VehicleQuota,
} from '../../types/ebengkel';

interface ShowProps {
    serviceRequest: ServiceRequest;
    quotas: VehicleQuota[];
}

const FLOW_STEPS: ServiceStatus[] = ['diajukan', 'diterima_bengkel', 'dikerjakan', 'selesai'];

export default function ServiceRequestsShow({ serviceRequest: req, quotas }: ShowProps) {
    const { authUser } = usePage<SharedProps>().props;
    const isDprd = authUser?.role === 'dprd_admin';
    const canWork = !isDprd && authUser?.workshop_id === req.workshop_id;
    const isClosed = req.status === 'selesai' || req.status === 'ditolak' || req.status === 'dibatalkan';
    const isRejectedOrCancelled = req.status === 'ditolak' || req.status === 'dibatalkan';
    const canMutateOpen = canWork && !isClosed;
    const canArchivePdf = canWork && !isRejectedOrCancelled;

    const [transitionModal, setTransitionModal] = useState<{
        next: ServiceStatus;
        title: string;
        requireNote: boolean;
        askEstimate: boolean;
    } | null>(null);
    const [previewEvidence, setPreviewEvidence] = useState<ServiceEvidence | null>(null);
    const [activeSignRole, setActiveSignRole] = useState<SignatureRole | null>(null);
    const [pdfBusy, setPdfBusy] = useState<string | null>(null);
    const [pdfError, setPdfError] = useState<string | null>(null);

    const statusForm = useForm({
        next_status: '' as ServiceStatus | '',
        estimasi_waktu: req.estimasi_waktu ?? '',
        catatan: '',
    });

    const itemForm = useForm({
        jenis: 'part' as ItemKind,
        nama_item: '',
        qty: '1',
        harga_satuan: '0',
    });

    const signForm = useForm({
        role_ttd: 'bengkel_pic' as SignatureRole,
        nama_penandatangan: authUser?.name ?? '',
        jabatan: 'PIC Bengkel Rekanan',
        signature_data_url: '',
    });

    const quotaMap = (cat: 'ringan' | 'sedang' | 'berat') =>
        quotas.find((q) => q.kategori === cat) ?? { kuota_total: 0, kuota_terpakai: 0 };
    const qR = quotaMap('ringan');
    const qS = quotaMap('sedang');
    const qB = quotaMap('berat');

    function openTransition(next: ServiceStatus, title: string, requireNote = false, askEstimate = false) {
        statusForm.setData({
            next_status: next,
            estimasi_waktu: req.estimasi_waktu ?? '',
            catatan: '',
        });
        statusForm.clearErrors();
        setTransitionModal({ next, title, requireNote, askEstimate });
    }

    function submitTransition(event: React.FormEvent) {
        event.preventDefault();
        if (!transitionModal) {
            return;
        }
        statusForm.post(`/service-requests/${req.id}/statuses`, {
            preserveScroll: true,
            onSuccess: () => setTransitionModal(null),
        });
    }

    function submitItem(event: React.FormEvent) {
        event.preventDefault();
        itemForm.post(`/service-requests/${req.id}/items`, {
            preserveScroll: true,
            onSuccess: () => itemForm.setData({ jenis: 'part', nama_item: '', qty: '1', harga_satuan: '0' }),
        });
    }

    function removeItem(itemId: number) {
        router.delete(`/service-requests/${req.id}/items/${itemId}`, {
            preserveScroll: true,
        });
    }

    function removeEvidence(evidenceId: number) {
        router.delete(`/service-requests/${req.id}/evidences/${evidenceId}`, {
            preserveScroll: true,
        });
    }

    function saveSignature(role: SignatureRole, dataUrl: string, nama: string, jabatan: string) {
        signForm.setData({
            role_ttd: role,
            nama_penandatangan: nama,
            jabatan,
            signature_data_url: dataUrl,
        });
        router.post(
            `/service-requests/${req.id}/signatures`,
            {
                role_ttd: role,
                nama_penandatangan: nama,
                jabatan,
                signature_data_url: dataUrl,
            },
            {
                preserveScroll: true,
                onSuccess: () => setActiveSignRole(null),
            },
        );
    }

    async function handlePdf(kind: 'permohonan' | 'bukti', archive: boolean) {
        setPdfError(null);
        setPdfBusy(`${kind}-${archive ? 'save' : 'dl'}`);
        try {
            const file = kind === 'permohonan' ? await buildPermohonanPdf(req, quotas) : await buildBuktiServisPdf(req);

            const url = URL.createObjectURL(file);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = file.name;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            setTimeout(() => URL.revokeObjectURL(url), 3000);

            if (archive) {
                const tipe: EvidenceKind = kind === 'permohonan' ? 'pdf_permohonan' : 'pdf_bukti';
                router.post(
                    `/service-requests/${req.id}/evidences`,
                    {
                        tipe,
                        file,
                        keterangan: `Arsip otomatis ${file.name}`,
                    },
                    {
                        forceFormData: true,
                        preserveScroll: true,
                        onFinish: () => setPdfBusy(null),
                    },
                );
                return;
            }
        } catch (err) {
            setPdfError(err instanceof Error ? err.message : 'Gagal membuat dokumen PDF.');
        }
        setPdfBusy(null);
    }

    const canSignRole = (role: SignatureRole) => role === 'bengkel_pic' && canWork;

    const allowedEvidenceTypes: EvidenceKind[] = ['odometer', 'sebelum', 'sesudah', 'nota'];

    const currentStepIdx = req.status === 'menunggu_verifikasi' ? 2 : FLOW_STEPS.indexOf(req.status);
    const items = req.items ?? [];
    const evidences = req.evidences ?? [];
    const signatures = req.signatures ?? [];
    const logs = req.status_logs ?? [];
    const visibleSignRoles = (['bengkel_pic', 'dprd_pengaju', 'dprd_verifikator'] as SignatureRole[]).filter(
        (role) => role === 'bengkel_pic' || signatures.some((s) => s.role_ttd === role),
    );

    return (
        <AppLayout title={`Tiket ${req.kode_tiket}`}>
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
                <Link
                    href="/service-requests"
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-on-tint"
                >
                    <IconBack className="h-4 w-4" />
                    Daftar Transaksi
                </Link>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => handlePdf('permohonan', false)}
                        disabled={pdfBusy !== null}
                        className="btn-secondary text-xs"
                    >
                        <IconDownload className="h-4 w-4" />
                        {pdfBusy === 'permohonan-dl' ? 'Membuat...' : 'PDF Permohonan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => handlePdf('bukti', false)}
                        disabled={pdfBusy !== null}
                        className="btn-secondary text-xs"
                    >
                        <IconFilePdf className="h-4 w-4" />
                        {pdfBusy === 'bukti-dl' ? 'Membuat...' : 'PDF Bukti Servis'}
                    </button>
                </div>
            </div>

            {pdfError && (
                <div
                    role="alert"
                    className="mb-4 rounded-[14px] border border-danger/30 bg-danger-tint px-4 py-2.5 text-sm text-danger"
                >
                    {pdfError}
                </div>
            )}

            {/* Header summary panel... */}
            <section className="panel mb-6 p-5 sm:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-brand-on-tint">{req.kode_tiket}</span>
                            <StatusBadge status={req.status} />
                            <CategoryBadge category={req.kategori} isDarurat={req.is_darurat} />
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            {req.vehicle && (
                                <PlateBadge
                                    nopol={req.vehicle.nopol_utama}
                                    altNopol={req.vehicle.nopol_alternatif}
                                    size="lg"
                                />
                            )}
                            <div>
                                <h1 className="text-xl font-bold text-ink">
                                    {req.vehicle?.merk_tipe ?? 'Kendaraan Dinas'}
                                </h1>
                                <p className="text-xs text-ink-muted">
                                    {req.vehicle?.jenis_kendaraan ?? ''} | Reg:{' '}
                                    <span className="font-mono">{req.vehicle?.no_register ?? '-'}</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2 md:text-right">
                        <p className="text-xs text-ink-muted">Total Biaya Tercatat</p>
                        <p className="font-mono text-2xl font-bold text-ink tabular-nums">
                            {formatRupiah(req.total_biaya)}
                        </p>
                        <div className="md:flex md:justify-end">
                            <QuotaStrip
                                ringanTotal={qR.kuota_total}
                                ringanUsed={qR.kuota_terpakai}
                                sedangTotal={qS.kuota_total}
                                sedangUsed={qS.kuota_terpakai}
                                beratTotal={qB.kuota_total}
                                beratUsed={qB.kuota_terpakai}
                            />
                        </div>
                    </div>
                </div>

                {/* Linear status step progress... */}
                {!isRejectedOrCancelled && (
                    <ol className="mt-6 grid grid-cols-2 gap-2 border-t border-line pt-5 sm:grid-cols-4">
                        {FLOW_STEPS.map((step, idx) => {
                            const done = currentStepIdx > idx || req.status === 'selesai';
                            const current = currentStepIdx === idx && req.status !== 'selesai';
                            return (
                                <li
                                    key={step}
                                    className={`rounded-[12px] border px-3 py-2 text-xs ${
                                        done
                                            ? 'border-ok/30 bg-ok-tint text-ok'
                                            : current
                                              ? 'border-brand-on-tint bg-brand-tint font-semibold text-brand-on-tint'
                                              : 'border-line bg-surface-inset text-ink-muted'
                                    }`}
                                >
                                    <span className="font-mono text-[10px]">0{idx + 1}</span>
                                    <span className="block">{STATUS_LABELS[step]}</span>
                                </li>
                            );
                        })}
                    </ol>
                )}

                {/* Monitoring notice for Admin DPRD... */}
                {isDprd && (
                    <div className="no-print mt-5 rounded-[12px] border border-line bg-surface-inset px-3.5 py-2.5 text-xs text-ink-secondary">
                        Mode pantau Admin DPRD: perubahan status, rincian biaya, unggah foto bukti, dan tanda tangan
                        hanya dapat dilakukan oleh bengkel pelaksana.
                    </div>
                )}

                {/* Contextual workflow action buttons (bengkel only)... */}
                {canMutateOpen && (
                    <div className="no-print mt-5 flex flex-wrap gap-2.5 border-t border-line pt-4">
                        {req.status === 'diajukan' && (
                            <>
                                <button
                                    type="button"
                                    onClick={() =>
                                        openTransition('diterima_bengkel', 'Terima Unit di Bengkel', false, true)
                                    }
                                    className="btn-primary"
                                >
                                    <IconCheck className="h-4 w-4" />
                                    Terima Unit di Bengkel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openTransition('dikerjakan', 'Mulai Pengerjaan Servis', false, true)}
                                    className="btn-secondary"
                                >
                                    Langsung Kerjakan
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        openTransition('dibatalkan', 'Batalkan Tiket (Kuota Dikembalikan)', true)
                                    }
                                    className="btn-secondary"
                                >
                                    Batalkan Tiket
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openTransition('ditolak', 'Tolak Tiket (Kuota Dikembalikan)', true)}
                                    className="btn-danger"
                                >
                                    Tolak Tiket
                                </button>
                            </>
                        )}

                        {req.status === 'diterima_bengkel' && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => openTransition('dikerjakan', 'Mulai Pengerjaan Servis', false, true)}
                                    className="btn-primary"
                                >
                                    Mulai Pengerjaan
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openTransition('selesai', 'Selesaikan Servis')}
                                    className="btn-secondary"
                                >
                                    <IconCheck className="h-4 w-4" />
                                    Selesaikan Servis
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openTransition('diajukan', 'Kembalikan ke Diajukan')}
                                    className="btn-secondary"
                                >
                                    Kembali ke Diajukan
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        openTransition('dibatalkan', 'Batalkan Tiket (Kuota Dikembalikan)', true)
                                    }
                                    className="btn-secondary"
                                >
                                    Batalkan Tiket
                                </button>
                            </>
                        )}

                        {(req.status === 'dikerjakan' || req.status === 'menunggu_verifikasi') && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => openTransition('selesai', 'Selesaikan Servis')}
                                    className="btn-primary"
                                >
                                    <IconCheck className="h-4 w-4" />
                                    Selesaikan Servis
                                </button>
                                {req.status === 'dikerjakan' && (
                                    <button
                                        type="button"
                                        onClick={() => openTransition('diterima_bengkel', 'Kembali ke Diterima')}
                                        className="btn-secondary"
                                    >
                                        Kembali ke Diterima
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() =>
                                        openTransition('dibatalkan', 'Batalkan Tiket (Kuota Dikembalikan)', true)
                                    }
                                    className="btn-secondary"
                                >
                                    Batalkan Tiket
                                </button>
                            </>
                        )}
                    </div>
                )}

                {req.status === 'selesai' && (
                    <div className="no-print mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                        <span className="text-xs font-medium text-ok">
                            {req.verifier
                                ? `Diverifikasi selesai oleh ${req.verifier.name} pada ${formatDateTime(req.verified_at)}.`
                                : `Diselesaikan oleh bengkel pada ${formatDateTime(req.tanggal_selesai)}.`}
                        </span>
                        {canWork && (
                            <button
                                type="button"
                                onClick={() => openTransition('dikerjakan', 'Buka Kembali ke Pengerjaan')}
                                className="btn-secondary text-xs"
                            >
                                Buka Kembali
                            </button>
                        )}
                        {canArchivePdf && (
                            <button
                                type="button"
                                onClick={() => handlePdf('bukti', true)}
                                disabled={pdfBusy !== null}
                                className="btn-secondary text-xs"
                            >
                                <IconFilePdf className="h-4 w-4" />
                                {pdfBusy === 'bukti-save' ? 'Mengarsipkan...' : 'Unduh & Arsipkan PDF Bukti'}
                            </button>
                        )}
                    </div>
                )}
            </section>

            <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
                <div className="space-y-6">
                    {/* Transaction metadata & complaint... */}
                    <section className="panel p-5">
                        <h2 className="mb-3 text-base font-semibold text-ink">Rincian Pengajuan</h2>
                        <dl className="grid gap-3 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="text-xs text-ink-muted">Pengemudi</dt>
                                <dd className="font-medium text-ink">{req.nama_driver}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-ink-muted">Bengkel Rekanan</dt>
                                <dd className="font-medium text-ink">{req.workshop?.nama ?? '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-ink-muted">Kilometer Masuk</dt>
                                <dd className="font-mono font-medium text-ink tabular-nums">
                                    {formatKm(req.km_servis)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-ink-muted">Estimasi Waktu</dt>
                                <dd className="font-medium text-ink">{req.estimasi_waktu ?? '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-ink-muted">Tanggal Masuk</dt>
                                <dd className="text-ink">{formatDateTime(req.tanggal_masuk)}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-ink-muted">Tanggal Selesai</dt>
                                <dd className="text-ink">{formatDateTime(req.tanggal_selesai)}</dd>
                            </div>
                        </dl>

                        {req.alasan_km_turun && (
                            <div className="mt-4 flex items-start gap-2 rounded-[12px] border border-warn/35 bg-warn-tint px-3.5 py-2.5 text-xs text-warn">
                                <IconAlert className="mt-0.5 h-4 w-4" />
                                <span>
                                    <strong>Catatan KM turun:</strong> {req.alasan_km_turun}
                                </span>
                            </div>
                        )}

                        <div className="mt-4 border-t border-line pt-4">
                            <p className="text-xs font-medium text-ink-muted">Keluhan / Permintaan Pekerjaan</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{req.keluhan}</p>
                        </div>

                        {(req.catatan_admin || req.catatan_bengkel) && (
                            <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
                                {req.catatan_admin && (
                                    <div>
                                        <p className="text-xs font-medium text-ink-muted">Catatan Admin DPRD</p>
                                        <p className="mt-0.5 text-sm text-ink-secondary">{req.catatan_admin}</p>
                                    </div>
                                )}
                                {req.catatan_bengkel && (
                                    <div>
                                        <p className="text-xs font-medium text-ink-muted">Catatan Bengkel</p>
                                        <p className="mt-0.5 text-sm text-ink-secondary">{req.catatan_bengkel}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Parts & labor items... */}
                    <section className="panel overflow-hidden">
                        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                            <h2 className="text-base font-semibold text-ink">Rincian Suku Cadang & Jasa</h2>
                            <span className="font-mono text-sm font-semibold text-brand-on-tint tabular-nums">
                                {formatRupiah(req.total_biaya)}
                            </span>
                        </div>

                        {items.length === 0 ? (
                            <p className="px-5 py-6 text-sm text-ink-muted">
                                Belum ada rincian suku cadang atau jasa yang dicatat untuk tiket ini.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-line bg-surface-inset text-xs font-semibold text-ink-secondary">
                                            <th className="px-4 py-2.5">Jenis</th>
                                            <th className="px-4 py-2.5">Uraian</th>
                                            <th className="px-4 py-2.5 text-right">Qty</th>
                                            <th className="px-4 py-2.5 text-right">Harga</th>
                                            <th className="px-4 py-2.5 text-right">Subtotal</th>
                                            {canMutateOpen && <th className="no-print px-3 py-2.5" aria-label="Aksi" />}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line">
                                        {items.map((item) => (
                                            <tr key={item.id}>
                                                <td className="px-4 py-2.5 text-xs uppercase text-ink-muted">
                                                    {item.jenis}
                                                </td>
                                                <td className="px-4 py-2.5 font-medium text-ink">{item.nama_item}</td>
                                                <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                                                    {item.qty}
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                                                    {formatRupiah(item.harga_satuan)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                                                    {formatRupiah(item.subtotal)}
                                                </td>
                                                {canMutateOpen && (
                                                    <td className="no-print px-3 py-2.5 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => removeItem(item.id)}
                                                            aria-label={`Hapus ${item.nama_item}`}
                                                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-danger-tint hover:text-danger"
                                                        >
                                                            <IconTrash className="h-4 w-4" />
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {canMutateOpen && (
                            <form
                                onSubmit={submitItem}
                                className="no-print grid gap-3 border-t border-line bg-surface-inset p-4 sm:grid-cols-2 lg:grid-cols-[110px_1fr_80px_140px_auto]"
                            >
                                <div>
                                    <label
                                        htmlFor="item-jenis"
                                        className="mb-1 block text-xs font-medium text-ink-secondary"
                                    >
                                        Jenis
                                    </label>
                                    <select
                                        id="item-jenis"
                                        className="field-input bg-surface"
                                        value={itemForm.data.jenis}
                                        onChange={(e) => itemForm.setData('jenis', e.target.value as ItemKind)}
                                    >
                                        <option value="part">Part</option>
                                        <option value="jasa">Jasa</option>
                                    </select>
                                </div>
                                <div>
                                    <label
                                        htmlFor="item-nama"
                                        className="mb-1 block text-xs font-medium text-ink-secondary"
                                    >
                                        Nama part / jasa
                                    </label>
                                    <input
                                        id="item-nama"
                                        type="text"
                                        required
                                        className="field-input bg-surface"
                                        value={itemForm.data.nama_item}
                                        onChange={(e) => itemForm.setData('nama_item', e.target.value)}
                                        placeholder="Filter oli mesin"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="item-qty"
                                        className="mb-1 block text-xs font-medium text-ink-secondary"
                                    >
                                        Qty
                                    </label>
                                    <input
                                        id="item-qty"
                                        type="number"
                                        min={1}
                                        required
                                        className="field-input bg-surface font-mono tabular-nums"
                                        value={itemForm.data.qty}
                                        onChange={(e) => itemForm.setData('qty', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="item-harga"
                                        className="mb-1 block text-xs font-medium text-ink-secondary"
                                    >
                                        Harga satuan (Rp)
                                    </label>
                                    <input
                                        id="item-harga"
                                        type="number"
                                        min={0}
                                        required
                                        className="field-input bg-surface font-mono tabular-nums"
                                        value={itemForm.data.harga_satuan}
                                        onChange={(e) => itemForm.setData('harga_satuan', e.target.value)}
                                    />
                                </div>
                                <div className="flex items-end sm:col-span-2 lg:col-span-1">
                                    <button
                                        type="submit"
                                        disabled={itemForm.processing}
                                        className="btn-primary w-full lg:w-auto"
                                    >
                                        Tambah
                                    </button>
                                </div>
                            </form>
                        )}
                    </section>

                    {/* Photo & PDF evidence gallery... */}
                    <section className="panel space-y-4 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-base font-semibold text-ink">
                                Bukti Foto, Nota & Arsip PDF ({evidences.length})
                            </h2>
                            {canArchivePdf && (
                                <button
                                    type="button"
                                    onClick={() => handlePdf('permohonan', true)}
                                    disabled={pdfBusy !== null}
                                    className="no-print btn-secondary text-xs"
                                >
                                    <IconFilePdf className="h-4 w-4" />
                                    {pdfBusy === 'permohonan-save' ? 'Menyimpan...' : 'Arsipkan PDF Permohonan'}
                                </button>
                            )}
                        </div>

                        {canMutateOpen && (
                            <div className="no-print">
                                <EvidenceUploader
                                    requestId={req.id}
                                    allowedTypes={allowedEvidenceTypes}
                                    defaultType={
                                        req.status === 'diajukan'
                                            ? 'odometer'
                                            : req.status === 'diterima_bengkel'
                                              ? 'sebelum'
                                              : 'sesudah'
                                    }
                                />
                            </div>
                        )}

                        {evidences.length === 0 ? (
                            <p className="text-sm text-ink-muted">
                                Belum ada lampiran foto atau arsip PDF. Unggah foto odometer, kondisi sebelum/sesudah,
                                dan nota.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {evidences.map((ev) => {
                                    const fileUrl = `/service-requests/${req.id}/evidences/${ev.id}`;
                                    const isImage = ev.mime_type.startsWith('image/');
                                    return (
                                        <div
                                            key={ev.id}
                                            className="overflow-hidden rounded-[14px] border border-line bg-surface"
                                        >
                                            {isImage ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewEvidence(ev)}
                                                    className="block w-full bg-surface-inset text-left"
                                                >
                                                    <img
                                                        src={fileUrl}
                                                        alt={ev.keterangan ?? EVIDENCE_LABELS[ev.tipe]}
                                                        width={640}
                                                        height={480}
                                                        loading="lazy"
                                                        className="aspect-[4/3] w-full object-cover"
                                                    />
                                                </button>
                                            ) : (
                                                <a
                                                    href={fileUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-brand-tint p-4 text-center text-brand-on-tint hover:opacity-90"
                                                >
                                                    <IconFilePdf className="h-8 w-8" />
                                                    <span className="text-xs font-semibold">Buka Berkas PDF</span>
                                                </a>
                                            )}
                                            <div className="flex items-start justify-between gap-2 p-3">
                                                <div className="min-w-0">
                                                    <p className="truncate text-xs font-semibold text-ink">
                                                        {EVIDENCE_LABELS[ev.tipe]}
                                                    </p>
                                                    <p className="truncate text-[11px] text-ink-muted">
                                                        {ev.keterangan ?? ev.original_name} (
                                                        {formatFileSize(ev.size_bytes)})
                                                    </p>
                                                </div>
                                                {canMutateOpen && ev.uploaded_by === authUser?.id && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeEvidence(ev.id)}
                                                        aria-label={`Hapus ${ev.original_name}`}
                                                        className="no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-danger-tint hover:text-danger"
                                                    >
                                                        <IconTrash className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>

                {/* Right column: signatures + audit trail... */}
                <div className="space-y-6">
                    <section className="panel space-y-4 p-5">
                        <h2 className="text-base font-semibold text-ink">Tanda Tangan Digital</h2>

                        {visibleSignRoles.map((role) => {
                            const sig = signatures.find((s) => s.role_ttd === role);
                            const canSign = canSignRole(role) && !isRejectedOrCancelled;
                            return (
                                <div key={role} className="rounded-[14px] border border-line p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs font-semibold text-ink">{SIGNATURE_LABELS[role]}</p>
                                        {canSign && (
                                            <button
                                                type="button"
                                                onClick={() => setActiveSignRole(activeSignRole === role ? null : role)}
                                                className="no-print inline-flex min-h-[38px] items-center gap-1 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-brand-on-tint hover:bg-brand-tint"
                                            >
                                                <IconPen className="h-3.5 w-3.5" />
                                                {sig ? 'Perbarui' : 'Tandatangani'}
                                            </button>
                                        )}
                                    </div>

                                    {sig ? (
                                        <div className="mt-2 space-y-1.5">
                                            <img
                                                src={`/service-requests/${req.id}/signatures/${sig.id}`}
                                                alt={`Tanda tangan ${sig.nama_penandatangan}`}
                                                width={320}
                                                height={104}
                                                className="aspect-[520/170] w-full rounded-[10px] border border-line bg-white object-contain"
                                            />
                                            <p className="text-xs font-semibold text-ink">{sig.nama_penandatangan}</p>
                                            <p className="text-[11px] text-ink-muted">
                                                {sig.jabatan ? `${sig.jabatan} | ` : ''}
                                                {formatDateTime(sig.signed_at)}
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="mt-2 text-xs text-ink-muted">Belum ditandatangani.</p>
                                    )}

                                    {activeSignRole === role && (
                                        <div className="no-print mt-3">
                                            <SignaturePad
                                                label={SIGNATURE_LABELS[role]}
                                                defaultName={authUser?.name ?? ''}
                                                defaultRoleLabel={
                                                    role === 'bengkel_pic'
                                                        ? `PIC ${req.workshop?.nama ?? 'Bengkel'}`
                                                        : 'Admin Sekretariat DPRD'
                                                }
                                                processing={signForm.processing}
                                                onSave={(dataUrl, nama, jabatan) =>
                                                    saveSignature(role, dataUrl, nama, jabatan)
                                                }
                                            />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </section>

                    <section className="panel p-5">
                        <h2 className="mb-3 text-base font-semibold text-ink">Riwayat Audit Status</h2>
                        {logs.length === 0 ? (
                            <p className="text-xs text-ink-muted">Belum ada catatan perubahan status.</p>
                        ) : (
                            <ol className="space-y-3 border-l border-line-strong pl-4">
                                {logs.map((log) => (
                                    <li key={log.id} className="relative text-xs">
                                        <span
                                            className="absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-brand-on-tint bg-surface"
                                            aria-hidden="true"
                                        />
                                        <p className="font-semibold text-ink">
                                            {STATUS_LABELS[log.to_status as ServiceStatus] ?? log.to_status}
                                        </p>
                                        <p className="text-ink-muted">
                                            {log.actor?.name ?? 'Petugas'} | {formatDateTime(log.created_at)}
                                        </p>
                                        {log.catatan && <p className="mt-1 text-ink-secondary">{log.catatan}</p>}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </div>
            </div>

            {/* Transition dialog... */}
            <Dialog
                open={transitionModal !== null}
                onClose={() => setTransitionModal(null)}
                title={transitionModal?.title ?? 'Perbarui Status'}
            >
                <form onSubmit={submitTransition} className="space-y-4">
                    {transitionModal?.askEstimate && (
                        <div>
                            <label htmlFor="trans-estimasi" className="mb-1 block text-sm font-medium text-ink">
                                Estimasi waktu pengerjaan
                            </label>
                            <input
                                id="trans-estimasi"
                                type="text"
                                className="field-input"
                                value={statusForm.data.estimasi_waktu}
                                onChange={(e) => statusForm.setData('estimasi_waktu', e.target.value)}
                                placeholder="Contoh: 2 hari kerja / 4 jam"
                            />
                        </div>
                    )}

                    <div>
                        <label htmlFor="trans-catatan" className="mb-1 block text-sm font-medium text-ink">
                            {transitionModal?.requireNote ? 'Alasan / catatan (wajib)' : 'Catatan tambahan (opsional)'}
                        </label>
                        <textarea
                            id="trans-catatan"
                            rows={3}
                            required={Boolean(transitionModal?.requireNote)}
                            className="field-input"
                            value={statusForm.data.catatan}
                            onChange={(e) => statusForm.setData('catatan', e.target.value)}
                            placeholder="Tuliskan keterangan untuk riwayat audit"
                        />
                        {statusForm.errors.catatan && (
                            <p className="mt-1 text-xs font-medium text-danger">{statusForm.errors.catatan}</p>
                        )}
                        {statusForm.errors.next_status && (
                            <p className="mt-1 text-xs font-medium text-danger">{statusForm.errors.next_status}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setTransitionModal(null)} className="btn-secondary">
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={statusForm.processing}
                            className={transitionModal?.next === 'ditolak' ? 'btn-danger' : 'btn-primary'}
                        >
                            {statusForm.processing ? 'Menyimpan...' : 'Simpan Status'}
                        </button>
                    </div>
                </form>
            </Dialog>

            {/* Full image preview dialog... */}
            <Dialog
                open={previewEvidence !== null}
                onClose={() => setPreviewEvidence(null)}
                title={previewEvidence ? EVIDENCE_LABELS[previewEvidence.tipe] : 'Pratinjau Foto'}
                maxWidthClass="max-w-3xl"
            >
                {previewEvidence && (
                    <div className="space-y-3">
                        <img
                            src={`/service-requests/${req.id}/evidences/${previewEvidence.id}`}
                            alt={previewEvidence.keterangan ?? previewEvidence.original_name}
                            width={1280}
                            height={960}
                            className="max-h-[65dvh] w-full rounded-[14px] bg-surface-inset object-contain"
                        />
                        <p className="text-xs text-ink-secondary">
                            {previewEvidence.keterangan ?? previewEvidence.original_name} (
                            {formatFileSize(previewEvidence.size_bytes)})
                        </p>
                    </div>
                )}
            </Dialog>
        </AppLayout>
    );
}

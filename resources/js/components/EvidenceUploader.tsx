import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { compressImageFile, EVIDENCE_LABELS, formatFileSize } from '../lib/format';
import type { EvidenceKind } from '../types/ebengkel';
import { IconCamera } from './Icons';

interface EvidenceUploaderProps {
    requestId: number;
    allowedTypes?: EvidenceKind[];
    defaultType?: EvidenceKind;
}

const DEFAULT_TYPES: EvidenceKind[] = ['odometer', 'sebelum', 'sesudah', 'nota'];

export function EvidenceUploader({ requestId, allowedTypes = DEFAULT_TYPES, defaultType }: EvidenceUploaderProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [tipe, setTipe] = useState<EvidenceKind>(defaultType ?? allowedTypes[0] ?? 'odometer');
    const [keterangan, setKeterangan] = useState('');
    const [statusNote, setStatusNote] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
        const picked = event.target.files?.[0];
        if (!picked) {
            return;
        }
        setErrorMsg(null);
        setBusy(true);
        setStatusNote('Mengompres foto agar hemat ruang...');

        try {
            const prepared = await compressImageFile(picked);
            const savedInfo =
                prepared.size < picked.size
                    ? `Terkompres ${formatFileSize(picked.size)} ke ${formatFileSize(prepared.size)}, mengunggah...`
                    : `Mengunggah ${formatFileSize(prepared.size)}...`;
            setStatusNote(savedInfo);

            router.post(
                `/service-requests/${requestId}/evidences`,
                {
                    tipe,
                    file: prepared,
                    keterangan: keterangan.trim() || undefined,
                },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => {
                        setKeterangan('');
                        setStatusNote(null);
                        setBusy(false);
                        if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                        }
                    },
                    onError: (errors) => {
                        setStatusNote(null);
                        setBusy(false);
                        const first = Object.values(errors)[0];
                        setErrorMsg(first || 'Gagal mengunggah lampiran.');
                    },
                },
            );
        } catch (err) {
            setStatusNote(null);
            setBusy(false);
            setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto.');
        }
    }

    return (
        <div className="space-y-3 rounded-[16px] border border-line bg-surface-inset p-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <label htmlFor="evidence-type" className="mb-1 block text-xs font-medium text-ink-secondary">
                        Jenis bukti foto
                    </label>
                    <select
                        id="evidence-type"
                        className="field-input bg-surface"
                        value={tipe}
                        onChange={(e) => setTipe(e.target.value as EvidenceKind)}
                        disabled={busy}
                    >
                        {allowedTypes.map((kind) => (
                            <option key={kind} value={kind}>
                                {EVIDENCE_LABELS[kind]}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="evidence-note" className="mb-1 block text-xs font-medium text-ink-secondary">
                        Catatan singkat (opsional)
                    </label>
                    <input
                        id="evidence-note"
                        type="text"
                        className="field-input bg-surface"
                        value={keterangan}
                        onChange={(e) => setKeterangan(e.target.value)}
                        placeholder="Misal: Foto spedometer saat masuk"
                        disabled={busy}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <input
                    ref={fileInputRef}
                    id="evidence-file-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    capture="environment"
                    onChange={handleFileChange}
                    disabled={busy}
                    className="sr-only"
                />
                <label
                    htmlFor="evidence-file-input"
                    className={`btn-primary w-full sm:w-auto ${busy ? 'pointer-events-none opacity-60' : ''}`}
                >
                    <IconCamera className="h-4 w-4" />
                    {busy ? 'Memproses...' : 'Ambil Foto / Pilih Berkas'}
                </label>
                <span className="text-xs text-ink-muted">
                    Foto otomatis dikompres (maks 1280px). Format: JPG, PNG, WebP, atau PDF.
                </span>
            </div>

            {statusNote && (
                <p role="status" className="text-xs font-medium text-brand-on-tint">
                    {statusNote}
                </p>
            )}
            {errorMsg && (
                <p role="alert" className="text-xs font-medium text-danger">
                    {errorMsg}
                </p>
            )}
        </div>
    );
}

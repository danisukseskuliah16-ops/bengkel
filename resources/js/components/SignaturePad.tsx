import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconPen, IconTrash } from './Icons';

interface SignaturePadProps {
    label: string;
    onSave: (dataUrl: string, nama: string, jabatan: string) => void;
    defaultName?: string;
    defaultRoleLabel?: string;
    processing?: boolean;
}

export function SignaturePad({
    label,
    onSave,
    defaultName = '',
    defaultRoleLabel = '',
    processing = false,
}: SignaturePadProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawingRef = useRef(false);
    const [hasInk, setHasInk] = useState(false);
    const [nama, setNama] = useState(defaultName);
    const [jabatan, setJabatan] = useState(defaultRoleLabel);
    const [localError, setLocalError] = useState<string | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#0f1b2d';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }, []);

    function getPoint(event: React.PointerEvent<HTMLCanvasElement>) {
        const canvas = canvasRef.current;
        if (!canvas) {
            return { x: 0, y: 0 };
        }
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (event.clientX - rect.left) * scaleX,
            y: (event.clientY - rect.top) * scaleY,
        };
    }

    function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) {
            return;
        }
        canvas.setPointerCapture(event.pointerId);
        const pt = getPoint(event);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        drawingRef.current = true;
        setHasInk(true);
        setLocalError(null);
    }

    function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
        if (!drawingRef.current) {
            return;
        }
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) {
            return;
        }
        const pt = getPoint(event);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
    }

    function handlePointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
        if (!drawingRef.current) {
            return;
        }
        drawingRef.current = false;
        canvasRef.current?.releasePointerCapture(event.pointerId);
    }

    function handleClear() {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) {
            return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setHasInk(false);
        setLocalError(null);
    }

    function handleSave() {
        if (!nama.trim()) {
            setLocalError('Nama penandatangan wajib diisi.');
            return;
        }
        if (!hasInk || !canvasRef.current) {
            setLocalError('Goreskan tanda tangan di kotak terlebih dahulu.');
            return;
        }
        setLocalError(null);
        onSave(canvasRef.current.toDataURL('image/png'), nama.trim(), jabatan.trim());
    }

    return (
        <div className="space-y-3 rounded-[16px] border border-line bg-surface-inset p-4">
            <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <IconPen className="h-4 w-4 text-brand-on-tint" />
                    {label}
                </p>
                <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink-secondary hover:text-ink"
                >
                    <IconTrash className="h-3.5 w-3.5" />
                    Ulangi
                </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <label htmlFor={`ttd-nama-${label}`} className="mb-1 block text-xs font-medium text-ink-secondary">
                        Nama penandatangan
                    </label>
                    <input
                        id={`ttd-nama-${label}`}
                        type="text"
                        className="field-input bg-surface"
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        placeholder="Nama lengkap petugas"
                    />
                </div>
                <div>
                    <label
                        htmlFor={`ttd-jabatan-${label}`}
                        className="mb-1 block text-xs font-medium text-ink-secondary"
                    >
                        Jabatan (opsional)
                    </label>
                    <input
                        id={`ttd-jabatan-${label}`}
                        type="text"
                        className="field-input bg-surface"
                        value={jabatan}
                        onChange={(e) => setJabatan(e.target.value)}
                        placeholder="Staf Aset / PIC Bengkel"
                    />
                </div>
            </div>

            <div className="overflow-hidden rounded-[12px] border border-line-strong bg-white">
                <canvas
                    ref={canvasRef}
                    width={520}
                    height={170}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    aria-label={`Area tanda tangan ${label}`}
                    className="block aspect-[520/170] w-full touch-none bg-white"
                />
            </div>

            <p className="text-xs text-ink-muted">
                Tanda tangani menggunakan jari (HP/tablet) atau mouse di dalam kotak putih.
            </p>

            {localError && (
                <p role="alert" className="text-xs font-medium text-danger">
                    {localError}
                </p>
            )}

            <button type="button" onClick={handleSave} disabled={processing} className="btn-primary w-full sm:w-auto">
                <IconCheck className="h-4 w-4" />
                {processing ? 'Menyimpan...' : 'Simpan Tanda Tangan'}
            </button>
        </div>
    );
}

import type { EvidenceKind, ServiceCategory, ServiceStatus, SignatureRole } from '../types/ebengkel';

export function formatRupiah(value: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

export function formatKm(value: number): string {
    return `${new Intl.NumberFormat('id-ID').format(value)} km`;
}

export function formatDateTime(iso: string | null | undefined): string {
    if (!iso) {
        return '-';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export function formatDate(iso: string | null | undefined): string {
    if (!iso) {
        return '-';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    }).format(date);
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(0)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function initialsOf(name: string): string {
    return (
        name
            .replace(/\[.*?\]/g, ' ')
            .split(/\s+/)
            .map((part) => part.replace(/[^a-zA-Z0-9]/g, ''))
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || 'U'
    );
}

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
    ringan: 'Rusak Ringan',
    sedang: 'Rusak Sedang',
    berat: 'Rusak Berat',
};

export const STATUS_LABELS: Record<ServiceStatus, string> = {
    diajukan: 'Diajukan',
    diterima_bengkel: 'Diterima Bengkel',
    dikerjakan: 'Dikerjakan',
    menunggu_verifikasi: 'Menunggu Verifikasi',
    selesai: 'Selesai',
    ditolak: 'Ditolak',
    dibatalkan: 'Dibatalkan',
};

export const EVIDENCE_LABELS: Record<EvidenceKind, string> = {
    odometer: 'Foto Odometer / KM',
    sebelum: 'Foto Sebelum Servis',
    sesudah: 'Foto Sesudah Servis',
    nota: 'Foto Nota / Kwitansi',
    pdf_permohonan: 'Arsip PDF Permohonan',
    pdf_bukti: 'Arsip PDF Bukti Servis',
};

export const SIGNATURE_LABELS: Record<SignatureRole, string> = {
    dprd_pengaju: 'Admin DPRD Pengaju',
    bengkel_pic: 'PIC Bengkel Rekanan',
    dprd_verifikator: 'Admin DPRD Verifikator',
};

/** Compresses camera photos client-side before upload so Supabase 1 GB free tier lasts 3+ years... */
export async function compressImageFile(file: File, maxWidth = 1280, quality = 0.76): Promise<File> {
    if (!file.type.startsWith('image/') || file.type === 'image/gif') {
        return file;
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
            } else {
                reject(new Error('Gagal membaca file gambar.'));
            }
        };
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Gambar tidak dapat diproses.'));
        el.src = dataUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        return file;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', quality);
    });

    if (!blob || blob.size >= file.size) {
        return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'bukti';
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

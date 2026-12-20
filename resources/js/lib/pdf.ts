import type { jsPDF as JsPdfType } from 'jspdf';
import {
    CATEGORY_LABELS,
    EVIDENCE_LABELS,
    formatDate,
    formatDateTime,
    formatFileSize,
    formatKm,
    formatRupiah,
    SIGNATURE_LABELS,
    STATUS_LABELS,
} from './format';
import type { ServiceRequest, ServiceStatus, VehicleQuota } from '../types/ebengkel';

type Rgb = [number, number, number];

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2; // 182 mm

const C = {
    ink: [15, 23, 42] as Rgb,
    inkSecondary: [71, 85, 105] as Rgb,
    muted: [100, 116, 139] as Rgb,
    line: [203, 213, 225] as Rgb,
    lineSoft: [226, 232, 240] as Rgb,
    tint: [248, 250, 252] as Rgb,
    tintAlt: [241, 245, 249] as Rgb,
    brand: [59, 30, 120] as Rgb,
    brandAccent: [109, 40, 217] as Rgb,
    brandTint: [245, 243, 255] as Rgb,
    brandInk: [76, 29, 149] as Rgb,
    plate: [185, 28, 28] as Rgb,
    okBg: [236, 253, 245] as Rgb,
    okInk: [6, 95, 70] as Rgb,
    okBar: [5, 150, 105] as Rgb,
    warnBg: [255, 251, 235] as Rgb,
    warnInk: [146, 64, 14] as Rgb,
    warnBar: [217, 119, 6] as Rgb,
    dangerBg: [254, 242, 242] as Rgb,
    dangerInk: [153, 27, 27] as Rgb,
    dangerBar: [220, 38, 38] as Rgb,
    white: [255, 255, 255] as Rgb,
};

async function loadPdfLibs() {
    const [{ jsPDF }, { default: autoTable }, { default: QRCode }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
        import('qrcode'),
    ]);
    return { jsPDF, autoTable, QRCode };
}

async function fetchAsDataUrl(url: string): Promise<string | null> {
    try {
        const res = await fetch(url, { credentials: 'include' });
        if (!res.ok) {
            return null;
        }
        const blob = await res.blob();
        return await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                if (typeof reader.result === 'string') {
                    resolve(reader.result);
                } else {
                    reject(new Error('read error'));
                }
            };
            reader.onerror = () => reject(new Error('read error'));
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

async function getImageDimensions(dataUrl: string): Promise<{ w: number; h: number } | null> {
    return await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
        img.onerror = () => resolve(null);
        img.src = dataUrl;
    });
}

function fitRect(
    srcW: number,
    srcH: number,
    boxW: number,
    boxH: number,
): { w: number; h: number; ox: number; oy: number } {
    const scale = Math.min(boxW / Math.max(1, srcW), boxH / Math.max(1, srcH));
    const w = srcW * scale;
    const h = srcH * scale;
    return { w, h, ox: (boxW - w) / 2, oy: (boxH - h) / 2 };
}

/** Converts non-negative integers into official Indonesian "terbilang" words for SPJ documents. */
export function terbilangRupiah(amount: number): string {
    const units = [
        '',
        'Satu',
        'Dua',
        'Tiga',
        'Empat',
        'Lima',
        'Enam',
        'Tujuh',
        'Delapan',
        'Sembilan',
        'Sepuluh',
        'Sebelas',
    ];

    const spell = (n: number): string => {
        const v = Math.floor(Math.abs(n));
        if (v < 12) {
            return units[v] ?? '';
        }
        if (v < 20) {
            return `${spell(v - 10)} Belas`;
        }
        if (v < 100) {
            return `${spell(Math.floor(v / 10))} Puluh ${spell(v % 10)}`.trim();
        }
        if (v < 200) {
            return `Seratus ${spell(v - 100)}`.trim();
        }
        if (v < 1000) {
            return `${spell(Math.floor(v / 100))} Ratus ${spell(v % 100)}`.trim();
        }
        if (v < 2000) {
            return `Seribu ${spell(v - 1000)}`.trim();
        }
        if (v < 1_000_000) {
            return `${spell(Math.floor(v / 1000))} Ribu ${spell(v % 1000)}`.trim();
        }
        if (v < 1_000_000_000) {
            return `${spell(Math.floor(v / 1_000_000))} Juta ${spell(v % 1_000_000)}`.trim();
        }
        if (v < 1_000_000_000_000) {
            return `${spell(Math.floor(v / 1_000_000_000))} Miliar ${spell(v % 1_000_000_000)}`.trim();
        }
        return `${spell(Math.floor(v / 1_000_000_000_000))} Triliun ${spell(v % 1_000_000_000_000)}`.trim();
    };

    const rounded = Math.round(amount);
    if (rounded === 0) {
        return 'Nol Rupiah';
    }
    return `${spell(rounded).replace(/\s+/g, ' ').trim()} Rupiah`;
}

function humanStatus(raw: string | null | undefined): string {
    if (!raw) {
        return '-';
    }
    return STATUS_LABELS[raw as ServiceStatus] ?? raw;
}

function statusColors(status: ServiceStatus): { bg: Rgb; ink: Rgb } {
    switch (status) {
        case 'selesai':
            return { bg: C.okBg, ink: C.okInk };
        case 'ditolak':
        case 'dibatalkan':
            return { bg: C.dangerBg, ink: C.dangerInk };
        case 'diterima_bengkel':
        case 'dikerjakan':
        case 'menunggu_verifikasi':
            return { bg: C.warnBg, ink: C.warnInk };
        default:
            return { bg: C.brandTint, ink: C.brandInk };
    }
}

/** Draws the crisp vector four-point Gemini-inspired star mark native in jsPDF (infinite DPI). */
function drawBrandStar(doc: JsPdfType, cx: number, cy: number, r: number) {
    doc.setFillColor(...C.brandAccent);
    const k = r * 0.56;
    doc.path([
        { op: 'm', c: [cx, cy - r] },
        { op: 'c', c: [cx + r * 0.04, cy - k, cx + k, cy - r * 0.04, cx + r, cy] },
        { op: 'c', c: [cx + k, cy + r * 0.04, cx + r * 0.04, cy + k, cx, cy + r] },
        { op: 'c', c: [cx - r * 0.04, cy + k, cx - k, cy + r * 0.04, cx - r, cy] },
        { op: 'c', c: [cx - k, cy - r * 0.04, cx - r * 0.04, cy - k, cx, cy - r] },
        { op: 'h', c: [] },
    ]);
    doc.fill();
}

function drawStatusPill(doc: JsPdfType, label: string, xRight: number, yCenter: number, bg: Rgb, ink: Rgb) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    const w = Math.max(20, doc.getTextWidth(label) + 7);
    const h = 5.4;
    const x = xRight - w;
    doc.setFillColor(...bg);
    doc.roundedRect(x, yCenter - h / 2, w, h, 2.7, 2.7, 'F');
    doc.setTextColor(...ink);
    doc.text(label, x + w / 2, yCenter + 1.0, { align: 'center' });
    return w;
}

function drawPlateBadge(doc: JsPdfType, nopol: string, x: number, y: number, h = 8.4): number {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const w = Math.max(28, doc.getTextWidth(nopol) + 9);
    doc.setFillColor(...C.plate);
    doc.roundedRect(x, y, w, h, 1.8, 1.8, 'F');
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.35);
    doc.roundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 1.2, 1.2, 'S');
    doc.setTextColor(...C.white);
    doc.text(nopol, x + w / 2, y + h / 2 + 1.4, { align: 'center' });
    return w;
}

function drawSectionHeading(doc: JsPdfType, number: string, title: string, y: number) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setFillColor(...C.brandTint);
    doc.roundedRect(MARGIN, y - 3.6, 6.4, 4.8, 1.2, 1.2, 'F');
    doc.setTextColor(...C.brandInk);
    doc.text(number, MARGIN + 3.2, y - 0.3, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...C.ink);
    doc.text(title.toUpperCase(), MARGIN + 8.6, y - 0.2);

    doc.setDrawColor(...C.lineSoft);
    doc.setLineWidth(0.3);
    const tw = doc.getTextWidth(title.toUpperCase());
    doc.line(MARGIN + 11.2 + tw, y - 1.2, PAGE_W - MARGIN, y - 1.2);
}

/** Official letterhead (kop) with double architectural bar, vector mark, ticket code, and status pill. */
function drawOfficialHeader(
    doc: JsPdfType,
    req: ServiceRequest,
    docLabel: string,
    subLabel: string,
    compact = false,
): number {
    // Top institutional accent rules...
    doc.setFillColor(...C.brand);
    doc.rect(0, 0, PAGE_W, 3.2, 'F');
    doc.setFillColor(...C.brandAccent);
    doc.rect(0, 3.2, PAGE_W, 0.8, 'F');

    drawBrandStar(doc, MARGIN + 4.4, 15.2, 4.4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.8);
    doc.setTextColor(...C.ink);
    doc.text('SEKRETARIAT DPRD KOTA SURABAYA', MARGIN + 11.2, 14.4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...C.inkSecondary);
    doc.text(`E-Bengkel · Pemeliharaan Kendaraan Dinas · TA ${req.tahun_anggaran}`, MARGIN + 11.2, 19);

    // Right ticket identifier & status pill...
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...C.muted);
    doc.text('KODE TIKET', PAGE_W - MARGIN, 12.2, { align: 'right' });

    doc.setFont('courier', 'bold');
    doc.setFontSize(10.2);
    doc.setTextColor(...C.brand);
    doc.text(req.kode_tiket, PAGE_W - MARGIN, 16.8, { align: 'right' });

    const sc = statusColors(req.status);
    drawStatusPill(doc, STATUS_LABELS[req.status].toUpperCase(), PAGE_W - MARGIN, 21.6, sc.bg, sc.ink);

    // Double rule under kop...
    doc.setDrawColor(...C.brand);
    doc.setLineWidth(0.55);
    doc.line(MARGIN, 26.2, PAGE_W - MARGIN, 26.2);
    doc.setDrawColor(...C.line);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, 27.3, PAGE_W - MARGIN, 27.3);

    // Document title band...
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(compact ? 12.2 : 14);
    doc.setTextColor(...C.ink);
    doc.text(docLabel, MARGIN, compact ? 35 : 37);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...C.muted);
    doc.text(subLabel, MARGIN, compact ? 39.6 : 41.8);

    return compact ? 45 : 47;
}

function drawQrCard(doc: JsPdfType, qrDataUrl: string, x: number, y: number, size = 21) {
    const pad = 1.6;
    const cardW = size + pad * 2;
    const cardH = size + pad * 2 + 4.4;
    doc.setFillColor(...C.white);
    doc.setDrawColor(...C.line);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardW, cardH, 2, 2, 'FD');
    doc.addImage(qrDataUrl, 'PNG', x + pad, y + pad, size, size);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(...C.muted);
    doc.text('VERIFIKASI TIKET', x + cardW / 2, y + pad + size + 2.9, { align: 'center' });
}

function drawVehicleBanner(doc: JsPdfType, req: ServiceRequest, y: number, maxW: number): number {
    const h = 19.5;
    doc.setFillColor(...C.tint);
    doc.setDrawColor(...C.lineSoft);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, maxW, h, 2.2, 2.2, 'FD');

    const nopol = req.vehicle?.nopol_utama ?? '-';
    const plateW = drawPlateBadge(doc, nopol, MARGIN + 3.6, y + 5.5, 8.6);

    const tx = MARGIN + 3.6 + plateW + 4.2;
    const availW = maxW - (tx - MARGIN) - 3.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...C.ink);
    const makeLine = req.vehicle?.merk_tipe ?? 'Kendaraan Dinas';
    doc.text(makeLine, tx, y + 7.2);

    if (req.vehicle?.nopol_alternatif) {
        const makeW = doc.getTextWidth(makeLine);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.4);
        doc.setTextColor(...C.muted);
        doc.text(`(Alt: ${req.vehicle.nopol_alternatif})`, tx + makeW + 2, y + 7.2);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...C.inkSecondary);
    const jenisText = doc.splitTextToSize(req.vehicle?.jenis_kendaraan ?? '-', availW)[0] ?? '-';
    doc.text(jenisText, tx, y + 11.7);

    doc.setFont('courier', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...C.muted);
    doc.text(`REG: ${req.vehicle?.no_register ?? '-'}`, tx, y + 15.8);

    return y + h;
}

function drawMetaGrid(
    doc: JsPdfType,
    pairs: Array<[string, string]>,
    y: number,
    cols = 2,
    gapX = 6,
    compact = false,
): number {
    const colW = (CONTENT_W - gapX * (cols - 1)) / cols;
    let curY = y;

    for (let i = 0; i < pairs.length; i += cols) {
        let rowMaxH = compact ? 8.2 : 9.5;
        const measured = pairs.slice(i, i + cols).map(([label, value]) => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.2);
            const lines = doc.splitTextToSize(value || '-', colW - 1) as string[];
            const cellH = (compact ? 4.0 : 4.6) + lines.length * 3.6 + (compact ? 1.2 : 1.8);
            if (cellH > rowMaxH) {
                rowMaxH = cellH;
            }
            return { label, lines };
        });

        measured.forEach((cell, colIdx) => {
            const x = MARGIN + colIdx * (colW + gapX);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.4);
            doc.setTextColor(...C.muted);
            doc.text(cell.label.toUpperCase(), x, curY + (compact ? 2.8 : 3.2));

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.3);
            doc.setTextColor(...C.ink);
            doc.text(cell.lines, x, curY + (compact ? 6.4 : 7.2));

            doc.setDrawColor(...C.lineSoft);
            doc.setLineWidth(0.25);
            doc.line(x, curY + rowMaxH - 0.5, x + colW, curY + rowMaxH - 0.5);
        });

        curY += rowMaxH + (compact ? 1.0 : 1.8);
    }

    return curY;
}

function drawQuotePanel(
    doc: JsPdfType,
    label: string,
    body: string,
    y: number,
    accent: Rgb = C.brandAccent,
    extraNote?: string | null,
): number {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const bodyLines = doc.splitTextToSize(body.trim() || '-', CONTENT_W - 11) as string[];
    const noteLines = extraNote?.trim() ? (doc.splitTextToSize(extraNote.trim(), CONTENT_W - 11) as string[]) : [];
    const h = 8.4 + bodyLines.length * 4.0 + (noteLines.length > 0 ? 4.2 + noteLines.length * 3.6 : 0) + 3.4;

    doc.setFillColor(...C.tint);
    doc.roundedRect(MARGIN, y, CONTENT_W, h, 2, 2, 'F');
    doc.setFillColor(...accent);
    doc.roundedRect(MARGIN, y, 2.2, h, 1, 1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...C.muted);
    doc.text(label.toUpperCase(), MARGIN + 6, y + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...C.ink);
    doc.text(bodyLines, MARGIN + 6, y + 9.6);

    if (noteLines.length > 0) {
        const ny = y + 9.6 + bodyLines.length * 4.0 + 1.2;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.6);
        doc.setTextColor(...C.inkSecondary);
        doc.text(noteLines, MARGIN + 6, ny);
    }

    return y + h;
}

async function drawSignatureColumn(
    doc: JsPdfType,
    reqId: number,
    opts: {
        x: number;
        y: number;
        w: number;
        topCaption: string;
        roleLabel: string;
        sig?: NonNullable<ServiceRequest['signatures']>[number];
        fallbackName?: string;
        fallbackSubtitle?: string;
    },
) {
    const cx = opts.x + opts.w / 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...C.inkSecondary);
    doc.text(opts.topCaption, cx, opts.y, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...C.ink);
    doc.text(opts.roleLabel, cx, opts.y + 4.4, { align: 'center' });

    const signBoxTop = opts.y + 6.5;
    const signBoxH = 18;

    if (opts.sig) {
        const sigData = await fetchAsDataUrl(`/service-requests/${reqId}/signatures/${opts.sig.id}`);
        if (sigData) {
            const dims = await getImageDimensions(sigData);
            const fit = dims
                ? fitRect(dims.w, dims.h, opts.w - 10, signBoxH)
                : { w: 42, h: 15, ox: (opts.w - 42) / 2, oy: 1.5 };
            try {
                doc.addImage(sigData, 'PNG', opts.x + 5 + fit.ox, signBoxTop + fit.oy, fit.w, fit.h);
            } catch {
                // Keep clean blank signature space if decoding fails...
            }
        }
    }

    const lineY = signBoxTop + signBoxH + 1.5;
    doc.setDrawColor(...C.inkSecondary);
    doc.setLineWidth(0.3);
    doc.line(opts.x + 8, lineY, opts.x + opts.w - 8, lineY);

    const displayName =
        opts.sig?.nama_penandatangan ?? opts.fallbackName ?? '..........................................';
    doc.setFont('helvetica', opts.sig ? 'bold' : 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...(opts.sig ? C.ink : C.muted));
    doc.text(displayName, cx, lineY + 4.4, { align: 'center' });

    const sub = opts.sig
        ? [opts.sig.jabatan, `Tertanda: ${formatDateTime(opts.sig.signed_at)}`].filter(Boolean).join(' · ')
        : (opts.fallbackSubtitle ?? '');
    if (sub) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.6);
        doc.setTextColor(...C.muted);
        doc.text(sub, cx, lineY + 8.1, { align: 'center' });
    }
}

function applyFooters(doc: JsPdfType, kodeTiket: string) {
    const total = doc.getNumberOfPages();
    const printedAt = formatDateTime(new Date().toISOString());

    for (let i = 1; i <= total; i += 1) {
        doc.setPage(i);
        doc.setDrawColor(...C.lineSoft);
        doc.setLineWidth(0.25);
        doc.line(MARGIN, PAGE_H - 13, PAGE_W - MARGIN, PAGE_H - 13);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(...C.muted);
        doc.text(
            `E-Bengkel · Sekretariat DPRD Kota Surabaya  |  ${kodeTiket}  |  Dicetak ${printedAt}`,
            MARGIN,
            PAGE_H - 8.6,
        );
        doc.setFont('helvetica', 'bold');
        doc.text(`Halaman ${i} dari ${total}`, PAGE_W - MARGIN, PAGE_H - 8.6, { align: 'right' });
    }
}

/** Generates official Surat Permohonan Servis PDF (clean single-page A4 institutional layout). */
export async function buildPermohonanPdf(req: ServiceRequest, quotas: VehicleQuota[]): Promise<File> {
    const { jsPDF, autoTable, QRCode } = await loadPdfLibs();
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });

    drawOfficialHeader(
        doc,
        req,
        'SURAT PERMOHONAN SERVIS',
        `Formulir Pengajuan Pemeliharaan Kendaraan Dinas · Tahun Anggaran ${req.tahun_anggaran}`,
    );

    const qrDataUrl = await QRCode.toDataURL(`${window.location.origin}/service-requests/${req.id}`, {
        width: 220,
        margin: 0,
        color: { dark: '#0f172a', light: '#ffffff' },
    });
    const qrCardW = 24.2;
    drawQrCard(doc, qrDataUrl, PAGE_W - MARGIN - qrCardW, 30.8, 21);

    // Vehicle highlight strip beside QR verification card...
    let y = drawVehicleBanner(doc, req, 47.5, CONTENT_W - qrCardW - 4.5) + 7.5;

    drawSectionHeading(doc, '01', 'Rincian Pengajuan & Bengkel Pelaksana', y);
    y += 4.2;

    const workshopDetail = [req.workshop?.nama ?? '-', req.workshop?.alamat].filter(Boolean).join('\n');
    const kategoriLabel = req.is_darurat ? 'Darurat (Kuota Rusak Berat)' : CATEGORY_LABELS[req.kategori];

    y = drawMetaGrid(
        doc,
        [
            ['Tanggal Masuk', formatDateTime(req.tanggal_masuk)],
            ['Bengkel Rekanan', workshopDetail],
            ['Nama Pengemudi', req.nama_driver],
            [
                'Kontak / PIC Bengkel',
                [req.workshop?.nama_pic, req.workshop?.telepon].filter(Boolean).join(' · ') || '-',
            ],
            ['Odometer / KM Masuk', formatKm(req.km_servis)],
            ['Kategori Servis', kategoriLabel],
            ['Estimasi Waktu', req.estimasi_waktu ?? 'Menunggu konfirmasi bengkel'],
            ['Status Tiket', STATUS_LABELS[req.status]],
        ],
        y,
    );

    if (req.alasan_km_turun) {
        y += 1.5;
        y = drawQuotePanel(doc, 'Catatan Koreksi Odometer', req.alasan_km_turun, y, C.warnBar);
    }

    y += 5.5;
    drawSectionHeading(doc, '02', 'Keluhan / Permintaan Pekerjaan', y);
    y += 4.2;
    y = drawQuotePanel(
        doc,
        'Uraian Kerusakan / Kebutuhan Servis',
        req.keluhan,
        y,
        req.is_darurat ? C.dangerBar : C.brandAccent,
        req.catatan_bengkel ? `Catatan bengkel: ${req.catatan_bengkel}` : null,
    );

    y += 7;
    drawSectionHeading(doc, '03', `Status Alokasi Kuota Tahun ${req.tahun_anggaran}`, y);

    const categoryOrder: Record<VehicleQuota['kategori'], number> = { ringan: 0, sedang: 1, berat: 2 };
    const sortedQuotas = [...quotas].sort((a, b) => categoryOrder[a.kategori] - categoryOrder[b.kategori]);
    const quotaRows = sortedQuotas.map((q) => {
        const sisa = Math.max(0, q.kuota_total - q.kuota_terpakai);
        const pct = q.kuota_total > 0 ? Math.min(100, Math.round((q.kuota_terpakai / q.kuota_total) * 100)) : 0;
        return [
            CATEGORY_LABELS[q.kategori],
            `${q.kuota_total} kali`,
            `${q.kuota_terpakai} kali`,
            `${sisa} kali`,
            `${pct}%`,
        ];
    });

    autoTable(doc, {
        startY: y + 3.8,
        margin: { left: MARGIN, right: MARGIN },
        theme: 'plain',
        styles: {
            font: 'helvetica',
            fontSize: 8.3,
            cellPadding: { top: 3, right: 3, bottom: 3, left: 3 },
            textColor: C.ink,
            lineColor: C.lineSoft,
            lineWidth: { bottom: 0.25 },
        },
        headStyles: {
            fillColor: C.tintAlt,
            textColor: C.inkSecondary,
            fontStyle: 'bold',
            fontSize: 7.4,
            lineColor: C.line,
            lineWidth: { top: 0.35, bottom: 0.35 },
        },
        columnStyles: {
            0: { cellWidth: 46, fontStyle: 'bold' },
            1: { halign: 'center', cellWidth: 28 },
            2: { halign: 'center', cellWidth: 28 },
            3: { halign: 'center', cellWidth: 28, fontStyle: 'bold' },
            4: { halign: 'right', cellWidth: 52 },
        },
        head: [['KATEGORI', 'ALOKASI', 'TERPAKAI', 'SISA', 'UTILISASI']],
        body: quotaRows,
        didParseCell: (data) => {
            if (data.section === 'head' && data.column.index === 4) {
                data.cell.styles.halign = 'left';
            }
        },
        didDrawCell: (data) => {
            if (data.section === 'body' && data.column.index === 4) {
                const q = sortedQuotas[data.row.index];
                if (!q) {
                    return;
                }
                const pct = q.kuota_total > 0 ? Math.min(1, q.kuota_terpakai / q.kuota_total) : 0;
                const barW = 34;
                const barH = 2.4;
                const bx = data.cell.x + 2;
                const by = data.cell.y + (data.cell.height - barH) / 2;
                doc.setFillColor(...C.lineSoft);
                doc.roundedRect(bx, by, barW, barH, 1.2, 1.2, 'F');
                if (pct > 0) {
                    const color = pct >= 1 ? C.dangerBar : pct >= 0.7 ? C.warnBar : C.brandAccent;
                    doc.setFillColor(...color);
                    doc.roundedRect(bx, by, Math.max(2, barW * pct), barH, 1.2, 1.2, 'F');
                }
            }
        },
    });

    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 32) + 18;

    if (y > 235) {
        doc.addPage();
        y = 26;
    }

    drawSectionHeading(doc, '04', 'Lembar Pengesahan', y);
    y += 9;

    const bengkelSig = req.signatures?.find((s) => s.role_ttd === 'bengkel_pic');
    const dprdSig = req.signatures?.find((s) => s.role_ttd === 'dprd_pengaju');
    const colW = 78;

    await drawSignatureColumn(doc, req.id, {
        x: MARGIN + 4,
        y,
        w: colW,
        topCaption: dprdSig ? `Surabaya, ${formatDate(dprdSig.signed_at)}` : 'Pengemudi / Penyerah Unit,',
        roleLabel: dprdSig ? SIGNATURE_LABELS.dprd_pengaju : 'Pengemudi Kendaraan Dinas',
        sig: dprdSig,
        fallbackName: req.nama_driver,
        fallbackSubtitle: 'Tanda tangan basah / penerimaan',
    });

    await drawSignatureColumn(doc, req.id, {
        x: PAGE_W - MARGIN - colW - 4,
        y,
        w: colW,
        topCaption: `Surabaya, ${formatDate(bengkelSig?.signed_at ?? req.tanggal_masuk)}`,
        roleLabel: SIGNATURE_LABELS.bengkel_pic,
        sig: bengkelSig,
        fallbackName: req.workshop?.nama_pic ?? undefined,
        fallbackSubtitle: req.workshop?.nama ?? 'Bengkel Rekanan',
    });

    applyFooters(doc, req.kode_tiket);

    const blob = doc.output('blob');
    return new File([blob], `Permohonan-${req.kode_tiket}.pdf`, { type: 'application/pdf' });
}

/** Generates audit-ready Berita Acara & Bukti Servis PDF with ledger costs, terbilang, photos, and audit trail. */
export async function buildBuktiServisPdf(req: ServiceRequest): Promise<File> {
    const { jsPDF, autoTable, QRCode } = await loadPdfLibs();
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });

    drawOfficialHeader(
        doc,
        req,
        'BERITA ACARA & BUKTI SERVIS',
        `Dokumen Pertanggungjawaban Pemeliharaan Kendaraan Dinas · Tahun Anggaran ${req.tahun_anggaran}`,
    );

    const qrDataUrl = await QRCode.toDataURL(`${window.location.origin}/service-requests/${req.id}`, {
        width: 220,
        margin: 0,
        color: { dark: '#0f172a', light: '#ffffff' },
    });
    const qrCardW = 24.2;
    drawQrCard(doc, qrDataUrl, PAGE_W - MARGIN - qrCardW, 30.8, 21);

    let y = drawVehicleBanner(doc, req, 47.5, CONTENT_W - qrCardW - 4.5) + 5;

    // 3-KPI executive summary band...
    const kpiH = 14.5;
    const kpiW = CONTENT_W / 3;
    doc.setFillColor(...C.brandTint);
    doc.setDrawColor(...C.lineSoft);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, CONTENT_W, kpiH, 2.2, 2.2, 'FD');

    doc.setDrawColor(...C.line);
    doc.line(MARGIN + kpiW, y + 2.8, MARGIN + kpiW, y + kpiH - 2.8);
    doc.line(MARGIN + kpiW * 2, y + 2.8, MARGIN + kpiW * 2, y + kpiH - 2.8);

    const kpis: Array<[string, string, Rgb]> = [
        ['TOTAL BIAYA TERCATAT', formatRupiah(req.total_biaya), C.brand],
        ['ODOMETER MASUK', formatKm(req.km_servis), C.ink],
        [
            req.tanggal_selesai ? 'TANGGAL SELESAI' : 'STATUS SAAT INI',
            req.tanggal_selesai ? formatDate(req.tanggal_selesai) : STATUS_LABELS[req.status],
            req.status === 'selesai' ? C.okInk : C.ink,
        ],
    ];
    kpis.forEach(([label, val, color], idx) => {
        const kx = MARGIN + idx * kpiW + 4.5;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.1);
        doc.setTextColor(...C.muted);
        doc.text(label, kx, y + 5.1);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(idx === 0 ? 11 : 9.8);
        doc.setTextColor(...color);
        doc.text(val, kx, y + 10.9);
    });

    y += kpiH + 5;
    drawSectionHeading(doc, '01', 'Identitas Transaksi & Pelaksana', y);
    y += 3;

    y = drawMetaGrid(
        doc,
        [
            ['Bengkel Rekanan', [req.workshop?.nama ?? '-', req.workshop?.alamat].filter(Boolean).join('\n')],
            [
                'PIC / Telepon Bengkel',
                [req.workshop?.nama_pic, req.workshop?.telepon].filter(Boolean).join(' · ') || '-',
            ],
            ['Nama Pengemudi', req.nama_driver],
            ['Kategori Servis', req.is_darurat ? 'Darurat (Rusak Berat)' : CATEGORY_LABELS[req.kategori]],
            ['Tanggal Masuk', formatDateTime(req.tanggal_masuk)],
            ['Tanggal Selesai', formatDateTime(req.tanggal_selesai)],
        ],
        y,
        2,
        6,
        true,
    );

    y += 1.4;
    y = drawQuotePanel(
        doc,
        'Keluhan / Uraian Pekerjaan',
        req.keluhan,
        y,
        req.is_darurat ? C.dangerBar : C.brandAccent,
        req.catatan_bengkel ? `Catatan bengkel: ${req.catatan_bengkel}` : null,
    );

    y += 5;
    drawSectionHeading(doc, '02', 'Rincian Biaya Suku Cadang & Jasa', y);

    const items = req.items ?? [];
    const partSubtotal = items.filter((i) => i.jenis === 'part').reduce((sum, i) => sum + i.subtotal, 0);
    const jasaSubtotal = items.filter((i) => i.jenis === 'jasa').reduce((sum, i) => sum + i.subtotal, 0);

    const itemRows =
        items.length > 0
            ? items.map((item, idx) => [
                  String(idx + 1),
                  item.nama_item,
                  item.jenis === 'part' ? 'Suku Cadang' : 'Jasa',
                  String(item.qty),
                  formatRupiah(item.harga_satuan),
                  formatRupiah(item.subtotal),
              ])
            : [['-', 'Belum ada rincian item tercatat.', '-', '-', '-', '-']];

    autoTable(doc, {
        startY: y + 3.0,
        margin: { left: MARGIN, right: MARGIN },
        theme: 'plain',
        styles: {
            font: 'helvetica',
            fontSize: 8.1,
            cellPadding: { top: 2.2, right: 2.5, bottom: 2.2, left: 2.5 },
            textColor: C.ink,
            lineColor: C.lineSoft,
            lineWidth: { bottom: 0.2 },
        },
        alternateRowStyles: { fillColor: C.tint },
        headStyles: {
            fillColor: C.brand,
            textColor: C.white,
            fontStyle: 'bold',
            fontSize: 7.1,
        },
        columnStyles: {
            0: { halign: 'center', cellWidth: 10 },
            1: { cellWidth: 74 },
            2: { halign: 'center', cellWidth: 24 },
            3: { halign: 'center', cellWidth: 12 },
            4: { halign: 'right', cellWidth: 30 },
            5: { halign: 'right', cellWidth: 32, fontStyle: 'bold' },
        },
        head: [['NO', 'URAIAN SUKU CADANG / JASA', 'JENIS', 'QTY', 'HARGA SATUAN', 'SUBTOTAL']],
        body: itemRows,
    });

    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30) + 2.6;

    if (y > 224) {
        doc.addPage();
        y = 22;
    }

    // Financial summary block right-aligned...
    const sumW = 76;
    const sumX = PAGE_W - MARGIN - sumW;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...C.inkSecondary);
    doc.text('Subtotal Suku Cadang', sumX, y + 3.6);
    doc.text(formatRupiah(partSubtotal), PAGE_W - MARGIN, y + 3.6, { align: 'right' });

    doc.text('Subtotal Jasa Perbaikan', sumX, y + 8.0);
    doc.text(formatRupiah(jasaSubtotal), PAGE_W - MARGIN, y + 8.0, { align: 'right' });

    doc.setFillColor(...C.brandTint);
    doc.roundedRect(sumX - 2, y + 10.5, sumW + 2, 8.6, 1.8, 1.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(...C.brand);
    doc.text('TOTAL BIAYA', sumX + 1.5, y + 16.0);
    doc.setFontSize(10);
    doc.text(formatRupiah(req.total_biaya), PAGE_W - MARGIN - 2, y + 16.1, { align: 'right' });

    // Terbilang box beside summary...
    const terbW = CONTENT_W - sumW - 6;
    doc.setFillColor(...C.tint);
    doc.setDrawColor(...C.lineSoft);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y + 0.8, terbW, 18.2, 1.8, 1.8, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.3);
    doc.setTextColor(...C.muted);
    doc.text('TERBILANG', MARGIN + 3.5, y + 5.2);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.1);
    doc.setTextColor(...C.ink);
    const terbLines = doc.splitTextToSize(terbilangRupiah(req.total_biaya), terbW - 7) as string[];
    doc.text(terbLines, MARGIN + 3.5, y + 10.0);

    y += 24;
    if (y > 246) {
        doc.addPage();
        y = 24;
    }

    drawSectionHeading(doc, '03', 'Tanda Tangan Digital & Pengesahan', y);
    y += 6.5;

    const roles: Array<'bengkel_pic' | 'dprd_pengaju' | 'dprd_verifikator'> = (
        ['bengkel_pic', 'dprd_pengaju', 'dprd_verifikator'] as const
    ).filter((role) => role === 'bengkel_pic' || req.signatures?.some((s) => s.role_ttd === role));

    if (roles.length === 1) {
        const bengkelSig = req.signatures?.find((s) => s.role_ttd === 'bengkel_pic');
        const colW = 78;
        await drawSignatureColumn(doc, req.id, {
            x: MARGIN + 4,
            y,
            w: colW,
            topCaption: 'Penerima Hasil Servis,',
            roleLabel: 'Pengemudi Kendaraan Dinas',
            fallbackName: req.nama_driver,
            fallbackSubtitle: 'Tanda tangan basah / serah terima',
        });
        await drawSignatureColumn(doc, req.id, {
            x: PAGE_W - MARGIN - colW - 4,
            y,
            w: colW,
            topCaption: `Surabaya, ${formatDate(bengkelSig?.signed_at ?? req.tanggal_selesai ?? req.tanggal_masuk)}`,
            roleLabel: SIGNATURE_LABELS.bengkel_pic,
            sig: bengkelSig,
            fallbackName: req.workshop?.nama_pic ?? undefined,
            fallbackSubtitle: req.workshop?.nama ?? 'Bengkel Rekanan',
        });
    } else {
        const colW = (CONTENT_W - 8 * (roles.length - 1)) / roles.length;
        for (let i = 0; i < roles.length; i += 1) {
            const role = roles[i];
            const sig = req.signatures?.find((s) => s.role_ttd === role);
            await drawSignatureColumn(doc, req.id, {
                x: MARGIN + i * (colW + 8),
                y,
                w: colW,
                topCaption: sig ? formatDate(sig.signed_at) : 'Mengetahui,',
                roleLabel: SIGNATURE_LABELS[role],
                sig,
                fallbackName: role === 'bengkel_pic' ? (req.workshop?.nama_pic ?? undefined) : undefined,
            });
        }
    }

    // Page 2+: High-resolution aspect-ratio-preserved photo evidence appendix...
    const photos = (req.evidences ?? []).filter((e) => e.mime_type.startsWith('image/'));
    const otherDocs = (req.evidences ?? []).filter((e) => !e.mime_type.startsWith('image/'));

    if (photos.length > 0 || otherDocs.length > 0) {
        doc.addPage();
        let py = drawOfficialHeader(
            doc,
            req,
            'LAMPIRAN DOKUMENTASI BUKTI KERJA',
            'Foto Odometer, Kondisi Sebelum/Sesudah Servis, Nota, dan Arsip Terlampir',
            true,
        );

        const cardW = (CONTENT_W - 6) / 2;
        const cardH = 82;
        const imgBoxH = 62;
        let col = 0;

        for (let idx = 0; idx < photos.length; idx += 1) {
            const ev = photos[idx];
            if (py + cardH > PAGE_H - 22) {
                doc.addPage();
                py = drawOfficialHeader(doc, req, 'LAMPIRAN DOKUMENTASI BUKTI KERJA (LANJUTAN)', req.kode_tiket, true);
                col = 0;
            }
            const px = MARGIN + col * (cardW + 6);

            doc.setFillColor(...C.white);
            doc.setDrawColor(...C.line);
            doc.setLineWidth(0.3);
            doc.roundedRect(px, py, cardW, cardH, 2.2, 2.2, 'FD');

            // Soft photo mat...
            doc.setFillColor(...C.tint);
            doc.roundedRect(px + 2.5, py + 2.5, cardW - 5, imgBoxH, 1.4, 1.4, 'F');

            const imgData = await fetchAsDataUrl(`/service-requests/${req.id}/evidences/${ev.id}`);
            if (imgData) {
                const dims = await getImageDimensions(imgData);
                const fit = dims
                    ? fitRect(dims.w, dims.h, cardW - 7, imgBoxH - 2)
                    : { w: cardW - 7, h: imgBoxH - 2, ox: 0, oy: 0 };
                const fmt = ev.mime_type.includes('png') ? 'PNG' : ev.mime_type.includes('webp') ? 'WEBP' : 'JPEG';
                try {
                    doc.addImage(imgData, fmt, px + 3.5 + fit.ox, py + 3.5 + fit.oy, fit.w, fit.h);
                } catch {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(7.5);
                    doc.setTextColor(...C.muted);
                    doc.text('Pratinjau tidak didukung', px + cardW / 2, py + 33, { align: 'center' });
                }
            }

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.2);
            doc.setTextColor(...C.ink);
            doc.text(`${idx + 1}. ${EVIDENCE_LABELS[ev.tipe]}`, px + 3.5, py + imgBoxH + 8.2);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.9);
            doc.setTextColor(...C.muted);
            const caption = `${ev.keterangan ?? ev.original_name} · ${formatFileSize(ev.size_bytes)}`;
            const capLine = doc.splitTextToSize(caption, cardW - 7)[0] ?? caption;
            doc.text(capLine, px + 3.5, py + imgBoxH + 12.6);

            if (col === 0) {
                col = 1;
            } else {
                col = 0;
                py += cardH + 6;
            }
        }

        if (col === 1) {
            py += cardH + 6;
        }

        if (otherDocs.length > 0) {
            if (py > PAGE_H - 60) {
                doc.addPage();
                py = drawOfficialHeader(doc, req, 'LAMPIRAN ARSIP DOKUMEN', req.kode_tiket, true);
            }
            drawSectionHeading(doc, 'A', 'Arsip Dokumen PDF Terlampir di Server', py + 4);
            autoTable(doc, {
                startY: py + 8,
                margin: { left: MARGIN, right: MARGIN },
                theme: 'plain',
                styles: { fontSize: 7.8, cellPadding: 2.5, lineColor: C.lineSoft, lineWidth: { bottom: 0.2 } },
                headStyles: { fillColor: C.tintAlt, textColor: C.inkSecondary, fontStyle: 'bold', fontSize: 7 },
                head: [['JENIS', 'NAMA FILE', 'UKURAN', 'DIUNGGAH']],
                body: otherDocs.map((d) => [
                    EVIDENCE_LABELS[d.tipe],
                    d.original_name,
                    formatFileSize(d.size_bytes),
                    formatDateTime(d.created_at),
                ]),
            });
        }
    }

    // Final page: clean human-readable audit trail...
    if (req.status_logs && req.status_logs.length > 0) {
        doc.addPage();
        const ay = drawOfficialHeader(
            doc,
            req,
            'RIWAYAT AUDIT STATUS TRANSAKSI',
            'Jejak Waktu Perubahan Status, Petugas Pelaksana, dan Catatan Sistem',
            true,
        );

        autoTable(doc, {
            startY: ay + 2,
            margin: { left: MARGIN, right: MARGIN },
            theme: 'plain',
            styles: {
                font: 'helvetica',
                fontSize: 8.1,
                cellPadding: { top: 3, right: 2.8, bottom: 3, left: 2.8 },
                textColor: C.ink,
                lineColor: C.lineSoft,
                lineWidth: { bottom: 0.25 },
            },
            alternateRowStyles: { fillColor: C.tint },
            headStyles: {
                fillColor: C.brand,
                textColor: C.white,
                fontStyle: 'bold',
                fontSize: 7.2,
            },
            columnStyles: {
                0: { cellWidth: 34 },
                1: { cellWidth: 46, fontStyle: 'bold' },
                2: { cellWidth: 38 },
                3: { cellWidth: 64 },
            },
            head: [['WAKTU', 'PERUBAHAN STATUS', 'PETUGAS', 'CATATAN']],
            body: req.status_logs.map((log) => [
                formatDateTime(log.created_at),
                log.from_status
                    ? `${humanStatus(log.from_status)} ke ${humanStatus(log.to_status)}`
                    : humanStatus(log.to_status),
                log.actor
                    ? `${log.actor.name}\n(${log.actor.role === 'dprd_admin' ? 'Admin DPRD' : 'PIC Bengkel'})`
                    : '-',
                log.catatan ?? '-',
            ]),
        });

        const endY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? ay + 35) + 10;
        doc.setFillColor(...C.tint);
        doc.setDrawColor(...C.lineSoft);
        doc.roundedRect(MARGIN, endY, CONTENT_W, 16, 2, 2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(...C.brand);
        doc.text('REFERENSI VERIFIKASI DOKUMEN', MARGIN + 4, endY + 5.8);
        doc.setFont('courier', 'normal');
        doc.setFontSize(7.4);
        doc.setTextColor(...C.inkSecondary);
        doc.text(
            `ID Tiket #${req.id}  ·  Kode ${req.kode_tiket}  ·  Tahun Anggaran ${req.tahun_anggaran}  ·  Total ${formatRupiah(req.total_biaya)}`,
            MARGIN + 4,
            endY + 11.2,
        );
    }

    applyFooters(doc, req.kode_tiket);

    const blob = doc.output('blob');
    return new File([blob], `Bukti-Servis-${req.kode_tiket}.pdf`, { type: 'application/pdf' });
}

import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import {
    IconAlert,
    IconCar,
    IconCheck,
    IconChevronRight,
    IconClipboard,
    IconClock,
    IconLogout,
    IconMoon,
    IconPlus,
    IconSun,
    IconUsers,
    IconWrench,
} from '../components/Icons';
import { PlateBadge } from '../components/PlateBadge';
import { QuotaStrip } from '../components/QuotaStrip';
import { StatusBadge } from '../components/StatusBadge';
import { AppLayout } from '../layouts/AppLayout';
import { formatKm, initialsOf } from '../lib/format';
import { useTheme } from '../lib/theme';
import type { ServiceRequest, SharedProps } from '../types/ebengkel';

interface Summary {
    tahun: number;
    total_kendaraan: number;
    total_kuota: number;
    kuota_terpakai: number;
    menunggu_verifikasi: number;
    diajukan: number;
    dalam_pengerjaan: number;
    selesai_tahun_ini: number;
}

interface WorkshopStat {
    id: number;
    nama: string;
    active_count: number;
    total_count: number;
}

interface LowQuotaVehicle {
    id: number;
    nopol_utama: string;
    merk_tipe: string;
    jenis_kendaraan: string;
    exhausted_categories: string[];
    ringan_sisa: number;
    ringan_total: number;
    sedang_sisa: number;
    sedang_total: number;
    berat_sisa: number;
    berat_total: number;
}

interface DashboardProps {
    summary: Summary;
    actionQueue: ServiceRequest[];
    lowQuotaVehicles: LowQuotaVehicle[];
    placeholderWorkshops: number;
    workshopStats: WorkshopStat[];
}

interface QuickMenuItem {
    href: string;
    label: string;
    icon: ReactNode;
    chipClass: string;
}

function shortWorkshopName(nama: string): string {
    return nama.replace(/\[.*?\]\s*/g, '').trim() || nama;
}

function getGreeting(): string {
    const h = new Date().getHours();
    if (h < 11) {
        return 'Selamat pagi';
    }
    if (h < 15) {
        return 'Selamat siang';
    }
    if (h < 18) {
        return 'Selamat sore';
    }
    return 'Selamat malam';
}

function getTodayLabel(): string {
    try {
        return new Intl.DateTimeFormat('id-ID', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        }).format(new Date());
    } catch {
        return '2026';
    }
}

export default function Dashboard({
    summary,
    actionQueue,
    lowQuotaVehicles,
    placeholderWorkshops,
    workshopStats,
}: DashboardProps) {
    const { authUser } = usePage<SharedProps>().props;
    const { isDark, toggleTheme } = useTheme();
    const isDprd = authUser?.role === 'dprd_admin';
    const firstName = authUser?.name.split(' ')[0] ?? 'Petugas';
    const activeTotal = summary.diajukan + summary.dalam_pengerjaan + summary.menunggu_verifikasi;
    const quotaPct =
        summary.total_kuota > 0 ? Math.min(100, Math.round((summary.kuota_terpakai / summary.total_kuota) * 100)) : 0;

    // Differentiated restrained tones (no repetitive identical pale-lavender circles)...
    const quickMenus: QuickMenuItem[] = isDprd
        ? [
              {
                  href: '/service-requests',
                  label: 'Tiket',
                  icon: <IconClipboard className="h-[22px] w-[22px]" filled />,
                  chipClass: 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-line',
              },
              {
                  href: '/vehicles',
                  label: 'Armada',
                  icon: <IconCar className="h-[22px] w-[22px]" filled />,
                  chipClass: 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-line',
              },
              {
                  href: '/vehicles?hanya_menipis=true',
                  label: 'Kuota Tipis',
                  icon: <IconAlert className="h-[22px] w-[22px]" />,
                  chipClass: 'bg-warn-tint text-warn',
              },
              {
                  href: '/workshops',
                  label: 'Bengkel',
                  icon: <IconWrench className="h-[22px] w-[22px]" filled />,
                  chipClass: 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-line',
              },
              {
                  href: '/users',
                  label: 'Akun',
                  icon: <IconUsers className="h-[22px] w-[22px]" filled />,
                  chipClass: 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-line',
              },
              {
                  href: '/service-requests?status=diajukan',
                  label: 'Diajukan',
                  icon: <IconClock className="h-[22px] w-[22px]" />,
                  chipClass: 'bg-brand-tint text-brand-on-tint',
              },
              {
                  href: '/service-requests?status=dikerjakan',
                  label: 'Dikerjakan',
                  icon: <IconWrench className="h-[22px] w-[22px]" />,
                  chipClass: 'bg-warn-tint text-warn',
              },
              {
                  href: '/service-requests?status=selesai',
                  label: 'Selesai',
                  icon: <IconCheck className="h-[22px] w-[22px]" />,
                  chipClass: 'bg-ok-tint text-ok',
              },
          ]
        : [
              {
                  href: '/service-requests/create',
                  label: 'Servis Baru',
                  icon: <IconPlus className="h-[22px] w-[22px]" />,
                  chipClass: 'bg-brand text-white',
              },
              {
                  href: '/service-requests',
                  label: 'Semua Tiket',
                  icon: <IconClipboard className="h-[22px] w-[22px]" filled />,
                  chipClass: 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-line',
              },
              {
                  href: '/service-requests?status=dikerjakan',
                  label: 'Dikerjakan',
                  icon: <IconWrench className="h-[22px] w-[22px]" />,
                  chipClass: 'bg-warn-tint text-warn',
              },
              {
                  href: '/service-requests?status=selesai',
                  label: 'Selesai',
                  icon: <IconCheck className="h-[22px] w-[22px]" />,
                  chipClass: 'bg-ok-tint text-ok',
              },
          ];

    return (
        <AppLayout title="Beranda">
            {/* Mobile flagship hero (deep obsidian-violet twilight, restrained and readable)... */}
            <section
                className="relative px-4 pt-[max(18px,env(safe-area-inset-top))] pb-10 text-white lg:hidden"
                style={{
                    background: 'linear-gradient(155deg, #1b1530 0%, #2f1b69 58%, #4c1d95 100%)',
                }}
            >
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <BrandLogo className="h-7 w-7 shrink-0" tone="bright" />
                        <span className="text-[20px] font-bold tracking-[-0.03em] text-white">E-Bengkel</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/24 active:scale-95"
                        >
                            {isDark ? (
                                <IconSun className="h-[19px] w-[19px]" />
                            ) : (
                                <IconMoon className="h-[19px] w-[19px]" />
                            )}
                        </button>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            aria-label="Keluar Akun"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/24 active:scale-95"
                        >
                            <IconLogout className="h-[19px] w-[19px]" />
                        </Link>
                    </div>
                </div>

                {/* Compact split role + identity card... */}
                <div className="mt-4 overflow-hidden rounded-[22px] bg-white/12 ring-1 ring-white/18">
                    <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                        <span className="text-[12px] font-semibold tracking-[0.02em] text-[#E4DFF5]">
                            {getGreeting()} · {isDprd ? 'Admin DPRD' : 'PIC Bengkel'}
                        </span>
                        <span className="text-[12px] font-medium text-[#E4DFF5]">{getTodayLabel()}</span>
                    </div>

                    <div className="flex items-center gap-3.5 bg-surface px-4 py-3.5 text-ink">
                        <span
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-canvas"
                            aria-hidden="true"
                        >
                            {initialsOf(authUser?.name ?? 'User')}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-[16px] font-bold tracking-[-0.015em] text-ink">
                                {authUser?.name ?? 'Petugas'}
                            </p>
                            <p className="mt-0.5 truncate text-[13px] text-ink-secondary">
                                @{authUser?.username} ·{' '}
                                {isDprd
                                    ? `${summary.total_kendaraan} unit dinas`
                                    : shortWorkshopName(authUser?.workshop_name ?? 'Bengkel Rekanan')}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Clean content sheet rising smoothly over the mobile hero... */}
            <div className="relative z-10 -mt-5 rounded-t-[28px] bg-canvas px-4 pt-6 lg:mt-0 lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-0">
                {/* Desktop executive header... */}
                <header className="mb-7 hidden items-end justify-between gap-4 lg:flex">
                    <div className="min-w-0">
                        <h1 className="truncate text-[34px] font-bold leading-none tracking-[-0.035em] text-ink">
                            Halo, {firstName}
                        </h1>
                        <p className="mt-2 text-[15px] text-ink-secondary">
                            {isDprd
                                ? `${summary.total_kendaraan} kendaraan dinas · Tahun anggaran ${summary.tahun}`
                                : shortWorkshopName(authUser?.workshop_name ?? 'Bengkel Rekanan')}
                        </p>
                    </div>

                    {!isDprd && (
                        <Link href="/service-requests/create" className="btn-primary shrink-0">
                            <IconPlus className="h-4 w-4" />
                            <span>Input Servis Baru</span>
                        </Link>
                    )}
                </header>

                {/* Mobile Menu Utama (circular quick actions with generous readable labels)... */}
                <section aria-label="Menu Utama" className="mb-5 lg:hidden">
                    <h2 className="mb-3.5 px-0.5 text-[18px] font-bold tracking-[-0.02em] text-ink">Menu Utama</h2>
                    <div className="grid grid-cols-4 gap-x-2 gap-y-4">
                        {quickMenus.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="flex flex-col items-center gap-2 text-center transition-transform active:scale-95"
                            >
                                <span
                                    className={`flex h-[54px] w-[54px] items-center justify-center rounded-full ${item.chipClass}`}
                                >
                                    {item.icon}
                                </span>
                                <span className="text-[12.5px] font-medium leading-tight text-ink">{item.label}</span>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* Quiet inline notice for placeholder workshops (no giant screaming banner)... */}
                {isDprd && placeholderWorkshops > 0 && (
                    <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-warn-tint px-4 py-3 text-[13.5px] text-warn">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-warn" aria-hidden="true" />
                            <span className="truncate font-medium">
                                {placeholderWorkshops} bengkel masih placeholder
                            </span>
                        </div>
                        <Link
                            href="/workshops"
                            className="inline-flex min-h-[34px] shrink-0 items-center rounded-full bg-surface px-3.5 text-[12.5px] font-semibold text-warn transition-transform hover:bg-surface-inset active:scale-95"
                        >
                            Lengkapi
                        </Link>
                    </div>
                )}

                {/* Unified hairline-divided summary strip (2x2 on mobile, 4-col on desktop — zero card soup!)... */}
                <section
                    aria-label="Ringkasan status tahun berjalan"
                    className="panel mb-6 grid grid-cols-2 overflow-hidden rounded-[22px] lg:mb-7 lg:grid-cols-[1.45fr_1fr_1fr_1fr]"
                >
                    <Link
                        href={isDprd ? '/vehicles' : '/service-requests'}
                        className="flex flex-col justify-between border-r border-b border-line p-4 transition-colors hover:bg-surface-inset/50 active:bg-surface-inset sm:p-5 lg:border-b-0 lg:p-6"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-medium text-ink-muted">
                                {isDprd ? `Kuota ${summary.tahun}` : 'Tiket Aktif'}
                            </span>
                            {isDprd && (
                                <span className="text-[12.5px] font-semibold text-brand-on-tint tabular-nums">
                                    {quotaPct}%
                                </span>
                            )}
                        </div>
                        <p className="mt-2.5 text-[30px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[34px]">
                            {isDprd ? (
                                <>
                                    {summary.kuota_terpakai}
                                    <span className="text-[19px] font-medium text-ink-muted sm:text-[21px]">
                                        /{summary.total_kuota}
                                    </span>
                                </>
                            ) : (
                                activeTotal
                            )}
                        </p>
                        {isDprd && (
                            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-inset">
                                <div className="h-full rounded-full bg-brand" style={{ width: `${quotaPct}%` }} />
                            </div>
                        )}
                    </Link>

                    <Link
                        href="/service-requests?status=diajukan"
                        className="flex flex-col justify-between border-b border-line p-4 transition-colors hover:bg-surface-inset/50 active:bg-surface-inset sm:p-5 lg:border-r lg:border-b-0 lg:p-6"
                    >
                        <span className="flex items-center gap-2 text-[13px] font-medium text-ink-muted">
                            <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
                            Baru Diajukan
                        </span>
                        <p className="mt-2.5 text-[30px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[34px]">
                            {summary.diajukan}
                        </p>
                    </Link>

                    <Link
                        href="/service-requests?status=dikerjakan"
                        className="flex flex-col justify-between border-r border-line p-4 transition-colors hover:bg-surface-inset/50 active:bg-surface-inset sm:p-5 lg:p-6"
                    >
                        <span className="flex items-center gap-2 text-[13px] font-medium text-ink-muted">
                            <span className="h-2 w-2 rounded-full bg-warn" aria-hidden="true" />
                            Dikerjakan
                        </span>
                        <p className="mt-2.5 text-[30px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[34px]">
                            {summary.dalam_pengerjaan}
                        </p>
                    </Link>

                    <Link
                        href="/service-requests?status=selesai"
                        className="flex flex-col justify-between p-4 transition-colors hover:bg-surface-inset/50 active:bg-surface-inset sm:p-5 lg:p-6"
                    >
                        <span className="flex items-center gap-2 text-[13px] font-medium text-ink-muted">
                            <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
                            Selesai {summary.tahun}
                        </span>
                        <p className="mt-2.5 text-[30px] font-bold leading-none tracking-[-0.03em] text-ok tabular-nums sm:text-[34px]">
                            {summary.selesai_tahun_ini}
                        </p>
                    </Link>
                </section>

                <div className={`grid gap-5 sm:gap-6 ${isDprd ? 'lg:grid-cols-[1.55fr_1fr]' : ''}`}>
                    <section className="panel overflow-hidden rounded-[22px]">
                        <div className="border-b border-line px-4 py-3.5 sm:px-5 sm:py-4">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
                                    Antrean Servis Aktif
                                </h2>
                                <Link
                                    href="/service-requests"
                                    className="inline-flex min-h-[34px] items-center rounded-full px-3 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-inset hover:text-ink"
                                >
                                    Lihat semua
                                </Link>
                            </div>

                            {/* Integrated workshop quick-filter row inside the queue card... */}
                            {isDprd && workshopStats.length > 0 && (
                                <div className="ios-scroll-chips mt-3 flex gap-2 overflow-x-auto pb-0.5">
                                    {workshopStats.map((w) => (
                                        <Link
                                            key={w.id}
                                            href={`/service-requests?workshop_id=${w.id}`}
                                            className="inline-flex min-h-[34px] shrink-0 items-center gap-2 rounded-full bg-surface-inset px-3.5 text-[12.5px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink active:scale-95"
                                        >
                                            <span>{shortWorkshopName(w.nama)}</span>
                                            <span className="font-semibold text-ink tabular-nums">
                                                {w.active_count}
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {actionQueue.length === 0 ? (
                            <div className="px-5 py-12 text-center">
                                <p className="text-[15px] font-medium text-ink-muted">Belum ada tiket aktif.</p>
                                {!isDprd && (
                                    <Link href="/service-requests/create" className="btn-secondary mt-4">
                                        Input Servis Baru
                                    </Link>
                                )}
                            </div>
                        ) : (
                            <ul className="divide-y divide-line">
                                {actionQueue.map((req) => (
                                    <li key={req.id} className="perf-row">
                                        <Link
                                            href={`/service-requests/${req.id}`}
                                            className="flex items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-surface-inset/50 sm:px-5"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1.5">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        {req.vehicle && (
                                                            <PlateBadge nopol={req.vehicle.nopol_utama} size="sm" />
                                                        )}
                                                        {req.is_darurat && (
                                                            <span className="rounded-full bg-danger-tint px-2.5 py-0.5 text-[12px] font-semibold text-danger">
                                                                Darurat
                                                            </span>
                                                        )}
                                                    </div>
                                                    <StatusBadge status={req.status} />
                                                </div>

                                                <p className="line-clamp-1 text-[15px] font-semibold text-ink sm:line-clamp-2">
                                                    {req.keluhan}
                                                </p>

                                                <p className="truncate text-[13px] text-ink-muted">
                                                    <span className="font-mono">{req.kode_tiket}</span> ·{' '}
                                                    {req.nama_driver} · {formatKm(req.km_servis)}
                                                    {isDprd && req.workshop
                                                        ? ` · ${shortWorkshopName(req.workshop.nama)}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <IconChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {isDprd && (
                        <section className="panel overflow-hidden self-start rounded-[22px]">
                            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5 sm:py-4">
                                <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink">Kuota Menipis</h2>
                                <Link
                                    href="/vehicles?hanya_menipis=true"
                                    className="inline-flex min-h-[34px] items-center rounded-full px-3 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-inset hover:text-ink"
                                >
                                    Matriks
                                </Link>
                            </div>

                            {lowQuotaVehicles.length === 0 ? (
                                <div className="px-5 py-10 text-center">
                                    <p className="text-[15px] font-medium text-ink-muted">
                                        Semua {summary.total_kendaraan} unit aman.
                                    </p>
                                </div>
                            ) : (
                                <ul className="divide-y divide-line">
                                    {lowQuotaVehicles.map((v) => (
                                        <li key={v.id} className="perf-row">
                                            <Link
                                                href={`/vehicles/${v.id}`}
                                                className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-inset/50 sm:px-5"
                                            >
                                                <div className="min-w-0 flex-1 space-y-2.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <PlateBadge nopol={v.nopol_utama} size="sm" />
                                                        <span className="truncate text-[13.5px] font-medium text-ink-secondary">
                                                            {v.merk_tipe}
                                                        </span>
                                                    </div>
                                                    <QuotaStrip
                                                        ringanTotal={v.ringan_total}
                                                        ringanUsed={v.ringan_total - v.ringan_sisa}
                                                        sedangTotal={v.sedang_total}
                                                        sedangUsed={v.sedang_total - v.sedang_sisa}
                                                        beratTotal={v.berat_total}
                                                        beratUsed={v.berat_total - v.berat_sisa}
                                                    />
                                                </div>
                                                <IconChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

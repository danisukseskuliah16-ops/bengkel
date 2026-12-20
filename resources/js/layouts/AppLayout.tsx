import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { Dialog } from '../components/Dialog';
import {
    IconCar,
    IconClipboard,
    IconHome,
    IconLogout,
    IconMoon,
    IconPlus,
    IconPlusCircle,
    IconSidebar,
    IconSun,
    IconUser,
    IconUsers,
    IconWrench,
} from '../components/Icons';
import { initialsOf } from '../lib/format';
import { useTheme } from '../lib/theme';
import type { SharedProps } from '../types/ebengkel';

interface AppLayoutProps {
    title: string;
    wide?: boolean;
    children: ReactNode;
}

interface NavItem {
    href: string;
    label: string;
    match: (url: string) => boolean;
    icon: (props: { className?: string; filled?: boolean }) => ReactNode;
    badge?: number;
}

interface IndicatorRect {
    x: number;
    y: number;
    w: number;
    h: number;
}

const RAIL_STORAGE_KEY = 'ebengkel-rail-collapsed';

function readRailCollapsed(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }
    try {
        return window.localStorage.getItem(RAIL_STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

/**
 * Lightweight page title wrapper; the persistent AppShell is mounted once by createInertiaApp
 * so the Gemini rail and floating iOS pill dock never unmount or flicker across tab switches...
 */
export function AppLayout({ title, children }: AppLayoutProps) {
    return (
        <>
            <Head title={title} />
            {children}
        </>
    );
}

export function AppShell({ children }: { children: ReactNode }) {
    const page = usePage<SharedProps>();
    const { authUser, navCounts } = page.props;
    const toast = (page.flash as Record<string, unknown> | undefined)?.toast;
    const url = page.url.split('?')[0] ?? '/';
    const isDprd = authUser?.role === 'dprd_admin';
    const isWide = url === '/vehicles' || url === '/workshops' || url === '/service-requests' || url === '/users';
    const { isDark, toggleTheme } = useTheme();
    const [collapsed, setCollapsed] = useState<boolean>(readRailCollapsed);
    const [accountOpen, setAccountOpen] = useState(false);
    // Optimistic target lets the active tab pill glide on the very first millisecond of tap/click...
    const [pendingHref, setPendingHref] = useState<string | null>(null);

    const railNavRef = useRef<HTMLElement>(null);
    const railItemRefs = useRef<Record<string, HTMLElement | null>>({});
    const [railPill, setRailPill] = useState<IndicatorRect | null>(null);
    const railReadyRef = useRef(false);

    const dockNavRef = useRef<HTMLElement>(null);
    const dockItemRefs = useRef<Record<string, HTMLElement | null>>({});
    const [dockPill, setDockPill] = useState<IndicatorRect | null>(null);
    const dockReadyRef = useRef(false);

    useEffect(() => {
        setPendingHref(null);
    }, [url]);

    useEffect(() => {
        const offFinish = router.on('finish', () => setPendingHref(null));
        const offError = router.on('error', () => setPendingHref(null));
        const offCancel = router.on('cancel', () => setPendingHref(null));
        return () => {
            offFinish();
            offError();
            offCancel();
        };
    }, []);

    function toggleRail() {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem(RAIL_STORAGE_KEY, next ? '1' : '0');
            } catch {
                // Ignore storage errors...
            }
            return next;
        });
    }

    const activeCount = navCounts && navCounts.action_needed > 0 ? navCounts.action_needed : undefined;

    const navItems: NavItem[] = [
        {
            href: '/dashboard',
            label: 'Beranda',
            match: (u) => u === '/dashboard' || u === '/',
            icon: IconHome,
        },
        {
            href: '/service-requests',
            label: 'Transaksi Servis',
            match: (u) => u.startsWith('/service-requests') && u !== '/service-requests/create',
            icon: IconClipboard,
            badge: activeCount,
        },
    ];

    if (isDprd) {
        navItems.push(
            {
                href: '/vehicles',
                label: 'Armada & Kuota',
                match: (u) => u.startsWith('/vehicles'),
                icon: IconCar,
            },
            {
                href: '/workshops',
                label: 'Bengkel Rekanan',
                match: (u) => u.startsWith('/workshops'),
                icon: IconWrench,
            },
            {
                href: '/users',
                label: 'Kelola Akun',
                match: (u) => u.startsWith('/users'),
                icon: IconUsers,
            },
        );
    }

    const dockItems: Array<NavItem | { kind: 'account'; label: string }> = isDprd
        ? navItems
        : [
              navItems[0],
              navItems[1],
              {
                  href: '/service-requests/create',
                  label: 'Input Servis',
                  match: (u) => u === '/service-requests/create',
                  icon: IconPlusCircle,
              },
              { kind: 'account', label: 'Akun' },
          ];

    const matchedUrl = pendingHref ?? url;
    const activeRailKey = navItems.find((item) => item.match(matchedUrl))?.href ?? null;
    const activeDockKey = accountOpen
        ? '__account__'
        : ((dockItems.find((item) => !('kind' in item) && item.match(matchedUrl)) as NavItem | undefined)?.href ??
          null);

    const measurePill = (navEl: HTMLElement | null, targetEl: HTMLElement | null): IndicatorRect | null => {
        if (!navEl || !targetEl) {
            return null;
        }
        if (navEl.getBoundingClientRect().width === 0) {
            return null;
        }
        return {
            x: targetEl.offsetLeft,
            y: targetEl.offsetTop,
            w: targetEl.offsetWidth,
            h: targetEl.offsetHeight,
        };
    };

    useLayoutEffect(() => {
        const next = measurePill(railNavRef.current, activeRailKey ? railItemRefs.current[activeRailKey] : null);
        setRailPill(next);
        if (next) {
            const raf = window.requestAnimationFrame(() => {
                railReadyRef.current = true;
            });
            return () => window.cancelAnimationFrame(raf);
        }
    }, [activeRailKey, collapsed, isDprd]);

    useLayoutEffect(() => {
        const next = measurePill(dockNavRef.current, activeDockKey ? dockItemRefs.current[activeDockKey] : null);
        setDockPill(next);
        if (next) {
            const raf = window.requestAnimationFrame(() => {
                dockReadyRef.current = true;
            });
            return () => window.cancelAnimationFrame(raf);
        }
    }, [activeDockKey, isDprd]);

    useEffect(() => {
        let rafId = 0;
        const sync = () => {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
            }
            rafId = window.requestAnimationFrame(() => {
                setRailPill(
                    measurePill(railNavRef.current, activeRailKey ? railItemRefs.current[activeRailKey] : null),
                );
                setDockPill(
                    measurePill(dockNavRef.current, activeDockKey ? dockItemRefs.current[activeDockKey] : null),
                );
            });
        };
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
        if (ro) {
            if (railNavRef.current) {
                ro.observe(railNavRef.current);
            }
            if (dockNavRef.current) {
                ro.observe(dockNavRef.current);
            }
        }
        window.addEventListener('resize', sync, { passive: true });
        return () => {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
            }
            ro?.disconnect();
            window.removeEventListener('resize', sync);
        };
    }, [activeDockKey, activeRailKey, collapsed]);

    const roleSubtitle = isDprd ? 'Pantau' : (authUser?.workshop_name ?? 'Bengkel');
    const isMobileHeroPage = url === '/dashboard' || url === '/';
    const railWidthClass = collapsed ? 'lg:w-[76px]' : 'lg:w-[264px]';
    const contentOffsetClass = collapsed ? 'lg:pl-[76px]' : 'lg:pl-[264px]';
    const railLabelClass = `overflow-hidden whitespace-nowrap transition-[max-width,opacity,transform] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        collapsed ? 'max-w-0 opacity-0 -translate-x-1.5 pointer-events-none' : 'max-w-[176px] opacity-100 translate-x-0'
    }`;

    return (
        <div className="min-h-dvh bg-canvas text-ink">
            <a
                href="#konten-utama"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
            >
                Lewati ke konten utama
            </a>

            {/* Persistent Gemini-inspired collapsible left rail with synchronized 240ms glide... */}
            <aside
                aria-label="Navigasi desktop"
                className={`no-print fixed inset-y-0 left-0 z-30 hidden flex-col overflow-hidden border-r border-line bg-rail transition-[width] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] lg:flex ${railWidthClass}`}
            >
                <div
                    className={`flex transition-[padding,gap] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        collapsed ? 'flex-col items-center gap-1.5 py-3' : 'h-16 items-center justify-between px-4'
                    }`}
                >
                    {collapsed ? (
                        <Link
                            href="/dashboard"
                            onClick={() => setPendingHref('/dashboard')}
                            aria-label="E-Bengkel Beranda"
                            title="E-Bengkel"
                            className="icon-active-pop inline-flex h-11 w-11 items-center justify-center rounded-2xl transition-colors hover:bg-surface-hover active:scale-95"
                        >
                            <BrandLogo className="h-7 w-7" />
                        </Link>
                    ) : (
                        <Link
                            href="/dashboard"
                            onClick={() => setPendingHref('/dashboard')}
                            className="flex min-w-0 items-center gap-2.5 rounded-xl px-1 py-1"
                        >
                            <BrandLogo className="h-8 w-8 shrink-0" />
                            <span className={`min-w-0 ${railLabelClass}`}>
                                <span className="block truncate text-[16px] font-semibold tracking-[-0.025em] text-ink">
                                    E-Bengkel
                                </span>
                                <span className="block truncate text-[12px] text-ink-muted">DPRD Surabaya</span>
                            </span>
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={toggleRail}
                        aria-label={collapsed ? 'Perluas bilah samping' : 'Ciutkan bilah samping'}
                        aria-expanded={!collapsed}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink active:scale-90"
                    >
                        <span
                            className={`inline-flex transition-transform duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                collapsed ? 'rotate-180' : 'rotate-0'
                            }`}
                        >
                            <IconSidebar className="h-[18px] w-[18px]" />
                        </span>
                    </button>
                </div>

                {!isDprd && (
                    <div className="px-3 pt-2 pb-1">
                        <Link
                            href="/service-requests/create"
                            onClick={() => setPendingHref('/service-requests/create')}
                            aria-label="Input Servis Baru"
                            title="Input Servis Baru"
                            className={`inline-flex min-h-[44px] w-full items-center justify-center overflow-hidden rounded-full bg-brand text-sm font-semibold text-white transition-[background-color,transform,padding,gap] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-brand-hover active:scale-95 ${
                                collapsed ? 'gap-0 px-0' : 'gap-2 px-4'
                            }`}
                        >
                            <IconPlus className="h-4 w-4 shrink-0" />
                            <span aria-hidden={collapsed} className={railLabelClass}>
                                Input Servis Baru
                            </span>
                        </Link>
                    </div>
                )}

                <nav ref={railNavRef} aria-label="Menu utama" className="relative flex-1 space-y-1 px-3 py-3">
                    {/* Sliding active pill gliding in lockstep with both tab clicks & rail width transitions... */}
                    {railPill && (
                        <span
                            aria-hidden="true"
                            style={{
                                transform: `translate3d(${railPill.x}px, ${railPill.y}px, 0)`,
                                width: `${railPill.w}px`,
                                height: `${railPill.h}px`,
                                transition: railReadyRef.current
                                    ? 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1)'
                                    : 'none',
                            }}
                            className="gpu-pill pointer-events-none absolute top-0 left-0 rounded-full bg-surface-hover"
                        />
                    )}

                    {navItems.map((item) => {
                        const active = item.href === activeRailKey;
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setPendingHref(item.href)}
                                ref={(el) => {
                                    railItemRefs.current[item.href] = el instanceof HTMLElement ? el : null;
                                }}
                                aria-current={item.match(url) ? 'page' : undefined}
                                aria-label={collapsed ? item.label : undefined}
                                title={collapsed ? item.label : undefined}
                                className={`relative z-10 flex min-h-[44px] items-center overflow-hidden rounded-full transition-[color,transform,background-color,padding] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                                    collapsed ? 'justify-center px-0' : 'justify-between px-4'
                                } ${
                                    active
                                        ? 'font-semibold text-ink'
                                        : 'font-medium text-ink-secondary hover:bg-surface-inset/55 hover:text-ink'
                                }`}
                            >
                                <span
                                    className={`flex min-w-0 items-center transition-[gap] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                        collapsed ? 'gap-0' : 'gap-3'
                                    }`}
                                >
                                    <span
                                        key={active ? 'on' : 'off'}
                                        className={`inline-flex shrink-0 ${active ? 'icon-active-pop text-ink' : ''}`}
                                    >
                                        <Icon className="h-[19px] w-[19px]" filled={active} />
                                    </span>
                                    <span
                                        aria-hidden={collapsed}
                                        className={`truncate text-[14.5px] ${railLabelClass}`}
                                    >
                                        {item.label}
                                    </span>
                                </span>
                                {item.badge !== undefined &&
                                    (collapsed ? (
                                        <span
                                            className="absolute top-2.5 right-3 h-2 w-2 rounded-full bg-dot"
                                            aria-label={`${item.badge} tiket aktif`}
                                        />
                                    ) : (
                                        <span className="shrink-0 rounded-full bg-dot px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
                                            {item.badge}
                                        </span>
                                    ))}
                            </Link>
                        );
                    })}
                </nav>

                <div className="space-y-1 border-t border-line p-3">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                        title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                        className={`flex min-h-[42px] w-full items-center overflow-hidden rounded-full text-sm font-medium text-ink-secondary transition-[background-color,color,transform,padding,gap] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-surface hover:text-ink active:scale-[0.98] ${
                            collapsed ? 'justify-center gap-0 px-0' : 'gap-3 px-3.5'
                        }`}
                    >
                        {isDark ? (
                            <IconSun className="h-[18px] w-[18px] shrink-0" />
                        ) : (
                            <IconMoon className="h-[18px] w-[18px] shrink-0" />
                        )}
                        <span aria-hidden={collapsed} className={railLabelClass}>
                            {isDark ? 'Mode Terang' : 'Mode Gelap'}
                        </span>
                    </button>

                    {authUser && (
                        <>
                            <div
                                className={`flex items-center overflow-hidden rounded-2xl py-2 transition-[padding,gap] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    collapsed ? 'justify-center gap-0 px-0' : 'gap-2.5 px-2.5'
                                }`}
                                title={collapsed ? `${authUser.name} (@${authUser.username})` : undefined}
                            >
                                <span
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-canvas"
                                    aria-hidden="true"
                                >
                                    {initialsOf(authUser.name)}
                                </span>
                                <div
                                    aria-hidden={collapsed}
                                    className={`min-w-0 ${collapsed ? '' : 'flex-1'} ${railLabelClass}`}
                                >
                                    <p className="truncate text-[14px] font-semibold text-ink">{authUser.name}</p>
                                    <p className="truncate text-[12px] text-ink-muted">
                                        @{authUser.username} · {isDprd ? 'Pantau' : 'Bengkel'}
                                    </p>
                                </div>
                            </div>

                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                aria-label="Keluar Akun"
                                title={collapsed ? 'Keluar Akun' : undefined}
                                className={`flex min-h-[40px] w-full items-center overflow-hidden rounded-full text-sm font-medium text-ink-secondary transition-[background-color,color,transform,padding,gap] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-danger-tint hover:text-danger active:scale-[0.98] ${
                                    collapsed ? 'justify-center gap-0 px-0' : 'gap-3 px-3.5'
                                }`}
                            >
                                <IconLogout className="h-[18px] w-[18px] shrink-0" />
                                <span aria-hidden={collapsed} className={railLabelClass}>
                                    Keluar Akun
                                </span>
                            </Link>
                        </>
                    )}
                </div>
            </aside>

            {/* Clean iOS mobile/tablet header (hidden on /dashboard where the violet hero owns the top edge)... */}
            {!isMobileHeroPage && (
                <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-canvas px-4 lg:hidden">
                    <Link
                        href="/dashboard"
                        onClick={() => setPendingHref('/dashboard')}
                        className="flex min-w-0 items-center gap-2.5"
                    >
                        <BrandLogo className="h-8 w-8 shrink-0" />
                        <span className="min-w-0">
                            <span className="block truncate text-[16px] font-semibold tracking-[-0.025em] text-ink">
                                E-Bengkel
                            </span>
                            <span className="block truncate text-[12px] leading-tight text-ink-muted">
                                {roleSubtitle}
                            </span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface-inset hover:text-ink active:scale-95"
                        >
                            {isDark ? <IconSun className="h-5 w-5" /> : <IconMoon className="h-5 w-5" />}
                        </button>

                        {authUser && (
                            <button
                                type="button"
                                onClick={() => setAccountOpen(true)}
                                aria-label="Menu akun"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-full active:scale-95"
                            >
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-canvas">
                                    {initialsOf(authUser.name)}
                                </span>
                            </button>
                        )}
                    </div>
                </header>
            )}

            {/* Centered spacious workspace gliding in lockstep with the desktop rail... */}
            <div
                className={`transition-[padding-left] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${contentOffsetClass}`}
            >
                <main
                    id="konten-utama"
                    className={`mx-auto w-full pb-28 lg:px-10 lg:py-9 lg:pb-12 ${
                        isMobileHeroPage ? 'px-0 pt-0 sm:px-0' : 'px-4 py-5 sm:px-6'
                    } ${isWide ? 'max-w-[1160px]' : 'max-w-[1000px]'}`}
                >
                    {typeof toast === 'string' && toast.length > 0 && (
                        <div
                            role="status"
                            className={`toast-enter no-print mb-5 flex items-start gap-2.5 rounded-2xl border border-ok/25 bg-ok-tint px-4 py-3 text-sm font-medium text-ok ${
                                isMobileHeroPage ? 'mx-4 mt-4 lg:mx-0 lg:mt-0' : ''
                            }`}
                        >
                            <span className="mt-1.5 block h-2 w-2 shrink-0 rounded-full bg-ok" aria-hidden="true" />
                            <span>{toast}</span>
                        </div>
                    )}

                    <div key={url} className="page-enter">
                        {children}
                    </div>
                </main>
            </div>

            {/* Persistent floating iOS capsule pill dock with real horizontal gliding pill... */}
            <nav
                ref={dockNavRef}
                aria-label="Navigasi bawah"
                className="floating-dock no-print fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-0.5 rounded-full p-1.5 lg:hidden"
            >
                {dockPill && (
                    <span
                        aria-hidden="true"
                        style={{
                            transform: `translate3d(${dockPill.x}px, ${dockPill.y}px, 0)`,
                            width: `${dockPill.w}px`,
                            height: `${dockPill.h}px`,
                            transition: dockReadyRef.current
                                ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)'
                                : 'none',
                        }}
                        className="gpu-pill pointer-events-none absolute top-0 left-0 rounded-full bg-[var(--dock-pill)]"
                    />
                )}

                {dockItems.map((item) => {
                    if ('kind' in item) {
                        const active = activeDockKey === '__account__';
                        return (
                            <button
                                key="account"
                                type="button"
                                ref={(el) => {
                                    dockItemRefs.current.__account__ = el;
                                }}
                                onClick={() => setAccountOpen(true)}
                                aria-label="Profil dan keluar akun"
                                className={`relative z-10 flex min-h-[46px] min-w-[56px] items-center justify-center rounded-full px-3 transition-[color,transform] duration-150 active:scale-90 sm:min-w-[68px] ${
                                    active
                                        ? 'text-[var(--dock-active-ink)]'
                                        : 'text-[var(--dock-inactive-ink)] hover:text-[var(--dock-active-ink)]'
                                }`}
                            >
                                <span
                                    key={active ? 'on' : 'off'}
                                    className={`inline-flex ${active ? 'icon-active-pop' : ''}`}
                                >
                                    <IconUser className="h-[22px] w-[22px]" filled={active} />
                                </span>
                            </button>
                        );
                    }

                    const active = item.href === activeDockKey;
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setPendingHref(item.href)}
                            ref={(el) => {
                                dockItemRefs.current[item.href] = el instanceof HTMLElement ? el : null;
                            }}
                            aria-current={item.match(url) ? 'page' : undefined}
                            aria-label={item.label}
                            className={`relative z-10 flex min-h-[46px] min-w-[52px] items-center justify-center rounded-full px-3 transition-[color,transform] duration-150 active:scale-90 sm:min-w-[68px] ${
                                active
                                    ? 'text-[var(--dock-active-ink)]'
                                    : 'text-[var(--dock-inactive-ink)] hover:text-[var(--dock-active-ink)]'
                            }`}
                        >
                            <span
                                key={active ? 'on' : 'off'}
                                className={`inline-flex ${active ? 'icon-active-pop' : ''}`}
                            >
                                <Icon className="h-[22px] w-[22px]" filled={active} />
                            </span>
                            {item.badge !== undefined && (
                                <span
                                    className="absolute right-3 bottom-2.5 h-2 w-2 rounded-full bg-dot ring-2 ring-[var(--dock-bg)] sm:right-4"
                                    aria-label={`${item.badge} tiket aktif`}
                                />
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Mobile & tablet account sheet... */}
            <Dialog open={accountOpen} onClose={() => setAccountOpen(false)} title="Akun Saya" maxWidthClass="max-w-sm">
                {authUser && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 rounded-2xl bg-surface-inset p-3.5">
                            <span
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
                                aria-hidden="true"
                            >
                                {initialsOf(authUser.name)}
                            </span>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-ink">{authUser.name}</p>
                                <p className="truncate font-mono text-xs text-ink-muted">@{authUser.username}</p>
                                <p className="truncate text-xs text-ink-secondary">{roleSubtitle}</p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <button type="button" onClick={toggleTheme} className="btn-secondary w-full justify-start">
                                {isDark ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
                                {isDark ? 'Gunakan Mode Terang' : 'Gunakan Mode Gelap'}
                            </button>

                            <Link href="/logout" method="post" as="button" className="btn-danger w-full justify-center">
                                <IconLogout className="h-4 w-4" />
                                Keluar Akun
                            </Link>
                        </div>
                    </div>
                )}
            </Dialog>
        </div>
    );
}

import { Form, Head } from '@inertiajs/react';
import { useState, type CSSProperties } from 'react';
import { BrandLogo } from '../../components/BrandLogo';
import { IconAlert, IconEye, IconEyeOff, IconLock, IconMoon, IconSun, IconUser } from '../../components/Icons';
import { WinterBackdrop } from '../../components/WinterBackdrop';
import { useTheme } from '../../lib/theme';

interface Flake {
    left: string;
    size: number;
    duration: string;
    delay: string;
    opacity: number;
    variant: 'a' | 'b';
}

const SNOW_FLAKES: Flake[] = [
    { left: '5%', size: 5.5, duration: '13s', delay: '-2s', opacity: 0.9, variant: 'a' },
    { left: '12%', size: 4, duration: '16.5s', delay: '-9s', opacity: 0.72, variant: 'b' },
    { left: '19%', size: 6, duration: '14.5s', delay: '-5s', opacity: 0.82, variant: 'a' },
    { left: '26%', size: 3.5, duration: '18s', delay: '-12s', opacity: 0.65, variant: 'b' },
    { left: '33%', size: 5, duration: '15.5s', delay: '-3.4s', opacity: 0.75, variant: 'a' },
    { left: '46%', size: 4, duration: '15s', delay: '-7.8s', opacity: 0.68, variant: 'b' },
    { left: '58%', size: 3.5, duration: '17s', delay: '-2.6s', opacity: 0.64, variant: 'a' },
    { left: '67%', size: 5, duration: '15s', delay: '-4s', opacity: 0.78, variant: 'a' },
    { left: '74%', size: 6, duration: '13.5s', delay: '-10s', opacity: 0.88, variant: 'b' },
    { left: '81%', size: 4, duration: '17s', delay: '-6.5s', opacity: 0.72, variant: 'a' },
    { left: '88%', size: 5.5, duration: '14s', delay: '-1.5s', opacity: 0.85, variant: 'b' },
    { left: '95%', size: 4, duration: '16s', delay: '-8.2s', opacity: 0.7, variant: 'a' },
    { left: '9%', size: 3.5, duration: '19s', delay: '-14s', opacity: 0.6, variant: 'a' },
    { left: '91%', size: 4.5, duration: '14.8s', delay: '-4.6s', opacity: 0.72, variant: 'b' },
];

export default function Login() {
    const { isDark, toggleTheme } = useTheme();
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-[#b8c9e6] dark:bg-[#070a18] sm:items-center sm:justify-center sm:px-4 sm:py-6">
            <Head title="Masuk" />

            {/* Full-bleed lightweight vector winter landscape on both mobile & desktop... */}
            <WinterBackdrop isDark={isDark} />

            {/* Subtle drifting snow specks (pure GPU transform + opacity)... */}
            <div className="pointer-events-none fixed inset-0 z-[1] overflow-hidden" aria-hidden="true">
                <div className="snow-layer">
                    {SNOW_FLAKES.map((f, i) => {
                        const style = {
                            left: f.left,
                            width: `${f.size}px`,
                            height: `${f.size}px`,
                            animationDuration: f.duration,
                            animationDelay: f.delay,
                            '--snow-o': f.opacity,
                            '--snow-y': '900px',
                        } as CSSProperties;

                        return (
                            <span
                                key={i}
                                style={style}
                                className={`snow-flake bg-white ${f.variant === 'a' ? 'snow-flake-a' : 'snow-flake-b'}`}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Mobile upper sky header (theme toggle + editorial bare brand mark + title)... */}
            <div className="relative z-10 flex flex-1 flex-col justify-between px-6 pt-[max(20px,env(safe-area-inset-top))] pb-8 sm:hidden">
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/50 text-[#111113] transition-colors hover:bg-white/70 active:scale-95 dark:bg-white/14 dark:text-white dark:hover:bg-white/24"
                    >
                        {isDark ? (
                            <IconSun className="h-[19px] w-[19px]" />
                        ) : (
                            <IconMoon className="h-[19px] w-[19px]" />
                        )}
                    </button>
                </div>

                <header className="pt-8">
                    <BrandLogo className="mb-4 h-12 w-12" tone={isDark ? 'bright' : 'default'} />
                    <h1 className="text-[36px] font-bold leading-none tracking-[-0.04em] text-[#111113] dark:text-white">
                        E-Bengkel
                    </h1>
                    <p className="mt-2.5 text-[15px] font-medium text-[#334155] dark:text-[#cbd5e1]">
                        Sekretariat DPRD Kota Surabaya
                    </p>
                </header>
            </div>

            {/* Unified surface card: bottom sheet on mobile (zero blank void), centered floating card on desktop... */}
            <main className="relative z-10 w-full rounded-t-[32px] border-t border-line bg-surface px-6 pt-7 pb-[max(28px,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(15,23,42,0.08)] sm:max-w-[416px] sm:rounded-[30px] sm:border sm:px-8 sm:pt-7 sm:pb-7 sm:shadow-[0_24px_60px_rgba(15,23,42,0.14)] sm:dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
                {/* Desktop header inside card (clean Apple editorial rhythm, zero redundant inner banner)... */}
                <div className="mb-6 hidden sm:block">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <BrandLogo className="h-10 w-10 shrink-0" />
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-inset text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink active:scale-95"
                        >
                            {isDark ? (
                                <IconSun className="h-[18px] w-[18px]" />
                            ) : (
                                <IconMoon className="h-[18px] w-[18px]" />
                            )}
                        </button>
                    </div>
                    <h1 className="text-[30px] font-bold leading-none tracking-[-0.035em] text-ink">E-Bengkel</h1>
                    <p className="mt-2 text-[14px] text-ink-secondary">Sekretariat DPRD Kota Surabaya</p>
                </div>

                {/* Mobile sheet heading (gives confident rhythm above inputs)... */}
                <div className="mb-5 sm:hidden">
                    <h2 className="text-[22px] font-bold tracking-[-0.025em] text-ink">Masuk</h2>
                    <p className="mt-1 text-[14px] text-ink-muted">Gunakan akun petugas atau bengkel.</p>
                </div>

                <Form action="/login" method="post" className="space-y-4">
                    {({ errors, processing }) => (
                        <>
                            {errors.username && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2 rounded-2xl bg-danger-tint px-4 py-3 text-[13.5px] font-medium text-danger"
                                >
                                    <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                                    <span>{errors.username}</span>
                                </div>
                            )}

                            <div className="relative">
                                <input
                                    id="username"
                                    name="username"
                                    type="text"
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    required
                                    placeholder=" "
                                    className="login-float-input peer"
                                />
                                <IconUser className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted transition-colors peer-focus:text-brand-on-tint" />
                                <label htmlFor="username" className="login-float-label">
                                    Username
                                </label>
                            </div>

                            <div>
                                <div className="relative">
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        required
                                        placeholder=" "
                                        className="login-float-input peer pr-12"
                                    />
                                    <IconLock className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted transition-colors peer-focus:text-brand-on-tint" />
                                    <label htmlFor="password" className="login-float-label">
                                        Kata sandi
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                        aria-pressed={showPassword}
                                        className="absolute top-1/2 right-1.5 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink active:scale-95"
                                    >
                                        {showPassword ? (
                                            <IconEyeOff className="h-[19px] w-[19px]" />
                                        ) : (
                                            <IconEye className="h-[19px] w-[19px]" />
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="mt-1.5 pl-1 text-[13px] font-medium text-danger">{errors.password}</p>
                                )}
                            </div>

                            <label
                                htmlFor="remember"
                                className="flex min-h-[38px] items-center gap-2.5 pl-1 text-[14px] text-ink-secondary"
                            >
                                <input
                                    id="remember"
                                    name="remember"
                                    type="checkbox"
                                    value="1"
                                    className="h-[18px] w-[18px] rounded-[5px] accent-brand"
                                />
                                Tetap masuk
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="btn-primary mt-1 min-h-[52px] w-full text-[15px] sm:min-h-[50px]"
                            >
                                {processing ? 'Memeriksa...' : 'Masuk'}
                            </button>
                        </>
                    )}
                </Form>

                <p className="mt-5 text-center text-[12.5px] text-ink-muted">Tahun Anggaran 2026</p>
            </main>
        </div>
    );
}

interface PlateBadgeProps {
    nopol: string;
    altNopol?: string | null;
    size?: 'sm' | 'md' | 'lg';
}

/** Red official plate badge (plat merah dinas) used as E-Bengkel's civic identity anchor... */
export function PlateBadge({ nopol, altNopol, size = 'md' }: PlateBadgeProps) {
    const sizeClasses =
        size === 'lg'
            ? 'px-3 py-1.5 text-base tracking-[0.06em] rounded-[10px]'
            : size === 'sm'
              ? 'px-2 py-0.5 text-xs tracking-[0.04em] rounded-[7px]'
              : 'px-2.5 py-1 text-sm tracking-[0.05em] rounded-[8px]';

    return (
        <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
            <span
                className={`inline-flex items-center border border-plate-border bg-plate font-mono font-semibold text-white whitespace-nowrap ${sizeClasses}`}
            >
                {nopol}
            </span>
            {altNopol && <span className="font-mono text-xs text-ink-muted whitespace-nowrap">/ {altNopol}</span>}
        </span>
    );
}

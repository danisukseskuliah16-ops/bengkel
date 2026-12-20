interface QuotaSlotProps {
    label: string;
    code: 'R' | 'S' | 'B';
    total: number;
    used: number;
}

export function QuotaSlot({ label, code, total, used }: QuotaSlotProps) {
    const remaining = Math.max(0, total - used);
    const exhausted = total > 0 && remaining === 0;
    const noneAllocated = total === 0;

    const statusText = noneAllocated ? `${label}: tidak dialokasikan (0)` : `${label}: sisa ${remaining} dari ${total}`;

    return (
        <div
            className={`flex items-center gap-1.5 rounded-[9px] border px-2 py-1 text-xs ${
                noneAllocated
                    ? 'border-line bg-surface-inset text-ink-muted'
                    : exhausted
                      ? 'border-danger/30 bg-danger-tint text-danger'
                      : 'border-line bg-surface-inset text-ink'
            }`}
            title={statusText}
            aria-label={statusText}
        >
            <span className="font-mono font-semibold">{code}</span>
            {total > 0 ? (
                <span className="flex items-center gap-0.5" aria-hidden="true">
                    {Array.from({ length: Math.min(total, 6) }).map((_, idx) => {
                        const isRemaining = idx < remaining;
                        return (
                            <span
                                key={idx}
                                className={`inline-block h-2 w-2 rounded-full ${
                                    isRemaining ? 'bg-brand-on-tint' : exhausted ? 'bg-danger/35' : 'bg-line-strong'
                                }`}
                            />
                        );
                    })}
                </span>
            ) : (
                <span className="text-[11px]" aria-hidden="true">
                    -
                </span>
            )}
            <span className="font-mono text-[11px] font-medium tabular-nums">
                {remaining}/{total}
            </span>
        </div>
    );
}

interface QuotaStripProps {
    ringanTotal: number;
    ringanUsed: number;
    sedangTotal: number;
    sedangUsed: number;
    beratTotal: number;
    beratUsed: number;
}

export function QuotaStrip({
    ringanTotal,
    ringanUsed,
    sedangTotal,
    sedangUsed,
    beratTotal,
    beratUsed,
}: QuotaStripProps) {
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <QuotaSlot code="R" label="Rusak Ringan" total={ringanTotal} used={ringanUsed} />
            <QuotaSlot code="S" label="Rusak Sedang" total={sedangTotal} used={sedangUsed} />
            <QuotaSlot code="B" label="Rusak Berat" total={beratTotal} used={beratUsed} />
        </div>
    );
}

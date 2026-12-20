import { CATEGORY_LABELS, STATUS_LABELS } from '../lib/format';
import type { ServiceCategory, ServiceStatus } from '../types/ebengkel';
import { IconAlert, IconBan, IconCheck, IconClock, IconWrench } from './Icons';

export function StatusBadge({ status }: { status: ServiceStatus }) {
    switch (status) {
        case 'diajukan':
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-medium text-brand-on-tint whitespace-nowrap">
                    <IconClock className="h-3.5 w-3.5" />
                    {STATUS_LABELS[status]}
                </span>
            );
        case 'diterima_bengkel':
        case 'dikerjakan':
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-tint px-2.5 py-0.5 text-xs font-medium text-warn whitespace-nowrap">
                    <IconWrench className="h-3.5 w-3.5" />
                    {STATUS_LABELS[status]}
                </span>
            );
        case 'menunggu_verifikasi':
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-tint px-2.5 py-0.5 text-xs font-semibold text-warn whitespace-nowrap">
                    <IconAlert className="h-3.5 w-3.5" />
                    {STATUS_LABELS[status]}
                </span>
            );
        case 'selesai':
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-tint px-2.5 py-0.5 text-xs font-medium text-ok whitespace-nowrap">
                    <IconCheck className="h-3.5 w-3.5" />
                    {STATUS_LABELS[status]}
                </span>
            );
        case 'ditolak':
        case 'dibatalkan':
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-tint px-2.5 py-0.5 text-xs font-medium text-danger whitespace-nowrap">
                    <IconBan className="h-3.5 w-3.5" />
                    {STATUS_LABELS[status]}
                </span>
            );
    }
}

export function CategoryBadge({ category, isDarurat }: { category: ServiceCategory; isDarurat?: boolean }) {
    if (isDarurat) {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-danger-tint px-2.5 py-0.5 text-xs font-semibold text-danger whitespace-nowrap">
                <IconAlert className="h-3.5 w-3.5" />
                Darurat (Berat)
            </span>
        );
    }
    const tone =
        category === 'berat'
            ? 'bg-danger-tint text-danger'
            : category === 'sedang'
              ? 'bg-warn-tint text-warn'
              : 'bg-surface-inset text-ink-secondary';

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}
        >
            {CATEGORY_LABELS[category]}
        </span>
    );
}

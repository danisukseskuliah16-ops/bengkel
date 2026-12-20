interface IconProps {
    className?: string;
    filled?: boolean;
}

const base = 'shrink-0';

export function IconHome({ className = 'h-5 w-5', filled = false }: IconProps) {
    if (filled) {
        return (
            <svg className={`${base} ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M11.3 2.5a1.1 1.1 0 0 1 1.4 0l8 6.9a1.1 1.1 0 0 1 .38.83V19.5a2 2 0 0 1-2 2h-4.1a.9.9 0 0 1-.9-.9v-5.1a1.5 1.5 0 0 0-1.5-1.5h-1.16a1.5 1.5 0 0 0-1.5 1.5v5.1a.9.9 0 0 1-.9.9H4.92a2 2 0 0 1-2-2v-9.27a1.1 1.1 0 0 1 .38-.83l8-6.9Z" />
            </svg>
        );
    }
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M3.5 10.2 12 3l8.5 7.2V19a2 2 0 0 1-2 2h-4.2v-5.2a1.3 1.3 0 0 0-1.3-1.3h-2a1.3 1.3 0 0 0-1.3 1.3V21H5.5a2 2 0 0 1-2-2v-8.8Z" />
        </svg>
    );
}

export function IconGrid({ className = 'h-5 w-5', filled = false }: IconProps) {
    return <IconHome className={className} filled={filled} />;
}

export function IconClipboard({ className = 'h-5 w-5', filled = false }: IconProps) {
    if (filled) {
        return (
            <svg className={`${base} ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M9 2.5A1.5 1.5 0 0 1 10.5 1h3A1.5 1.5 0 0 1 15 2.5V3h2.2A2.3 2.3 0 0 1 19.5 5.3v14.4a2.3 2.3 0 0 1-2.3 2.3H6.8a2.3 2.3 0 0 1-2.3-2.3V5.3A2.3 2.3 0 0 1 6.8 3H9v-.5ZM8.5 10a1 1 0 1 0 0 2h7a1 1 0 1 0 0-2h-7Zm0 4a1 1 0 1 0 0 2h4.5a1 1 0 1 0 0-2H8.5Z" />
            </svg>
        );
    }
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="5" y="4" width="14" height="17" rx="2.5" />
            <path d="M9.5 2.5h5a1 1 0 0 1 1 1v1.5h-7V3.5a1 1 0 0 1 1-1Z" />
            <path d="M9 11h6M9 15h4" />
        </svg>
    );
}

export function IconCar({ className = 'h-5 w-5', filled = false }: IconProps) {
    if (filled) {
        return (
            <svg className={`${base} ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M5.4 6.2A2.6 2.6 0 0 1 7.85 4.5h8.3a2.6 2.6 0 0 1 2.45 1.7l1.8 4.9c.38.36.6.86.6 1.4V18a1.5 1.5 0 0 1-1.5 1.5h-1.2a1.5 1.5 0 0 1-1.5-1.5v-.8H7.2v.8a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 18v-5.5c0-.54.22-1.04.6-1.4l1.8-4.9Zm2.45.3a.6.6 0 0 0-.56.4L5.9 10.7h12.2l-1.39-3.8a.6.6 0 0 0-.56-.4h-8.3ZM7.5 15a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm9 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z" />
            </svg>
        );
    }
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M4.5 11.5 6.3 6.6A2 2 0 0 1 8.2 5.3h7.6a2 2 0 0 1 1.9 1.3l1.8 4.9" />
            <rect x="3" y="11.5" width="18" height="6" rx="2" />
            <path d="M6 17.5V19M18 17.5V19" />
            <circle cx="7.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
            <circle cx="16.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
        </svg>
    );
}

export function IconWrench({ className = 'h-5 w-5', filled = false }: IconProps) {
    if (filled) {
        return (
            <svg className={`${base} ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M16.1 3.1a5.4 5.4 0 0 0-6.8 6.9L3.6 15.7a2.1 2.1 0 0 0 3 3l5.7-5.7a5.4 5.4 0 0 0 6.9-6.8.7.7 0 0 0-1.1-.35l-2.6 2.6a1.1 1.1 0 0 1-1.56 0l-.59-.59a1.1 1.1 0 0 1 0-1.56l2.6-2.6a.7.7 0 0 0-.35-1.1Z" />
            </svg>
        );
    }
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M14.7 6.3a4.6 4.6 0 0 0-5.9 5.9L4.1 16.9a2 2 0 0 0 2.8 2.8l4.7-4.7a4.6 4.6 0 0 0 5.9-5.9l-2.6 2.6-2.8-2.8 2.6-2.6Z" />
        </svg>
    );
}

export function IconUsers({ className = 'h-5 w-5', filled = false }: IconProps) {
    if (filled) {
        return (
            <svg className={`${base} ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="9.5" cy="8" r="3.8" />
                <path d="M2.5 19.2c0-3.2 3.1-5.7 7-5.7s7 2.5 7 5.7c0 .7-.55 1.3-1.25 1.3H3.75c-.7 0-1.25-.6-1.25-1.3Z" />
                <circle cx="17.2" cy="8.8" r="2.6" />
                <path d="M17.2 13.5c2.55 0 4.8 1.55 4.8 3.9v1.6c0 .8-.6 1.5-1.4 1.5h-2.55c.2-.4.3-.85.3-1.3 0-2.15-1.05-4.05-2.7-5.35.48-.23 1-.35 1.55-.35Z" />
            </svg>
        );
    }
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="9.5" cy="8" r="3.3" />
            <path d="M3 20c0-3.1 2.9-5.5 6.5-5.5S16 16.9 16 20" />
            <circle cx="17" cy="9" r="2.3" />
            <path d="M17.2 14.3c2.2.2 3.8 1.9 3.8 4.4V20" />
        </svg>
    );
}

export function IconUser({ className = 'h-5 w-5', filled = false }: IconProps) {
    if (filled) {
        return (
            <svg className={`${base} ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4a3.1 3.1 0 1 1 0 6.2 3.1 3.1 0 0 1 0-6.2Zm0 13a7.4 7.4 0 0 1-5.66-2.64c.72-1.88 3-2.96 5.66-2.96s4.94 1.08 5.66 2.96A7.4 7.4 0 0 1 12 19.5Z" />
            </svg>
        );
    }
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="9.5" r="2.8" />
            <path d="M6.8 18.2c1.1-2.1 3-3.2 5.2-3.2s4.1 1.1 5.2 3.2" />
        </svg>
    );
}

export function IconPlus({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

export function IconPlusCircle({ className = 'h-5 w-5', filled = false }: IconProps) {
    if (filled) {
        return (
            <svg className={`${base} ${className}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm1 5v3.5h3.5a1 1 0 1 1 0 2H13V16.5a1 1 0 1 1-2 0V13H7.5a1 1 0 1 1 0-2H11V7.5a1 1 0 1 1 2 0Z" />
            </svg>
        );
    }
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v8M8 12h8" />
        </svg>
    );
}

export function IconSidebar({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path d="M9 4v16" />
        </svg>
    );
}

export function IconSun({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4l1.4-1.4M18 6l1.4-1.4" />
        </svg>
    );
}

export function IconMoon({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M20.2 14.5A8.5 8.5 0 0 1 9.5 3.8a8.5 8.5 0 1 0 10.7 10.7Z" />
        </svg>
    );
}

export function IconChevronLeft({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="m15 6-6 6 6 6" />
        </svg>
    );
}

export function IconChevronRight({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="m9 6 6 6-6 6" />
        </svg>
    );
}

export function IconCamera({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M4 8.5A2 2 0 0 1 6 6.5h2l1.6-2h4.8l1.6 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5Z" />
            <circle cx="12" cy="12.5" r="3.4" />
        </svg>
    );
}

export function IconFilePdf({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M6.5 3h7.5L19 8v11a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
            <path d="M14 3v5h5M9 13h6M9 16.5h4" />
        </svg>
    );
}

export function IconPen({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M4.5 19.5h4L19 9a2.1 2.1 0 0 0-3-3L5.5 16.5l-1 3Z" />
            <path d="m13.5 7.5 3 3" />
        </svg>
    );
}

export function IconCheck({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
    );
}

export function IconAlert({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M10.3 4.2a2 2 0 0 1 3.4 0l7.3 12.8A2 2 0 0 1 19.3 20H4.7A2 2 0 0 1 3 17l7.3-12.8Z" />
            <path d="M12 9.5v4M12 16.7h.01" />
        </svg>
    );
}

export function IconClock({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3.3 2" />
        </svg>
    );
}

export function IconBan({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="9" />
            <path d="m6 6 12 12" />
        </svg>
    );
}

export function IconSearch({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <circle cx="10.8" cy="10.8" r="6.5" />
            <path d="m15.7 15.7 4.3 4.3" />
        </svg>
    );
}

export function IconLogout({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16.5 14.5 12 10 7.5M14.5 12H4" />
        </svg>
    );
}

export function IconTrash({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M4.5 7h15M9.5 7V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7M7.5 7l.9 12a2 2 0 0 0 2 1.8h3.2a2 2 0 0 0 2-1.8l.9-12" />
        </svg>
    );
}

export function IconBack({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="m14.5 6-6 6 6 6" />
        </svg>
    );
}

export function IconClose({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
        </svg>
    );
}

export function IconDownload({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M12 4v11.5M7.5 11l4.5 4.5 4.5-4.5M4.5 19.5h15" />
        </svg>
    );
}

export function IconEye({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="2.8" />
        </svg>
    );
}

export function IconEyeOff({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M10.7 5.7A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.1 4M6.6 6.7A16.8 16.8 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.7 0 3.2-.5 4.5-1.2" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3.5 3.5l17 17" />
        </svg>
    );
}

export function IconPhone({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M5.5 4h3.2l1.6 4.2-2.2 1.6a12.5 12.5 0 0 0 6.1 6.1l1.6-2.2 4.2 1.6v3.2a2 2 0 0 1-2.2 2A16 16 0 0 1 3.5 6.2 2 2 0 0 1 5.5 4Z" />
        </svg>
    );
}

export function IconMenu({ className = 'h-5 w-5' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <path d="M4.5 7.5h15M4.5 12h15M4.5 16.5h15" />
        </svg>
    );
}

export function IconLock({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg
            className={`${base} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.8" />
            <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
        </svg>
    );
}

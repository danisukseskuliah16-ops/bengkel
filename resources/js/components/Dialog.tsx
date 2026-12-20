import { useEffect, useRef, type ReactNode } from 'react';
import { IconClose } from './Icons';

interface DialogProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    maxWidthClass?: string;
}

export function Dialog({ open, onClose, title, children, maxWidthClass = 'max-w-lg' }: DialogProps) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) {
            return;
        }
        if (open && !el.open) {
            el.showModal();
        } else if (!open && el.open) {
            el.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === ref.current) {
                    onClose();
                }
            }}
            className={`m-auto w-[calc(100%-1.5rem)] ${maxWidthClass} rounded-[22px] border border-line-strong bg-surface p-0 text-ink shadow-2xl`}
        >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">{title}</h2>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup dialog"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-inset text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink active:scale-95"
                >
                    <IconClose className="h-4 w-4" />
                </button>
            </div>
            <div className="max-h-[80dvh] overflow-y-auto px-5 py-4">{children}</div>
        </dialog>
    );
}

import { useId } from 'react';

interface BrandLogoProps {
    className?: string;
    tone?: 'default' | 'bright';
}

/**
 * Gemini-inspired four-point concave star mark in purple tones for E-Bengkel.
 */
export function BrandLogo({ className = 'h-8 w-8', tone = 'default' }: BrandLogoProps) {
    const gradId = useId().replace(/:/g, '');

    return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
            <defs>
                {tone === 'bright' ? (
                    <linearGradient id={gradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#F3E8FF" />
                        <stop offset="42%" stopColor="#C084FC" />
                        <stop offset="100%" stopColor="#7C3AED" />
                    </linearGradient>
                ) : (
                    <linearGradient id={gradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#A855F7" />
                        <stop offset="52%" stopColor="#7C3AED" />
                        <stop offset="100%" stopColor="#4F46E5" />
                    </linearGradient>
                )}
            </defs>
            <path
                d="M24 2C24.8 14.4 33.6 23.2 46 24C33.6 24.8 24.8 33.6 24 46C23.2 33.6 14.4 24.8 2 24C14.4 23.2 23.2 14.4 24 2Z"
                fill={`url(#${gradId})`}
            />
        </svg>
    );
}

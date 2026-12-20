import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';
import { AppShell } from './layouts/AppLayout';

const FULLSCREEN_PAGES = new Set(['Auth/Login', 'Error', 'Welcome']);

void createInertiaApp({
    title: (title) => (title ? `${title} | E-Bengkel DPRD Kota Surabaya` : 'E-Bengkel DPRD Kota Surabaya'),
    layout: (name) => (FULLSCREEN_PAGES.has(name) ? undefined : AppShell),
    serverHead: true,
    progress: {
        color: '#0a66d6',
    },
});

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
        void navigator.serviceWorker.register('/sw.js');
    });
}

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}

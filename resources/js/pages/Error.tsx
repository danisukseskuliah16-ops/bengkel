import { Head, Link } from '@inertiajs/react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

const TITLES: Record<number, string> = {
    403: 'Akses ditolak',
    404: 'Halaman atau data tidak ditemukan',
    419: 'Sesi halaman kedaluwarsa',
    429: 'Terlalu banyak percobaan',
    500: 'Terjadi gangguan pada server',
};

export default function ErrorPage({ error }: Props) {
    const heading = TITLES[error.status] ?? 'Terjadi kendala';

    return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
            <Head title={String(error.status)} />
            <main className="panel w-full max-w-md rounded-[24px] p-7">
                <p className="font-mono text-sm font-semibold text-danger">Kode HTTP {error.status}</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink">{heading}</h1>
                <p className="mt-2 text-sm text-ink-secondary">{error.message}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                    <Link href="/dashboard" className="btn-primary">
                        Kembali ke Beranda
                    </Link>
                    <Link href="/login" className="btn-secondary">
                        Halaman Masuk
                    </Link>
                </div>
            </main>
        </div>
    );
}

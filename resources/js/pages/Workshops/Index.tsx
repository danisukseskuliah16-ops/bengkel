import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Dialog } from '../../components/Dialog';
import { IconPlus } from '../../components/Icons';
import { AppLayout } from '../../layouts/AppLayout';
import type { Workshop } from '../../types/ebengkel';

export default function WorkshopsIndex({ workshops }: { workshops: Workshop[] }) {
    const [editing, setEditing] = useState<Workshop | null>(null);
    const [addOpen, setAddOpen] = useState(false);

    const addForm = useForm({
        nama: '',
        alamat: '',
        telepon: '',
        nama_pic: '',
        is_active: true,
    });

    const editForm = useForm({
        nama: '',
        alamat: '',
        telepon: '',
        nama_pic: '',
        is_active: true,
    });

    function openEdit(w: Workshop) {
        setEditing(w);
        editForm.setData({
            nama: w.nama,
            alamat: w.alamat ?? '',
            telepon: w.telepon ?? '',
            nama_pic: w.nama_pic ?? '',
            is_active: w.is_active,
        });
    }

    function submitAdd(event: React.FormEvent) {
        event.preventDefault();
        addForm.post('/workshops', {
            onSuccess: () => {
                setAddOpen(false);
                addForm.reset();
            },
        });
    }

    function submitEdit(event: React.FormEvent) {
        event.preventDefault();
        if (!editing) {
            return;
        }
        editForm.patch(`/workshops/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    }

    return (
        <AppLayout title="Bengkel Rekanan" wide>
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Bengkel Rekanan</h1>
                </div>
                <button type="button" onClick={() => setAddOpen(true)} className="btn-primary w-full sm:w-auto">
                    <IconPlus className="h-4 w-4" />
                    Tambah Bengkel
                </button>
            </div>

            {workshops.length === 0 ? (
                <div className="panel px-5 py-12 text-center">
                    <p className="text-sm font-medium text-ink">Belum ada bengkel rekanan terdaftar.</p>
                    <button type="button" onClick={() => setAddOpen(true)} className="btn-primary mt-4">
                        Tambah Bengkel Pertama
                    </button>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {workshops.map((w) => (
                        <article key={w.id} className="panel flex flex-col justify-between p-5">
                            <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">{w.nama}</h2>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap ${
                                            w.is_active ? 'bg-ok-tint text-ok' : 'bg-surface-inset text-ink-muted'
                                        }`}
                                    >
                                        {w.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                </div>
                                <p className="text-[13.5px] text-ink-secondary">{w.alamat ?? 'Alamat belum diisi'}</p>
                                <dl className="space-y-1.5 pt-2 text-[13px] text-ink-muted">
                                    <div>
                                        <dt className="inline">PIC: </dt>
                                        <dd className="inline font-medium text-ink">{w.nama_pic ?? '-'}</dd>
                                    </div>
                                    <div>
                                        <dt className="inline">Telepon: </dt>
                                        <dd className="inline tabular-nums text-ink">{w.telepon ?? '-'}</dd>
                                    </div>
                                    <div>
                                        <dt className="inline">Total tiket: </dt>
                                        <dd className="inline font-semibold text-ink tabular-nums">
                                            {w.service_requests_count ?? 0}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                            <button type="button" onClick={() => openEdit(w)} className="btn-secondary mt-4 w-full">
                                Edit Data Bengkel
                            </button>
                        </article>
                    ))}
                </div>
            )}

            <Dialog open={addOpen} onClose={() => setAddOpen(false)} title="Tambah Bengkel Rekanan">
                <form onSubmit={submitAdd} className="space-y-3.5">
                    <div>
                        <label htmlFor="w-add-nama" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Nama bengkel
                        </label>
                        <input
                            id="w-add-nama"
                            type="text"
                            required
                            className="field-input"
                            value={addForm.data.nama}
                            onChange={(e) => addForm.setData('nama', e.target.value)}
                            placeholder="Nama resmi bengkel partner"
                        />
                    </div>
                    <div>
                        <label htmlFor="w-add-pic" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Nama PIC bengkel
                        </label>
                        <input
                            id="w-add-pic"
                            type="text"
                            className="field-input"
                            value={addForm.data.nama_pic}
                            onChange={(e) => addForm.setData('nama_pic', e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="w-add-telp" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Telepon
                        </label>
                        <input
                            id="w-add-telp"
                            type="text"
                            className="field-input font-mono"
                            value={addForm.data.telepon}
                            onChange={(e) => addForm.setData('telepon', e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="w-add-alamat" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Alamat
                        </label>
                        <textarea
                            id="w-add-alamat"
                            rows={2}
                            className="field-input"
                            value={addForm.data.alamat}
                            onChange={(e) => addForm.setData('alamat', e.target.value)}
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={addForm.processing} className="btn-primary">
                            Simpan
                        </button>
                    </div>
                </form>
            </Dialog>

            <Dialog open={editing !== null} onClose={() => setEditing(null)} title="Edit Bengkel Rekanan">
                <form onSubmit={submitEdit} className="space-y-3.5">
                    <div>
                        <label htmlFor="w-edit-nama" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Nama bengkel
                        </label>
                        <input
                            id="w-edit-nama"
                            type="text"
                            required
                            className="field-input"
                            value={editForm.data.nama}
                            onChange={(e) => editForm.setData('nama', e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="w-edit-pic" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Nama PIC bengkel
                        </label>
                        <input
                            id="w-edit-pic"
                            type="text"
                            className="field-input"
                            value={editForm.data.nama_pic}
                            onChange={(e) => editForm.setData('nama_pic', e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="w-edit-telp" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Telepon
                        </label>
                        <input
                            id="w-edit-telp"
                            type="text"
                            className="field-input font-mono"
                            value={editForm.data.telepon}
                            onChange={(e) => editForm.setData('telepon', e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="w-edit-alamat" className="mb-1 block text-xs font-medium text-ink-secondary">
                            Alamat
                        </label>
                        <textarea
                            id="w-edit-alamat"
                            rows={2}
                            className="field-input"
                            value={editForm.data.alamat}
                            onChange={(e) => editForm.setData('alamat', e.target.value)}
                        />
                    </div>
                    <label htmlFor="w-edit-active" className="flex items-center gap-2 text-sm text-ink-secondary">
                        <input
                            id="w-edit-active"
                            type="checkbox"
                            checked={editForm.data.is_active}
                            onChange={(e) => editForm.setData('is_active', e.target.checked)}
                            className="h-5 w-5 accent-brand"
                        />
                        Bengkel aktif menerima tiket
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={editForm.processing} className="btn-primary">
                            Simpan Perubahan
                        </button>
                    </div>
                </form>
            </Dialog>
        </AppLayout>
    );
}

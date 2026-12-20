export type UserRole = 'dprd_admin' | 'bengkel';

export type ServiceCategory = 'ringan' | 'sedang' | 'berat';

export type ServiceStatus =
    | 'diajukan'
    | 'diterima_bengkel'
    | 'dikerjakan'
    | 'menunggu_verifikasi'
    | 'selesai'
    | 'ditolak'
    | 'dibatalkan';

export type ItemKind = 'part' | 'jasa';

export type EvidenceKind = 'odometer' | 'sebelum' | 'sesudah' | 'nota' | 'pdf_permohonan' | 'pdf_bukti';

export type SignatureRole = 'dprd_pengaju' | 'bengkel_pic' | 'dprd_verifikator';

export interface SharedUser {
    id: number;
    name: string;
    username: string;
    role: UserRole;
    workshop_id: number | null;
    workshop_name: string | null;
}

export interface SharedProps {
    name: string;
    status: string | null;
    authUser: SharedUser | null;
    navCounts: { action_needed: number } | null;
    [key: string]: unknown;
}

export interface Workshop {
    id: number;
    nama: string;
    alamat: string | null;
    telepon: string | null;
    nama_pic: string | null;
    is_active: boolean;
    service_requests_count?: number;
}

export interface UserAccount {
    id: number;
    name: string;
    username: string;
    role: UserRole;
    workshop_id: number | null;
    phone: string | null;
    is_active: boolean;
    workshop?: Workshop | null;
}

export interface Vehicle {
    id: number;
    no_urut: number;
    jenis_kendaraan: string;
    merk_tipe: string;
    nopol_utama: string;
    nopol_alternatif: string | null;
    no_register: string;
    limit_ref_rp: number;
    last_km: number;
    is_active: boolean;
}

export interface VehicleQuota {
    id: number;
    vehicle_id: number;
    tahun: number;
    kategori: ServiceCategory;
    kuota_total: number;
    kuota_terpakai: number;
    satuan_harga_ref: number;
}

export interface QuotaSnapshot {
    id: number;
    kategori: ServiceCategory;
    kuota_total: number;
    kuota_terpakai: number;
    sisa: number;
    satuan_harga_ref: number;
}

export interface ServiceItem {
    id: number;
    service_request_id: number;
    jenis: ItemKind;
    nama_item: string;
    qty: number;
    harga_satuan: number;
    subtotal: number;
}

export interface ServiceEvidence {
    id: number;
    service_request_id: number;
    tipe: EvidenceKind;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    keterangan: string | null;
    uploaded_by: number;
    created_at: string;
}

export interface ServiceSignature {
    id: number;
    service_request_id: number;
    role_ttd: SignatureRole;
    nama_penandatangan: string;
    jabatan: string | null;
    signed_by: number;
    signed_at: string;
}

export interface ServiceStatusLog {
    id: number;
    service_request_id: number;
    from_status: string | null;
    to_status: string;
    actor_id: number;
    catatan: string | null;
    created_at: string;
    actor?: { id: number; name: string; role: UserRole };
}

export interface ServiceRequest {
    id: number;
    kode_tiket: string;
    vehicle_id: number;
    workshop_id: number;
    tahun_anggaran: number;
    nama_driver: string;
    km_servis: number;
    alasan_km_turun: string | null;
    keluhan: string;
    is_darurat: boolean;
    kategori: ServiceCategory;
    status: ServiceStatus;
    estimasi_waktu: string | null;
    tanggal_masuk: string;
    tanggal_selesai: string | null;
    total_biaya: number;
    created_by: number;
    verified_by: number | null;
    verified_at: string | null;
    catatan_admin: string | null;
    catatan_bengkel: string | null;
    created_at: string;
    updated_at: string;
    vehicle?: Vehicle;
    workshop?: Workshop;
    creator?: { id: number; name: string; role: UserRole };
    verifier?: { id: number; name: string; role: UserRole } | null;
    items?: ServiceItem[];
    evidences?: ServiceEvidence[];
    signatures?: ServiceSignature[];
    status_logs?: ServiceStatusLog[];
}

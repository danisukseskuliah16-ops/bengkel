use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, HasMany, model};
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{ServiceCategory, User, Vehicle, Workshop};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ServiceStatus {
    Diajukan,
    DiterimaBengkel,
    Dikerjakan,
    MenungguVerifikasi,
    Selesai,
    Ditolak,
    Dibatalkan,
}

impl ServiceStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Diajukan => "diajukan",
            Self::DiterimaBengkel => "diterima_bengkel",
            Self::Dikerjakan => "dikerjakan",
            Self::MenungguVerifikasi => "menunggu_verifikasi",
            Self::Selesai => "selesai",
            Self::Ditolak => "ditolak",
            Self::Dibatalkan => "dibatalkan",
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Self::Diajukan => "Diajukan",
            Self::DiterimaBengkel => "Diterima Bengkel",
            Self::Dikerjakan => "Dikerjakan",
            Self::MenungguVerifikasi => "Menunggu Verifikasi",
            Self::Selesai => "Selesai",
            Self::Ditolak => "Ditolak",
            Self::Dibatalkan => "Dibatalkan",
        }
    }

    pub fn is_open(&self) -> bool {
        matches!(
            self,
            Self::Diajukan | Self::DiterimaBengkel | Self::Dikerjakan | Self::MenungguVerifikasi
        )
    }

    pub fn refunds_quota(&self) -> bool {
        matches!(self, Self::Ditolak | Self::Dibatalkan)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ItemKind {
    Part,
    Jasa,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum EvidenceKind {
    Odometer,
    Sebelum,
    Sesudah,
    Nota,
    PdfPermohonan,
    PdfBukti,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum SignatureRole {
    DprdPengaju,
    BengkelPic,
    DprdVerifikator,
}

#[model(table = "service_requests")]
pub struct ServiceRequest {
    pub id: u64,
    pub kode_tiket: String,
    pub vehicle_id: u64,
    pub workshop_id: u64,
    pub tahun_anggaran: i32,
    pub nama_driver: String,
    pub km_servis: i32,
    pub alasan_km_turun: Option<String>,
    pub keluhan: String,
    #[default]
    pub is_darurat: bool,
    pub kategori: ServiceCategory,
    #[default]
    pub status: ServiceStatus,
    pub estimasi_waktu: Option<String>,
    pub tanggal_masuk: Timestamp,
    pub tanggal_selesai: Option<Timestamp>,
    #[default]
    pub total_biaya: i64,
    pub created_by: u64,
    pub verified_by: Option<u64>,
    pub verified_at: Option<Timestamp>,
    pub catatan_admin: Option<String>,
    pub catatan_bengkel: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub vehicle: BelongsTo<Vehicle>,
    #[belongs_to]
    pub workshop: BelongsTo<Workshop>,
    #[belongs_to(foreign_key = "created_by")]
    pub creator: BelongsTo<User>,
    #[belongs_to(foreign_key = "verified_by")]
    pub verifier: BelongsTo<Option<User>>,
    #[has_many]
    pub items: HasMany<ServiceItem>,
    #[has_many]
    pub evidences: HasMany<ServiceEvidence>,
    #[has_many]
    pub signatures: HasMany<ServiceSignature>,
    #[has_many]
    pub status_logs: HasMany<ServiceStatusLog>,
}

#[model(table = "service_items")]
pub struct ServiceItem {
    pub id: u64,
    pub service_request_id: u64,
    #[default]
    pub jenis: ItemKind,
    pub nama_item: String,
    #[default]
    pub qty: i32,
    #[default]
    pub harga_satuan: i64,
    #[default]
    pub subtotal: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "service_evidences")]
pub struct ServiceEvidence {
    pub id: u64,
    pub service_request_id: u64,
    pub tipe: EvidenceKind,
    pub original_name: String,
    #[serde(skip)]
    pub storage_path: String,
    pub mime_type: String,
    pub size_bytes: i64,
    pub keterangan: Option<String>,
    pub uploaded_by: u64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "service_signatures")]
pub struct ServiceSignature {
    pub id: u64,
    pub service_request_id: u64,
    pub role_ttd: SignatureRole,
    pub nama_penandatangan: String,
    pub jabatan: Option<String>,
    #[serde(skip)]
    pub storage_path: String,
    pub signed_by: u64,
    pub signed_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "service_status_logs")]
pub struct ServiceStatusLog {
    pub id: u64,
    pub service_request_id: u64,
    pub from_status: Option<String>,
    pub to_status: String,
    pub actor_id: u64,
    pub catatan: Option<String>,
    pub created_at: Timestamp,

    #[belongs_to(foreign_key = "actor_id")]
    pub actor: BelongsTo<User>,
}

pub struct ServiceRequestPolicy;

#[policy]
impl ServiceRequestPolicy {
    pub fn create(user: &User) -> bool {
        user.is_bengkel() && user.workshop_id.is_some()
    }

    pub fn view(user: &User, request: &ServiceRequest) -> Access {
        if Self::can_access(user, request) {
            Access::allow()
        } else {
            // Hide other partner workshops' tickets as 404 for cross-tenant isolation...
            Access::deny_as_not_found()
        }
    }

    pub fn update_work(user: &User, request: &ServiceRequest) -> Access {
        if user.is_dprd() {
            return Access::deny("Admin DPRD hanya memiliki akses pantau pada transaksi servis.");
        }
        if !Self::owns_ticket(user, request) {
            return Access::deny_as_not_found();
        }
        if matches!(
            request.status,
            ServiceStatus::Selesai | ServiceStatus::Ditolak | ServiceStatus::Dibatalkan
        ) {
            return Access::deny("Tiket yang sudah ditutup tidak dapat diubah.");
        }
        Access::allow()
    }

    pub fn upload_evidence(user: &User, request: &ServiceRequest) -> Access {
        if user.is_dprd() {
            return Access::deny("Admin DPRD hanya memiliki akses pantau pada transaksi servis.");
        }
        if !Self::owns_ticket(user, request) {
            return Access::deny_as_not_found();
        }
        if matches!(request.status, ServiceStatus::Ditolak | ServiceStatus::Dibatalkan) {
            return Access::deny("Tiket yang sudah ditolak atau dibatalkan tidak menerima lampiran baru.");
        }
        Access::allow()
    }

    pub fn sign(user: &User, request: &ServiceRequest) -> Access {
        if user.is_dprd() {
            return Access::deny("Admin DPRD hanya memiliki akses pantau pada transaksi servis.");
        }
        if !Self::owns_ticket(user, request) {
            return Access::deny_as_not_found();
        }
        if matches!(request.status, ServiceStatus::Ditolak | ServiceStatus::Dibatalkan) {
            return Access::deny("Tiket yang sudah ditolak atau dibatalkan tidak dapat ditandatangani.");
        }
        Access::allow()
    }
}

impl ServiceRequestPolicy {
    pub fn owns_ticket(user: &User, request: &ServiceRequest) -> bool {
        user.is_bengkel() && user.workshop_id == Some(request.workshop_id)
    }

    pub fn can_access(user: &User, request: &ServiceRequest) -> bool {
        user.is_dprd() || Self::owns_ticket(user, request)
    }
}

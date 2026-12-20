use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{ServiceRequest, User};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ServiceCategory {
    Ringan,
    Sedang,
    Berat,
}

impl ServiceCategory {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Ringan => "ringan",
            Self::Sedang => "sedang",
            Self::Berat => "berat",
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Self::Ringan => "Rusak Ringan",
            Self::Sedang => "Rusak Sedang",
            Self::Berat => "Rusak Berat",
        }
    }
}

#[model]
pub struct Vehicle {
    pub id: u64,
    pub no_urut: i32,
    pub jenis_kendaraan: String,
    pub merk_tipe: String,
    pub nopol_utama: String,
    pub nopol_alternatif: Option<String>,
    pub no_register: String,
    #[default]
    pub limit_ref_rp: i64,
    #[default]
    pub last_km: i32,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub quotas: HasMany<VehicleQuota>,
    #[has_many]
    pub service_requests: HasMany<ServiceRequest>,
}

#[model(table = "vehicle_quotas")]
pub struct VehicleQuota {
    pub id: u64,
    pub vehicle_id: u64,
    pub tahun: i32,
    pub kategori: ServiceCategory,
    #[default]
    pub kuota_total: i32,
    #[default]
    pub kuota_terpakai: i32,
    #[default]
    pub satuan_harga_ref: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub vehicle: BelongsTo<Vehicle>,
}

impl VehicleQuota {
    pub fn remaining(&self) -> i32 {
        (self.kuota_total - self.kuota_terpakai).max(0)
    }
}

pub struct VehiclePolicy;

#[policy]
impl VehiclePolicy {
    pub fn view_any(user: &User) -> bool {
        user.is_dprd()
    }

    pub fn view(user: &User, _vehicle: &Vehicle) -> bool {
        user.is_dprd()
    }

    pub fn manage(user: &User) -> bool {
        user.is_dprd()
    }
}

#[factory(Vehicle)]
pub struct VehicleFactory;

impl VehicleFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Vehicle> {
        static SEQ: std::sync::atomic::AtomicI32 = std::sync::atomic::AtomicI32::new(100);
        let n = SEQ.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        create!(Vehicle {
            no_urut: n,
            jenis_kendaraan: "Kendaraan Dinas Operasional",
            merk_tipe: "Innova 2.0 G",
            nopol_utama: format!("L {n} ZP"),
            no_register: format!("TEST-2026-{n}-1"),
        })
    }
}

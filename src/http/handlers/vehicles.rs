use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;

use crate::actions::service_requests::{DEFAULT_TAHUN, upsert_quota};
use crate::models::{ServiceCategory, ServiceRequest, User, Vehicle, VehiclePolicy, VehicleQuota};

#[laravel::query]
#[derive(Serialize)]
pub struct VehicleFilters {
    #[default]
    #[validate(max_length(100))]
    q: String,
    #[default = 2026]
    tahun: i32,
    #[default]
    hanya_menipis: bool,
}

#[derive(Serialize)]
struct QuotaSnapshot {
    id: u64,
    kategori: ServiceCategory,
    kuota_total: i32,
    kuota_terpakai: i32,
    sisa: i32,
    satuan_harga_ref: i64,
}

#[derive(Serialize)]
struct VehicleWithQuotas {
    vehicle: Vehicle,
    quotas: Vec<QuotaSnapshot>,
    has_exhausted: bool,
}

#[laravel::input(fills = Vehicle)]
#[validate(authorize(VehiclePolicy::manage))]
pub struct StoreVehicle {
    #[validate(min_value(1))]
    no_urut: i32,
    #[validate(required, max_length(255))]
    jenis_kendaraan: String,
    #[validate(required, max_length(255))]
    merk_tipe: String,
    #[transform(uppercase)]
    #[validate(required, max_length(40), unique(Vehicle::nopol_utama))]
    nopol_utama: String,
    #[transform(uppercase)]
    #[validate(max_length(40))]
    nopol_alternatif: Option<String>,
    #[validate(required, max_length(100), unique(Vehicle::no_register))]
    no_register: String,
    #[serde(default)]
    #[validate(min_value(0), max_value(10_000_000_000))]
    limit_ref_rp: i64,
    #[serde(default)]
    #[validate(min_value(0), max_value(9_999_999))]
    last_km: i32,
    #[fill(skip)]
    #[serde(default)]
    #[validate(min_value(0), max_value(50))]
    kuota_ringan: i32,
    #[fill(skip)]
    #[serde(default)]
    #[validate(min_value(0), max_value(50))]
    kuota_sedang: i32,
    #[fill(skip)]
    #[serde(default)]
    #[validate(min_value(0), max_value(50))]
    kuota_berat: i32,
}

#[laravel::input(fills = Vehicle)]
#[validate(authorize(VehiclePolicy::manage))]
pub struct UpdateVehicle {
    #[validate(required, max_length(255))]
    jenis_kendaraan: String,
    #[validate(required, max_length(255))]
    merk_tipe: String,
    #[transform(uppercase)]
    #[validate(max_length(40))]
    nopol_alternatif: Option<String>,
    #[serde(default)]
    #[validate(min_value(0), max_value(10_000_000_000))]
    limit_ref_rp: i64,
    #[serde(default)]
    #[validate(min_value(0), max_value(9_999_999))]
    last_km: i32,
    #[serde(default)]
    is_active: bool,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<VehicleFilters>,
) -> laravel::Result<Page> {
    user.authorize(VehiclePolicy::view_any, ()).await?;

    let q_clean = filters.q.trim().to_lowercase();
    let tahun = if (2020..=2100).contains(&filters.tahun) {
        filters.tahun
    } else {
        DEFAULT_TAHUN
    };

    let vehicles = Vehicle::query().order_by(Vehicle::no_urut).get().await?;
    let quotas = VehicleQuota::query()
        .filter(VehicleQuota::tahun.eq(tahun))
        .get()
        .await?;

    let mut rows = Vec::new();
    for v in vehicles {
        if !q_clean.is_empty() {
            let haystack = format!(
                "{} {} {} {} {}",
                v.nopol_utama,
                v.nopol_alternatif.as_deref().unwrap_or(""),
                v.merk_tipe,
                v.jenis_kendaraan,
                v.no_register
            )
            .to_lowercase();
            if !haystack.contains(&q_clean) {
                continue;
            }
        }

        let mut q_list = Vec::new();
        let mut has_exhausted = false;
        let mut has_low = false;

        for cat in [ServiceCategory::Ringan, ServiceCategory::Sedang, ServiceCategory::Berat] {
            if let Some(q) = quotas.iter().find(|q| q.vehicle_id == v.id && q.kategori == cat) {
                let sisa = q.remaining();
                if q.kuota_total > 0 && sisa == 0 {
                    has_exhausted = true;
                }
                if q.kuota_total > 0 && sisa <= 1 && q.kuota_terpakai > 0 {
                    has_low = true;
                }
                q_list.push(QuotaSnapshot {
                    id: q.id,
                    kategori: cat,
                    kuota_total: q.kuota_total,
                    kuota_terpakai: q.kuota_terpakai,
                    sisa,
                    satuan_harga_ref: q.satuan_harga_ref,
                });
            } else {
                q_list.push(QuotaSnapshot {
                    id: 0,
                    kategori: cat,
                    kuota_total: 0,
                    kuota_terpakai: 0,
                    sisa: 0,
                    satuan_harga_ref: 0,
                });
            }
        }

        if filters.hanya_menipis && !has_exhausted && !has_low {
            continue;
        }

        rows.push(VehicleWithQuotas {
            vehicle: v,
            quotas: q_list,
            has_exhausted,
        });
    }

    Ok(inertia::render(
        "Vehicles/Index",
        props! {
            vehicles => rows,
            filters,
            tahun,
        },
    ))
}

pub async fn show(Authenticated(user): Authenticated<User>, vehicle: Vehicle) -> laravel::Result<Page> {
    user.authorize(VehiclePolicy::view, &vehicle).await?;

    let quotas = VehicleQuota::query()
        .filter(VehicleQuota::vehicle_id.eq(vehicle.id) & VehicleQuota::tahun.eq(DEFAULT_TAHUN))
        .get()
        .await?;
    let requests = ServiceRequest::query()
        .with(ServiceRequest::workshop)
        .filter(ServiceRequest::vehicle_id.eq(vehicle.id))
        .order_by(ServiceRequest::tanggal_masuk.desc())
        .order_by(ServiceRequest::id.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "Vehicles/Show",
        props! {
            vehicle,
            quotas,
            requests,
            tahun => DEFAULT_TAHUN,
        },
    ))
}

pub async fn store(Valid(form): Valid<StoreVehicle>) -> laravel::Result<Redirect> {
    let vehicle = create!(Vehicle { ..&form }).await?;

    upsert_quota(
        vehicle.id,
        DEFAULT_TAHUN,
        ServiceCategory::Ringan,
        form.kuota_ringan,
        3_931_318,
    )
    .await?;
    upsert_quota(
        vehicle.id,
        DEFAULT_TAHUN,
        ServiceCategory::Sedang,
        form.kuota_sedang,
        8_540_000,
    )
    .await?;
    upsert_quota(
        vehicle.id,
        DEFAULT_TAHUN,
        ServiceCategory::Berat,
        form.kuota_berat,
        16_498_070,
    )
    .await?;

    inertia::flash(
        "toast",
        format!("Kendaraan {} berhasil ditambahkan.", vehicle.nopol_utama),
    )?;

    Ok(redirect!(show, &vehicle))
}

pub async fn update(mut vehicle: Vehicle, Valid(form): Valid<UpdateVehicle>) -> laravel::Result<Redirect> {
    update!(vehicle { ..form }).await?;

    inertia::flash("toast", "Data kendaraan berhasil diperbarui.")?;

    Ok(redirect!(show, &vehicle))
}

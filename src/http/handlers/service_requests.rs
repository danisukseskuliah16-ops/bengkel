use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::actions::service_requests::{DEFAULT_TAHUN, SubmitInput, submit};
use crate::models::{
    ServiceCategory, ServiceRequest, ServiceRequestPolicy, ServiceStatus, User, Vehicle, VehicleQuota, Workshop,
};

#[laravel::query]
#[derive(Serialize)]
pub struct ServiceRequestFilters {
    #[default]
    #[validate(max_length(100))]
    q: String,
    status: Option<ServiceStatus>,
    kategori: Option<ServiceCategory>,
    workshop_id: Option<u64>,
    #[default = 2026]
    tahun: i32,
}

#[derive(Serialize)]
struct VehicleChoice {
    id: u64,
    no_urut: i32,
    nopol_utama: String,
    nopol_alternatif: Option<String>,
    merk_tipe: String,
    jenis_kendaraan: String,
    last_km: i32,
    ringan_total: i32,
    ringan_terpakai: i32,
    sedang_total: i32,
    sedang_terpakai: i32,
    berat_total: i32,
    berat_terpakai: i32,
}

#[laravel::input]
#[validate(authorize(ServiceRequestPolicy::create))]
pub struct StoreServiceRequestForm {
    #[validate(min_value(1))]
    vehicle_id: u64,
    #[serde(default = "default_tahun")]
    #[validate(min_value(2020), max_value(2100))]
    tahun_anggaran: i32,
    #[validate(required, max_length(255))]
    nama_driver: String,
    #[validate(min_value(0))]
    km_servis: i32,
    #[validate(max_length(1000))]
    alasan_km_turun: Option<String>,
    #[validate(required, max_length(3000))]
    keluhan: String,
    #[serde(default)]
    is_darurat: bool,
    kategori: ServiceCategory,
    #[serde(default)]
    override_duplikat: bool,
    #[validate(max_length(120))]
    estimasi_waktu: Option<String>,
    #[validate(max_length(1000))]
    catatan_bengkel: Option<String>,
}

fn default_tahun() -> i32 {
    DEFAULT_TAHUN
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<ServiceRequestFilters>,
) -> laravel::Result<Page> {
    let tahun = if (2020..=2100).contains(&filters.tahun) {
        filters.tahun
    } else {
        DEFAULT_TAHUN
    };

    let mut query = ServiceRequest::query()
        .with((ServiceRequest::vehicle, ServiceRequest::workshop))
        .filter(ServiceRequest::tahun_anggaran.eq(tahun));

    if user.is_bengkel() {
        let Some(wid) = user.workshop_id else {
            laravel::abort!(403, "Akun bengkel belum dihubungkan ke bengkel rekanan.");
        };
        query = query.filter(ServiceRequest::workshop_id.eq(wid));
    } else if let Some(wid) = filters.workshop_id {
        query = query.filter(ServiceRequest::workshop_id.eq(wid));
    }

    if let Some(status) = filters.status {
        query = query.filter(ServiceRequest::status.eq(status));
    }
    if let Some(kategori) = filters.kategori {
        query = query.filter(ServiceRequest::kategori.eq(kategori));
    }

    let mut items = query
        .order_by(ServiceRequest::created_at.desc())
        .order_by(ServiceRequest::id.desc())
        .get()
        .await?;

    let q_clean = filters.q.trim().to_lowercase();
    if !q_clean.is_empty() {
        items.retain(|r| {
            let v_nopol = r
                .vehicle
                .try_loaded()
                .map(|v| format!("{} {}", v.nopol_utama, v.merk_tipe))
                .unwrap_or_default();
            let hay = format!("{} {} {} {}", r.kode_tiket, r.nama_driver, r.keluhan, v_nopol).to_lowercase();
            hay.contains(&q_clean)
        });
    }

    let workshops = if user.is_dprd() {
        Workshop::query().order_by(Workshop::id).get().await?
    } else {
        Vec::new()
    };

    Ok(inertia::render(
        "ServiceRequests/Index",
        props! {
            requests => items,
            workshops,
            filters,
            tahun,
        },
    ))
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(ServiceRequestPolicy::create, ()).await?;

    let Some(workshop_id) = user.workshop_id else {
        laravel::abort!(403, "Akun bengkel belum dihubungkan ke bengkel rekanan.");
    };
    let workshop = Workshop::find_or_fail(workshop_id).await?;

    let vehicles = Vehicle::query()
        .filter(Vehicle::is_active.eq(true))
        .order_by(Vehicle::no_urut)
        .get()
        .await?;
    let quotas = VehicleQuota::query()
        .filter(VehicleQuota::tahun.eq(DEFAULT_TAHUN))
        .get()
        .await?;

    let choices: Vec<VehicleChoice> = vehicles
        .into_iter()
        .map(|v| {
            let mut r = (0, 0);
            let mut s = (0, 0);
            let mut b = (0, 0);
            for q in quotas.iter().filter(|q| q.vehicle_id == v.id) {
                match q.kategori {
                    ServiceCategory::Ringan => r = (q.kuota_total, q.kuota_terpakai),
                    ServiceCategory::Sedang => s = (q.kuota_total, q.kuota_terpakai),
                    ServiceCategory::Berat => b = (q.kuota_total, q.kuota_terpakai),
                }
            }
            VehicleChoice {
                id: v.id,
                no_urut: v.no_urut,
                nopol_utama: v.nopol_utama,
                nopol_alternatif: v.nopol_alternatif,
                merk_tipe: v.merk_tipe,
                jenis_kendaraan: v.jenis_kendaraan,
                last_km: v.last_km,
                ringan_total: r.0,
                ringan_terpakai: r.1,
                sedang_total: s.0,
                sedang_terpakai: s.1,
                berat_total: b.0,
                berat_terpakai: b.1,
            }
        })
        .collect();

    Ok(inertia::render(
        "ServiceRequests/Create",
        props! {
            vehicles => choices,
            workshop,
            tahun => DEFAULT_TAHUN,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<StoreServiceRequestForm>,
) -> laravel::Result<Redirect> {
    let Some(workshop_id) = user.workshop_id else {
        laravel::abort!(403, "Akun bengkel belum dihubungkan ke bengkel rekanan.");
    };

    let created = submit(
        &user,
        SubmitInput {
            vehicle_id: form.vehicle_id,
            workshop_id,
            tahun_anggaran: form.tahun_anggaran,
            nama_driver: form.nama_driver,
            km_servis: form.km_servis,
            alasan_km_turun: form.alasan_km_turun,
            keluhan: form.keluhan,
            is_darurat: form.is_darurat,
            kategori: form.kategori,
            override_duplikat: form.override_duplikat,
            estimasi_waktu: form.estimasi_waktu,
            catatan_bengkel: form.catatan_bengkel,
        },
    )
    .await?;

    inertia::flash(
        "toast",
        format!(
            "Tiket {} dibuat dan kuota {} telah dikunci. Lengkapi rincian kerja, foto bukti & tanda tangan di bawah.",
            created.kode_tiket,
            created.kategori.label()
        ),
    )?;

    Ok(redirect!(show, &created))
}

pub async fn show(Authenticated(user): Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Page> {
    let req = ServiceRequest::query()
        .with((
            ServiceRequest::vehicle,
            ServiceRequest::workshop,
            ServiceRequest::creator,
            ServiceRequest::verifier,
            ServiceRequest::items,
            ServiceRequest::evidences,
            ServiceRequest::signatures,
            ServiceRequest::status_logs.with(crate::models::ServiceStatusLog::actor),
        ))
        .find_or_fail(id)
        .await?;

    user.authorize(ServiceRequestPolicy::view, &req).await?;

    let quotas = VehicleQuota::query()
        .filter(VehicleQuota::vehicle_id.eq(req.vehicle_id) & VehicleQuota::tahun.eq(req.tahun_anggaran))
        .get()
        .await?;

    Ok(inertia::render(
        "ServiceRequests/Show",
        props! {
            serviceRequest => req,
            quotas,
        },
    ))
}

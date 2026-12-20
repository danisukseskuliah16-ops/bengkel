use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::actions::service_requests::DEFAULT_TAHUN;
use crate::models::{ServiceCategory, ServiceRequest, ServiceStatus, User, Vehicle, VehicleQuota, Workshop};

#[derive(Serialize)]
struct LowQuotaVehicle {
    id: u64,
    nopol_utama: String,
    merk_tipe: String,
    jenis_kendaraan: String,
    exhausted_categories: Vec<String>,
    ringan_sisa: i32,
    ringan_total: i32,
    sedang_sisa: i32,
    sedang_total: i32,
    berat_sisa: i32,
    berat_total: i32,
}

#[derive(Serialize)]
struct WorkshopStat {
    id: u64,
    nama: String,
    active_count: i64,
    total_count: i64,
}

#[derive(Serialize)]
struct DashboardSummary {
    tahun: i32,
    total_kendaraan: i64,
    total_kuota: i32,
    kuota_terpakai: i32,
    menunggu_verifikasi: i64,
    diajukan: i64,
    dalam_pengerjaan: i64,
    selesai_tahun_ini: i64,
}

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let base_query = if user.is_dprd() {
        ServiceRequest::query()
    } else if let Some(wid) = user.workshop_id {
        ServiceRequest::query().filter(ServiceRequest::workshop_id.eq(wid))
    } else {
        laravel::abort!(403, "Akun bengkel belum dihubungkan ke bengkel rekanan.");
    };

    let all_requests_raw = base_query
        .with((ServiceRequest::vehicle, ServiceRequest::workshop))
        .filter(ServiceRequest::tahun_anggaran.eq(DEFAULT_TAHUN))
        .order_by(ServiceRequest::updated_at.desc())
        .order_by(ServiceRequest::id.desc())
        .get()
        .await?;

    let menunggu_verifikasi = all_requests_raw
        .iter()
        .filter(|r| r.status == ServiceStatus::MenungguVerifikasi)
        .count() as i64;
    let diajukan = all_requests_raw
        .iter()
        .filter(|r| r.status == ServiceStatus::Diajukan)
        .count() as i64;
    let dalam_pengerjaan = all_requests_raw
        .iter()
        .filter(|r| matches!(r.status, ServiceStatus::DiterimaBengkel | ServiceStatus::Dikerjakan))
        .count() as i64;
    let selesai_tahun_ini = all_requests_raw
        .iter()
        .filter(|r| r.status == ServiceStatus::Selesai)
        .count() as i64;

    let (total_kendaraan, total_kuota, kuota_terpakai, low_quota_vehicles, placeholder_workshops, workshop_stats) =
        if user.is_dprd() {
            let vehicles = Vehicle::query()
                .filter(Vehicle::is_active.eq(true))
                .order_by(Vehicle::no_urut)
                .get()
                .await?;
            let quotas = VehicleQuota::query()
                .filter(VehicleQuota::tahun.eq(DEFAULT_TAHUN))
                .get()
                .await?;
            let workshops = Workshop::query().order_by(Workshop::id).get().await?;
            let placeholder_count = workshops.iter().filter(|w| w.nama.contains("[REAL DATA]")).count();

            let stats: Vec<WorkshopStat> = workshops
                .iter()
                .map(|w| {
                    let active_count = all_requests_raw
                        .iter()
                        .filter(|r| r.workshop_id == w.id && r.status.is_open())
                        .count() as i64;
                    let total_count = all_requests_raw.iter().filter(|r| r.workshop_id == w.id).count() as i64;
                    WorkshopStat {
                        id: w.id,
                        nama: w.nama.clone(),
                        active_count,
                        total_count,
                    }
                })
                .collect();

            let mut total_k = 0_i32;
            let mut used_k = 0_i32;
            let mut low_list = Vec::new();

            for v in &vehicles {
                let mut r = (0, 0);
                let mut s = (0, 0);
                let mut b = (0, 0);
                let mut exhausted = Vec::new();

                for q in quotas.iter().filter(|q| q.vehicle_id == v.id) {
                    total_k += q.kuota_total;
                    used_k += q.kuota_terpakai;
                    match q.kategori {
                        ServiceCategory::Ringan => r = (q.remaining(), q.kuota_total),
                        ServiceCategory::Sedang => s = (q.remaining(), q.kuota_total),
                        ServiceCategory::Berat => b = (q.remaining(), q.kuota_total),
                    }
                    if q.kuota_total > 0 && q.remaining() == 0 {
                        exhausted.push(q.kategori.label().to_owned());
                    }
                }

                if !exhausted.is_empty() || (r.1 > 0 && r.0 <= 1 && r.0 < r.1) {
                    low_list.push(LowQuotaVehicle {
                        id: v.id,
                        nopol_utama: v.nopol_utama.clone(),
                        merk_tipe: v.merk_tipe.clone(),
                        jenis_kendaraan: v.jenis_kendaraan.clone(),
                        exhausted_categories: exhausted,
                        ringan_sisa: r.0,
                        ringan_total: r.1,
                        sedang_sisa: s.0,
                        sedang_total: s.1,
                        berat_sisa: b.0,
                        berat_total: b.1,
                    });
                }
            }

            (
                vehicles.len() as i64,
                total_k,
                used_k,
                low_list,
                placeholder_count,
                stats,
            )
        } else {
            (0, 0, 0, Vec::new(), 0, Vec::new())
        };

    let action_queue: Vec<_> = all_requests_raw
        .into_iter()
        .filter(|r| r.status.is_open())
        .take(12)
        .collect();

    let summary = DashboardSummary {
        tahun: DEFAULT_TAHUN,
        total_kendaraan,
        total_kuota,
        kuota_terpakai,
        menunggu_verifikasi,
        diajukan,
        dalam_pengerjaan,
        selesai_tahun_ini,
    };

    Ok(inertia::render(
        "Dashboard",
        props! {
            summary,
            actionQueue => action_queue,
            lowQuotaVehicles => low_quota_vehicles,
            placeholderWorkshops => placeholder_workshops,
            workshopStats => workshop_stats,
        },
    ))
}

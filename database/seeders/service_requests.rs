use laravel::db;
use laravel::db::seeder;
use laravel::model::{create, update};
use laravel::time::Timestamp;

use crate::actions::service_requests::DEFAULT_TAHUN;
use crate::models::{
    ItemKind, ServiceCategory, ServiceItem, ServiceRequest, ServiceStatus, ServiceStatusLog, User, Vehicle, Workshop,
};

struct DummyTicket {
    kode_tiket: &'static str,
    workshop_idx: usize,
    nopol: &'static str,
    driver: &'static str,
    km: i32,
    keluhan: &'static str,
    kategori: ServiceCategory,
    is_darurat: bool,
    status: ServiceStatus,
    estimasi: Option<&'static str>,
    catatan: Option<&'static str>,
    items: &'static [(ItemKind, &'static str, i32, i64)],
}

const DUMMY_TICKETS: [DummyTicket; 9] = [
    DummyTicket {
        kode_tiket: "SRV-2026-0001",
        workshop_idx: 0,
        nopol: "L 3 AP",
        driver: "Hendra Wijaya",
        km: 42_150,
        keluhan: "Ganti oli mesin berkala dan cek kampas rem depan.",
        kategori: ServiceCategory::Ringan,
        is_darurat: false,
        status: ServiceStatus::Diajukan,
        estimasi: Some("1 hari kerja"),
        catatan: Some("Menunggu konfirmasi penerimaan unit."),
        items: &[],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0002",
        workshop_idx: 0,
        nopol: "L 6 AP",
        driver: "Suryanto",
        km: 28_400,
        keluhan: "AC kurang dingin dan bunyi berdecit saat start pagi.",
        kategori: ServiceCategory::Sedang,
        is_darurat: false,
        status: ServiceStatus::Dikerjakan,
        estimasi: Some("2 hari kerja"),
        catatan: Some("Sedang pembersihan evaporator dan isi ulang freon."),
        items: &[
            (ItemKind::Part, "Filter Kabin AC", 1, 245_000),
            (ItemKind::Part, "Freon R134a + Oli Kompresor", 1, 385_000),
            (ItemKind::Jasa, "Jasa Servis AC & Belt", 1, 450_000),
        ],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0003",
        workshop_idx: 0,
        nopol: "L 1040 CP",
        driver: "Bambang Setiawan",
        km: 61_800,
        keluhan: "Tune up ringan dan spooring balancing.",
        kategori: ServiceCategory::Ringan,
        is_darurat: false,
        status: ServiceStatus::Selesai,
        estimasi: Some("1 hari kerja"),
        catatan: Some("Unit sudah selesai diservis dan siap dipakai."),
        items: &[
            (ItemKind::Part, "Oli Mesin Synthetic (6 Liter)", 1, 780_000),
            (ItemKind::Part, "Filter Oli", 1, 145_000),
            (ItemKind::Jasa, "Jasa Tune Up & Spooring", 1, 420_000),
        ],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0004",
        workshop_idx: 1,
        nopol: "L 8 AP",
        driver: "Agus Pratama",
        km: 19_300,
        keluhan: "Cek rutin 20.000 km dan rotasi ban.",
        kategori: ServiceCategory::Ringan,
        is_darurat: false,
        status: ServiceStatus::Diajukan,
        estimasi: Some("1 hari kerja"),
        catatan: None,
        items: &[],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0005",
        workshop_idx: 1,
        nopol: "L 1337 CP",
        driver: "Dwi Santoso",
        km: 87_500,
        keluhan: "Kopling selip saat menanjak dan getar pada transmisi.",
        kategori: ServiceCategory::Berat,
        is_darurat: true,
        status: ServiceStatus::Dikerjakan,
        estimasi: Some("3 hari kerja"),
        catatan: Some("Kopling lama aus, proses pemasangan set baru."),
        items: &[
            (ItemKind::Part, "Set Kopling Innova", 1, 2_850_000),
            (ItemKind::Jasa, "Jasa Turun Transmisi", 1, 1_350_000),
        ],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0006",
        workshop_idx: 1,
        nopol: "L 7 AP",
        driver: "Rudi Hartono",
        km: 24_600,
        keluhan: "Penggantian oli, filter udara, dan pengecekan aki.",
        kategori: ServiceCategory::Ringan,
        is_darurat: false,
        status: ServiceStatus::Selesai,
        estimasi: Some("1 hari kerja"),
        catatan: Some("Aki normal 12.6V, oli dan filter sudah diganti."),
        items: &[
            (ItemKind::Part, "Oli Mesin 0W-20 (4 Liter)", 1, 620_000),
            (ItemKind::Part, "Filter Udara", 1, 195_000),
            (ItemKind::Jasa, "Jasa Servis Berkala", 1, 310_000),
        ],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0007",
        workshop_idx: 2,
        nopol: "L 1379 DP",
        driver: "Slamet Riyadi",
        km: 54_200,
        keluhan: "Kaki-kaki depan bunyi gluduk di jalan tidak rata.",
        kategori: ServiceCategory::Sedang,
        is_darurat: false,
        status: ServiceStatus::Diajukan,
        estimasi: Some("2 hari kerja"),
        catatan: Some("Perlu pengecekan tie rod dan stabilizer link."),
        items: &[],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0008",
        workshop_idx: 2,
        nopol: "L 1844 BP",
        driver: "Fajar Nugroho",
        km: 68_900,
        keluhan: "Pengecekan sistem pengereman dan lampu sein kiri.",
        kategori: ServiceCategory::Ringan,
        is_darurat: false,
        status: ServiceStatus::DiterimaBengkel,
        estimasi: Some("1 hari kerja"),
        catatan: Some("Unit sudah tiba di bengkel, antre masuk stall."),
        items: &[],
    },
    DummyTicket {
        kode_tiket: "SRV-2026-0009",
        workshop_idx: 2,
        nopol: "L 1385 DP",
        driver: "Wahyu Hidayat",
        km: 39_400,
        keluhan: "Penggantian kampas rem depan dan kuras minyak rem.",
        kategori: ServiceCategory::Sedang,
        is_darurat: false,
        status: ServiceStatus::Selesai,
        estimasi: Some("1 hari kerja"),
        catatan: Some("Pengereman sudah diuji jalan dan pakem."),
        items: &[
            (ItemKind::Part, "Kampas Rem Depan Civic", 1, 890_000),
            (ItemKind::Part, "Minyak Rem DOT 4", 1, 145_000),
            (ItemKind::Jasa, "Jasa Rem & Kaki-Kaki", 1, 420_000),
        ],
    },
];

/// Seeds 9 editable dummy service requests (3 per workshop) idempotently so all workflows are live.
#[seeder]
pub async fn service_requests() -> laravel::Result<()> {
    let workshops = Workshop::query().order_by(Workshop::id).get().await?;
    if workshops.len() < 3 {
        return Ok(());
    }

    let users = User::query().order_by(User::id).get().await?;
    let fallback_actor = users.first().map(|u| u.id).unwrap_or(1);

    for t in DUMMY_TICKETS {
        let already_exists = ServiceRequest::query()
            .filter(ServiceRequest::kode_tiket.eq(t.kode_tiket))
            .first()
            .await?
            .is_some();
        if already_exists {
            continue;
        }

        let workshop = &workshops[t.workshop_idx];
        let Some(mut vehicle) = Vehicle::query()
            .filter(Vehicle::nopol_utama.eq(t.nopol))
            .first()
            .await?
        else {
            continue;
        };

        let actor_id = users
            .iter()
            .find(|u| u.workshop_id == Some(workshop.id))
            .map(|u| u.id)
            .unwrap_or(fallback_actor);

        let now: Timestamp = laravel::now().into();
        let vid = vehicle.id;
        let wid = workshop.id;
        let cat = t.kategori.as_str();
        let total_biaya: i64 = t.items.iter().map(|(_, _, qty, price)| i64::from(*qty) * *price).sum();
        let finished_at = (t.status == ServiceStatus::Selesai).then_some(now);

        db::transaction(async |tx| {
            let quota_row = db::query!(
                tx,
                "SELECT id, kuota_total, kuota_terpakai FROM vehicle_quotas \
                 WHERE vehicle_id = {vid} AND tahun = {DEFAULT_TAHUN} AND kategori = {cat} \
                 FOR UPDATE"
            )
            .select_one()
            .await?;

            if let Some(row) = quota_row {
                let qid: i64 = row.try_get("id")?;
                let q_total: i32 = row.try_get("kuota_total")?;
                let q_used: i32 = row.try_get("kuota_terpakai")?;
                if q_used < q_total {
                    db::query!(
                        tx,
                        "UPDATE vehicle_quotas SET kuota_terpakai = kuota_terpakai + 1, updated_at = NOW() WHERE id = {qid}"
                    )
                    .update()
                    .await?;
                }
            }

            let req = create!(ServiceRequest {
                kode_tiket: t.kode_tiket,
                vehicle_id: vid,
                workshop_id: wid,
                tahun_anggaran: DEFAULT_TAHUN,
                nama_driver: t.driver,
                km_servis: t.km,
                alasan_km_turun: None::<String>,
                keluhan: t.keluhan,
                is_darurat: t.is_darurat,
                kategori: t.kategori,
                status: t.status,
                total_biaya,
                estimasi_waktu: t.estimasi.map(str::to_owned),
                tanggal_masuk: now,
                tanggal_selesai: finished_at,
                created_by: actor_id,
                catatan_bengkel: t.catatan.map(str::to_owned),
            })
            .await?;

            for (jenis, nama_item, qty, harga_satuan) in t.items {
                create!(ServiceItem {
                    service_request_id: req.id,
                    jenis: *jenis,
                    nama_item: *nama_item,
                    qty: *qty,
                    harga_satuan: *harga_satuan,
                    subtotal: i64::from(*qty) * *harga_satuan,
                })
                .await?;
            }

            create!(ServiceStatusLog {
                service_request_id: req.id,
                from_status: None::<String>,
                to_status: ServiceStatus::Diajukan.as_str(),
                actor_id,
                catatan: Some(format!("Pengajuan servis kategori {}.", t.kategori.label())),
                created_at: now,
            })
            .await?;

            if t.status != ServiceStatus::Diajukan {
                create!(ServiceStatusLog {
                    service_request_id: req.id,
                    from_status: Some(ServiceStatus::Diajukan.as_str()),
                    to_status: t.status.as_str(),
                    actor_id,
                    catatan: t.catatan.map(str::to_owned),
                    created_at: now,
                })
                .await?;
            }

            if t.status == ServiceStatus::Selesai && t.km > vehicle.last_km {
                update!(vehicle { last_km: t.km }).await?;
            }

            Ok(())
        })
        .await?;
    }

    Ok(())
}

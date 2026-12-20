use laravel::db;
use laravel::model::{create, update};
use laravel::time::Timestamp;
use laravel::validation::invalid;

use crate::models::{
    EvidenceKind, ItemKind, ServiceCategory, ServiceEvidence, ServiceItem, ServiceRequest, ServiceSignature,
    ServiceStatus, ServiceStatusLog, SignatureRole, User, Vehicle, VehicleQuota, Workshop,
};
use crate::services::storage;

pub const DEFAULT_TAHUN: i32 = 2026;

pub struct SubmitInput {
    pub vehicle_id: u64,
    pub workshop_id: u64,
    pub tahun_anggaran: i32,
    pub nama_driver: String,
    pub km_servis: i32,
    pub alasan_km_turun: Option<String>,
    pub keluhan: String,
    pub is_darurat: bool,
    pub kategori: ServiceCategory,
    pub override_duplikat: bool,
    pub estimasi_waktu: Option<String>,
    pub catatan_bengkel: Option<String>,
}

pub async fn submit(actor: &User, input: SubmitInput) -> laravel::Result<ServiceRequest> {
    let effective_category = if input.is_darurat {
        ServiceCategory::Berat
    } else {
        input.kategori
    };
    let cat_str = effective_category.as_str();
    let tahun = input.tahun_anggaran;
    let vehicle_id = input.vehicle_id;
    let workshop_id = input.workshop_id;

    let vehicle = Vehicle::find_or_fail(vehicle_id).await?;
    let workshop = Workshop::find_or_fail(workshop_id).await?;

    if !vehicle.is_active {
        invalid!(vehicle_id => "Kendaraan ini sedang tidak aktif.");
    }
    if !workshop.is_active {
        invalid!(workshop_id => "Bengkel rekanan ini sedang tidak aktif.");
    }

    if input.km_servis < vehicle.last_km {
        let has_reason = input.alasan_km_turun.as_deref().is_some_and(|s| !s.trim().is_empty());
        if !has_reason {
            invalid!(
                alasan_km_turun => format!(
                    "KM ({}) lebih rendah dari catatan terakhir ({}). Isi alasan tertulis terlebih dahulu.",
                    input.km_servis, vehicle.last_km
                )
            );
        }
    }

    let created = db::transaction(async |tx| {
        // Lock the quota row so concurrent submissions cannot overspend the final slot...
        let quota_row = db::query!(
            tx,
            "SELECT id, kuota_total, kuota_terpakai FROM vehicle_quotas \
             WHERE vehicle_id = {vehicle_id} AND tahun = {tahun} AND kategori = {cat_str} \
             FOR UPDATE"
        )
        .select_one()
        .await?;

        let Some(quota_row) = quota_row else {
            invalid!(
                kategori => format!(
                    "Kuota {} tahun {} belum diatur untuk {}.",
                    effective_category.label(),
                    tahun,
                    vehicle.nopol_utama
                )
            );
        };

        let quota_id: i64 = quota_row.try_get("id")?;
        let kuota_total: i32 = quota_row.try_get("kuota_total")?;
        let kuota_terpakai: i32 = quota_row.try_get("kuota_terpakai")?;

        if kuota_terpakai >= kuota_total {
            invalid!(
                kategori => format!(
                    "Kuota {} untuk {} sudah habis ({}/{}).",
                    effective_category.label(),
                    vehicle.nopol_utama,
                    kuota_terpakai,
                    kuota_total
                )
            );
        }

        if !input.override_duplikat {
            let open_duplicate = db::query!(
                tx,
                "SELECT COUNT(*) FROM service_requests \
                 WHERE vehicle_id = {vehicle_id} AND tahun_anggaran = {tahun} \
                   AND kategori = {cat_str} \
                   AND status IN ('diajukan', 'diterima_bengkel', 'dikerjakan', 'menunggu_verifikasi')"
            )
            .scalar::<i64>()
            .await?
            .unwrap_or(0);

            if open_duplicate > 0 {
                invalid!(
                    vehicle_id => format!(
                        "Masih ada tiket aktif kategori {} untuk {}. Selesaikan dulu atau centang izin tiket tambahan.",
                        effective_category.label(),
                        vehicle.nopol_utama
                    )
                );
            }
        }

        let lock_key = 728_391_000_i64 + i64::from(tahun);
        db::query!(tx, "SELECT pg_advisory_xact_lock({lock_key})")
            .statement()
            .await?;

        let seq = db::query!(
            tx,
            "SELECT COUNT(*) + 1 FROM service_requests WHERE tahun_anggaran = {tahun}"
        )
        .scalar::<i64>()
        .await?
        .unwrap_or(1);
        let kode_tiket = format!("SRV-{tahun}-{seq:04}");

        db::query!(
            tx,
            "UPDATE vehicle_quotas SET kuota_terpakai = kuota_terpakai + 1, updated_at = NOW() WHERE id = {quota_id}"
        )
        .update()
        .await?;

        let now: Timestamp = laravel::now().into();
        let req = create!(ServiceRequest {
            kode_tiket: &kode_tiket,
            vehicle_id,
            workshop_id,
            tahun_anggaran: tahun,
            nama_driver: input.nama_driver.trim(),
            km_servis: input.km_servis,
            alasan_km_turun: input
                .alasan_km_turun
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_owned),
            keluhan: input.keluhan.trim(),
            is_darurat: input.is_darurat,
            kategori: effective_category,
            status: ServiceStatus::Diajukan,
            estimasi_waktu: input
                .estimasi_waktu
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_owned),
            tanggal_masuk: now,
            created_by: actor.id,
            catatan_bengkel: input
                .catatan_bengkel
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_owned),
        })
        .await?;

        create!(ServiceStatusLog {
            service_request_id: req.id,
            from_status: None::<String>,
            to_status: ServiceStatus::Diajukan.as_str(),
            actor_id: actor.id,
            catatan: Some(if input.is_darurat {
                "Pengajuan darurat (otomatis memakai kuota Rusak Berat).".to_owned()
            } else {
                format!("Pengajuan servis kategori {}.", effective_category.label())
            }),
            created_at: now,
        })
        .await?;

        Ok(req)
    })
    .await?;

    Ok(created)
}

pub struct TransitionInput {
    pub next_status: ServiceStatus,
    pub estimasi_waktu: Option<String>,
    pub catatan: Option<String>,
}

pub async fn transition(
    actor: &User,
    mut req: ServiceRequest,
    input: TransitionInput,
) -> laravel::Result<ServiceRequest> {
    let from = req.status;
    let to = input.next_status;

    let allowed = actor.is_bengkel()
        && actor.workshop_id == Some(req.workshop_id)
        && matches!(
            (from, to),
            (ServiceStatus::Diajukan, ServiceStatus::DiterimaBengkel)
                | (ServiceStatus::Diajukan, ServiceStatus::Dikerjakan)
                | (ServiceStatus::Diajukan, ServiceStatus::Selesai)
                | (ServiceStatus::Diajukan, ServiceStatus::Ditolak)
                | (ServiceStatus::Diajukan, ServiceStatus::Dibatalkan)
                | (ServiceStatus::DiterimaBengkel, ServiceStatus::Diajukan)
                | (ServiceStatus::DiterimaBengkel, ServiceStatus::Dikerjakan)
                | (ServiceStatus::DiterimaBengkel, ServiceStatus::Selesai)
                | (ServiceStatus::DiterimaBengkel, ServiceStatus::Dibatalkan)
                | (ServiceStatus::Dikerjakan, ServiceStatus::Diajukan)
                | (ServiceStatus::Dikerjakan, ServiceStatus::DiterimaBengkel)
                | (ServiceStatus::Dikerjakan, ServiceStatus::Selesai)
                | (ServiceStatus::Dikerjakan, ServiceStatus::Dibatalkan)
                | (ServiceStatus::MenungguVerifikasi, ServiceStatus::Dikerjakan)
                | (ServiceStatus::MenungguVerifikasi, ServiceStatus::Selesai)
                | (ServiceStatus::MenungguVerifikasi, ServiceStatus::Dibatalkan)
                | (ServiceStatus::Selesai, ServiceStatus::Dikerjakan)
        );

    if !allowed {
        invalid!(
            next_status => format!(
                "Transisi status dari {} ke {} tidak diizinkan untuk akun Anda.",
                from.label(),
                to.label()
            )
        );
    }

    if matches!(to, ServiceStatus::Ditolak | ServiceStatus::Dibatalkan)
        && input.catatan.as_deref().is_none_or(|c| c.trim().is_empty())
    {
        invalid!(catatan => "Alasan penolakan/pembatalan wajib diisi.");
    }

    let now: Timestamp = laravel::now().into();
    let updated = db::transaction(async |tx| {
        let mut upd = req.update().status(to);

        if let Some(est) = input.estimasi_waktu.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
            upd = upd.estimasi_waktu(Some(est.to_owned()));
        }

        if let Some(note) = input.catatan.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
            upd = upd.catatan_bengkel(Some(note.to_owned()));
        }

        if to == ServiceStatus::Selesai {
            upd = upd.tanggal_selesai(Some(now));
        } else if from == ServiceStatus::Selesai {
            upd = upd.tanggal_selesai(None::<Timestamp>);
        }

        upd.await?;

        if to.refunds_quota() && !from.refunds_quota() {
            let vid = req.vehicle_id;
            let tahun = req.tahun_anggaran;
            let kat = req.kategori.as_str();
            db::query!(
                tx,
                "UPDATE vehicle_quotas \
                 SET kuota_terpakai = GREATEST(kuota_terpakai - 1, 0), updated_at = NOW() \
                 WHERE vehicle_id = {vid} AND tahun = {tahun} AND kategori = {kat}"
            )
            .update()
            .await?;
        }

        if to == ServiceStatus::Selesai {
            let mut vehicle = Vehicle::find_or_fail(req.vehicle_id).await?;
            if req.km_servis > vehicle.last_km {
                update!(vehicle { last_km: req.km_servis }).await?;
            }
        }

        create!(ServiceStatusLog {
            service_request_id: req.id,
            from_status: Some(from.as_str()),
            to_status: to.as_str(),
            actor_id: actor.id,
            catatan: input
                .catatan
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_owned),
            created_at: now,
        })
        .await?;

        Ok(req)
    })
    .await?;

    Ok(updated)
}

pub async fn add_item(
    req: &ServiceRequest,
    jenis: ItemKind,
    nama_item: &str,
    qty: i32,
    harga_satuan: i64,
) -> laravel::Result<ServiceItem> {
    let Some(subtotal) = i64::from(qty).checked_mul(harga_satuan) else {
        invalid!(harga_satuan => "Subtotal melebihi batas perhitungan.");
    };

    db::transaction(async |tx| {
        let item = create!(ServiceItem {
            service_request_id: req.id,
            jenis,
            nama_item: nama_item.trim(),
            qty,
            harga_satuan,
            subtotal,
        })
        .await?;

        recompute_total(tx, req.id).await?;

        Ok(item)
    })
    .await
}

pub async fn remove_item(req_id: u64, item: ServiceItem) -> laravel::Result<()> {
    db::transaction(async |tx| {
        item.delete().await?;
        recompute_total(tx, req_id).await?;
        Ok(())
    })
    .await
}

async fn recompute_total(tx: &mut db::Transaction<'_>, req_id: u64) -> laravel::Result<()> {
    let total = db::query!(
        tx,
        "SELECT COALESCE(SUM(subtotal), 0)::bigint FROM service_items WHERE service_request_id = {req_id}"
    )
    .scalar::<i64>()
    .await?
    .unwrap_or(0);

    db::query!(
        tx,
        "UPDATE service_requests SET total_biaya = {total}, updated_at = NOW() WHERE id = {req_id}"
    )
    .update()
    .await?;

    Ok(())
}

pub async fn attach_evidence(
    actor: &User,
    req: &ServiceRequest,
    tipe: EvidenceKind,
    original_name: &str,
    mime_type: &str,
    bytes: Vec<u8>,
    keterangan: Option<&str>,
) -> laravel::Result<ServiceEvidence> {
    let ext = match mime_type {
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp",
        "application/pdf" => "pdf",
        _ => invalid!(file => "Format file harus JPEG, PNG, WebP, atau PDF."),
    };

    let tipe_str = match tipe {
        EvidenceKind::Odometer => "odometer",
        EvidenceKind::Sebelum => "sebelum",
        EvidenceKind::Sesudah => "sesudah",
        EvidenceKind::Nota => "nota",
        EvidenceKind::PdfPermohonan => "pdf_permohonan",
        EvidenceKind::PdfBukti => "pdf_bukti",
    };

    let id_token = laravel::str::uuid7();
    let storage_path = format!("{}/{}/{tipe_str}_{id_token}.{ext}", req.tahun_anggaran, req.kode_tiket);
    let size_bytes = i64::try_from(bytes.len()).unwrap_or(0);

    storage::put(&storage_path, bytes, mime_type).await?;

    let evidence = create!(ServiceEvidence {
        service_request_id: req.id,
        tipe,
        original_name: sanitize_display_name(original_name),
        storage_path: &storage_path,
        mime_type,
        size_bytes,
        keterangan: keterangan.map(str::trim).filter(|s| !s.is_empty()).map(str::to_owned),
        uploaded_by: actor.id,
    })
    .await?;

    Ok(evidence)
}

pub async fn record_signature(
    actor: &User,
    req: &ServiceRequest,
    role_ttd: SignatureRole,
    nama_penandatangan: &str,
    jabatan: Option<&str>,
    png_bytes: Vec<u8>,
) -> laravel::Result<ServiceSignature> {
    let role_str = match role_ttd {
        SignatureRole::DprdPengaju => "dprd_pengaju",
        SignatureRole::BengkelPic => "bengkel_pic",
        SignatureRole::DprdVerifikator => "dprd_verifikator",
    };
    let storage_path = format!("{}/{}/ttd_{role_str}.png", req.tahun_anggaran, req.kode_tiket);

    storage::put(&storage_path, png_bytes, "image/png").await?;

    let now: Timestamp = laravel::now().into();
    let sig = ServiceSignature::update_or_create(
        ServiceSignature::service_request_id.eq(req.id) & ServiceSignature::role_ttd.eq(role_ttd),
        create!(ServiceSignature {
            nama_penandatangan: nama_penandatangan.trim(),
            jabatan: jabatan.map(str::trim).filter(|s| !s.is_empty()).map(str::to_owned),
            storage_path: &storage_path,
            signed_by: actor.id,
            signed_at: now,
            ..
        }),
    )
    .await?;

    Ok(sig)
}

pub fn decode_png_data_url(data_url: &str) -> laravel::Result<Vec<u8>> {
    const PREFIX: &str = "data:image/png;base64,";
    let Some(b64) = data_url.trim().strip_prefix(PREFIX) else {
        invalid!(signature => "Format tanda tangan harus PNG base64 yang valid.");
    };
    if b64.len() > 720 * 1024 {
        invalid!(signature => "Data tanda tangan PNG melebihi batas 512 KB.");
    }

    let bytes = decode_base64(b64).unwrap_or_default();
    if bytes.len() < 16 || bytes.len() > 512 * 1024 || &bytes[..8] != b"\x89PNG\r\n\x1a\n" {
        invalid!(signature => "Data tanda tangan PNG tidak valid atau melebihi 512 KB.");
    }

    Ok(bytes)
}

fn sanitize_display_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .filter(|c| !c.is_control() && *c != '/' && *c != '\\')
        .take(120)
        .collect();
    if cleaned.trim().is_empty() {
        "lampiran".to_owned()
    } else {
        cleaned.trim().to_owned()
    }
}

fn decode_base64(input: &str) -> Option<Vec<u8>> {
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    let mut buf: u32 = 0;
    let mut bits: u8 = 0;

    for b in input.bytes() {
        if b.is_ascii_whitespace() {
            continue;
        }
        if b == b'=' {
            break;
        }
        let val = match b {
            b'A'..=b'Z' => b - b'A',
            b'a'..=b'z' => b - b'a' + 26,
            b'0'..=b'9' => b - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            _ => return None,
        };
        buf = (buf << 6) | u32::from(val);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((buf >> bits) as u8);
        }
    }

    Some(out)
}

pub async fn upsert_quota(
    vehicle_id: u64,
    tahun: i32,
    kategori: ServiceCategory,
    kuota_total: i32,
    satuan_harga_ref: i64,
) -> laravel::Result<VehicleQuota> {
    let existing = VehicleQuota::query()
        .filter(
            VehicleQuota::vehicle_id.eq(vehicle_id)
                & VehicleQuota::tahun.eq(tahun)
                & VehicleQuota::kategori.eq(kategori),
        )
        .first()
        .await?;

    if let Some(mut q) = existing {
        if kuota_total < q.kuota_terpakai {
            invalid!(
                kuota_total => format!(
                    "Kuota total tidak boleh kurang dari kuota yang sudah terpakai ({}).",
                    q.kuota_terpakai
                )
            );
        }
        update!(q {
            kuota_total,
            satuan_harga_ref
        })
        .await?;
        Ok(q)
    } else {
        create!(VehicleQuota {
            vehicle_id,
            tahun,
            kategori,
            kuota_total,
            kuota_terpakai: 0,
            satuan_harga_ref,
        })
        .await
    }
}

use laravel::http::{UploadedFile, header};
use laravel::inertia;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions::service_requests::attach_evidence;
use crate::http::handlers::service_requests;
use crate::models::{EvidenceKind, ServiceEvidence, ServiceRequest, ServiceRequestPolicy, User};
use crate::services::storage;

fn sniff_mime(bytes: &[u8]) -> Option<&'static str> {
    if bytes.len() >= 3 && bytes[..3] == [0xFF, 0xD8, 0xFF] {
        Some("image/jpeg")
    } else if bytes.len() >= 8 && &bytes[..8] == b"\x89PNG\r\n\x1a\n" {
        Some("image/png")
    } else if bytes.len() >= 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some("image/webp")
    } else if bytes.len() >= 5 && &bytes[..5] == b"%PDF-" {
        Some("application/pdf")
    } else {
        None
    }
}

fn safe_header_filename(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-' | ' '))
        .take(100)
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() {
        "lampiran".to_owned()
    } else {
        trimmed.to_owned()
    }
}

#[laravel::input]
#[validate(authorize(ServiceRequestPolicy::upload_evidence, route))]
pub struct StoreEvidenceForm {
    tipe: EvidenceKind,
    #[validate(
        required,
        mimes("image/jpeg", "image/png", "image/webp", "application/pdf"),
        max_kilobytes(6144)
    )]
    file: UploadedFile,
    #[validate(max_length(500))]
    keterangan: Option<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    service_request: ServiceRequest,
    Valid(form): Valid<StoreEvidenceForm>,
) -> laravel::Result<Redirect> {
    let is_pdf_archive = matches!(form.tipe, EvidenceKind::PdfPermohonan | EvidenceKind::PdfBukti);
    if matches!(
        service_request.status,
        crate::models::ServiceStatus::Ditolak | crate::models::ServiceStatus::Dibatalkan
    ) {
        invalid!(file => "Tiket yang sudah ditolak atau dibatalkan tidak menerima lampiran baru.");
    }
    if service_request.status == crate::models::ServiceStatus::Selesai && !is_pdf_archive {
        invalid!(file => "Tiket sudah selesai. Hanya arsip PDF yang masih dapat ditambahkan.");
    }

    let bytes = form.file.bytes().await?;
    let Some(mime) = sniff_mime(&bytes) else {
        invalid!(file => "Isi berkas tidak valid. Harus berupa gambar JPEG, PNG, WebP, atau PDF asli.");
    };

    attach_evidence(
        &user,
        &service_request,
        form.tipe,
        form.file.client_name(),
        mime,
        bytes,
        form.keterangan.as_deref(),
    )
    .await?;

    inertia::flash("toast", "Bukti lampiran berhasil diunggah.")?;

    Ok(redirect!(service_requests::show, &service_request))
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    Params((request_id, evidence_id)): Params<(u64, u64)>,
) -> laravel::Result<Response> {
    let service_request = ServiceRequest::find_or_fail(request_id).await?;
    user.authorize(ServiceRequestPolicy::view, &service_request).await?;

    let evidence = ServiceEvidence::query()
        .filter(ServiceEvidence::id.eq(evidence_id) & ServiceEvidence::service_request_id.eq(service_request.id))
        .first_or_fail()
        .await?;

    let bytes = storage::get(&evidence.storage_path).await?;
    let disposition = if evidence.mime_type == "application/pdf" {
        format!("inline; filename=\"{}\"", safe_header_filename(&evidence.original_name))
    } else {
        "inline".to_owned()
    };

    Ok((
        [
            (header::CONTENT_TYPE, evidence.mime_type),
            (header::CONTENT_DISPOSITION, disposition),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff".to_owned()),
            (header::CONTENT_SECURITY_POLICY, "sandbox".to_owned()),
            (header::CACHE_CONTROL, "private, max-age=300".to_owned()),
        ],
        bytes,
    )
        .into_response())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Params((request_id, evidence_id)): Params<(u64, u64)>,
) -> laravel::Result<Redirect> {
    let service_request = ServiceRequest::find_or_fail(request_id).await?;
    user.authorize(ServiceRequestPolicy::update_work, &service_request)
        .await?;

    let evidence = ServiceEvidence::query()
        .filter(ServiceEvidence::id.eq(evidence_id) & ServiceEvidence::service_request_id.eq(service_request.id))
        .first_or_fail()
        .await?;

    if evidence.uploaded_by != user.id {
        laravel::abort!(403, "Anda hanya dapat menghapus bukti yang Anda unggah sendiri.");
    }

    let path = evidence.storage_path.clone();
    evidence.delete().await?;
    let _ = storage::delete(&path).await;

    inertia::flash("toast", "Lampiran berhasil dihapus.")?;

    Ok(redirect!(service_requests::show, &service_request))
}

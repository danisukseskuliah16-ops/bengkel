use laravel::http::header;
use laravel::inertia;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions::service_requests::{decode_png_data_url, record_signature};
use crate::http::handlers::service_requests;
use crate::models::{ServiceRequest, ServiceRequestPolicy, ServiceSignature, SignatureRole, User};
use crate::services::storage;

#[laravel::input]
#[validate(authorize(ServiceRequestPolicy::sign, route))]
pub struct StoreSignatureForm {
    role_ttd: SignatureRole,
    #[validate(required, max_length(255))]
    nama_penandatangan: String,
    #[validate(max_length(255))]
    jabatan: Option<String>,
    #[validate(required)]
    signature_data_url: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    service_request: ServiceRequest,
    Valid(form): Valid<StoreSignatureForm>,
) -> laravel::Result<Redirect> {
    let allowed = form.role_ttd == SignatureRole::BengkelPic
        && user.is_bengkel()
        && user.workshop_id == Some(service_request.workshop_id);

    if !allowed {
        invalid!(role_ttd => "Hanya PIC bengkel pemilik tiket yang dapat menandatangani layanan.");
    }

    let png_bytes = decode_png_data_url(&form.signature_data_url)?;
    record_signature(
        &user,
        &service_request,
        form.role_ttd,
        &form.nama_penandatangan,
        form.jabatan.as_deref(),
        png_bytes,
    )
    .await?;

    inertia::flash("toast", "Tanda tangan digital berhasil disimpan.")?;

    Ok(redirect!(service_requests::show, &service_request))
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    Params((request_id, signature_id)): Params<(u64, u64)>,
) -> laravel::Result<Response> {
    let service_request = ServiceRequest::find_or_fail(request_id).await?;
    user.authorize(ServiceRequestPolicy::view, &service_request).await?;

    let sig = ServiceSignature::query()
        .filter(ServiceSignature::id.eq(signature_id) & ServiceSignature::service_request_id.eq(service_request.id))
        .first_or_fail()
        .await?;

    let bytes = storage::get(&sig.storage_path).await?;

    Ok((
        [
            (header::CONTENT_TYPE, "image/png".to_owned()),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff".to_owned()),
            (header::CONTENT_SECURITY_POLICY, "sandbox".to_owned()),
            (header::CACHE_CONTROL, "private, max-age=300".to_owned()),
        ],
        bytes,
    )
        .into_response())
}

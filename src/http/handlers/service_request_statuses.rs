use laravel::inertia;
use laravel::prelude::*;

use crate::actions::service_requests::{TransitionInput, transition};
use crate::http::handlers::service_requests;
use crate::models::{ServiceRequest, ServiceRequestPolicy, ServiceStatus, User};

#[laravel::input]
#[validate(authorize(ServiceRequestPolicy::update_work, route))]
pub struct TransitionStatusForm {
    next_status: ServiceStatus,
    #[validate(max_length(120))]
    estimasi_waktu: Option<String>,
    #[validate(max_length(1000))]
    catatan: Option<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    service_request: ServiceRequest,
    Valid(form): Valid<TransitionStatusForm>,
) -> laravel::Result<Redirect> {
    let updated = transition(
        &user,
        service_request,
        TransitionInput {
            next_status: form.next_status,
            estimasi_waktu: form.estimasi_waktu,
            catatan: form.catatan,
        },
    )
    .await?;

    let msg = if updated.status.refunds_quota() {
        format!(
            "Status diubah ke {}. Kuota kendaraan otomatis dikembalikan.",
            updated.status.label()
        )
    } else {
        format!("Status tiket diperbarui menjadi {}.", updated.status.label())
    };
    inertia::flash("toast", msg)?;

    Ok(redirect!(service_requests::show, &updated))
}

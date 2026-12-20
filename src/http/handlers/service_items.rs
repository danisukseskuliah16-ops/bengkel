use laravel::inertia;
use laravel::prelude::*;

use crate::actions::service_requests::{add_item, remove_item};
use crate::http::handlers::service_requests;
use crate::models::{ItemKind, ServiceItem, ServiceRequest, ServiceRequestPolicy, User};

#[laravel::input]
#[validate(authorize(ServiceRequestPolicy::update_work, route))]
pub struct StoreItemForm {
    jenis: ItemKind,
    #[validate(required, max_length(255))]
    nama_item: String,
    #[validate(min_value(1), max_value(1000))]
    qty: i32,
    #[validate(min_value(0), max_value(500_000_000))]
    harga_satuan: i64,
}

pub async fn store(service_request: ServiceRequest, Valid(form): Valid<StoreItemForm>) -> laravel::Result<Redirect> {
    add_item(
        &service_request,
        form.jenis,
        &form.nama_item,
        form.qty,
        form.harga_satuan,
    )
    .await?;

    inertia::flash("toast", "Rincian part/jasa berhasil ditambahkan.")?;

    Ok(redirect!(service_requests::show, &service_request))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Params((request_id, item_id)): Params<(u64, u64)>,
) -> laravel::Result<Redirect> {
    let service_request = ServiceRequest::find_or_fail(request_id).await?;
    user.authorize(ServiceRequestPolicy::update_work, &service_request)
        .await?;

    let item = ServiceItem::query()
        .filter(ServiceItem::id.eq(item_id) & ServiceItem::service_request_id.eq(service_request.id))
        .first_or_fail()
        .await?;

    remove_item(service_request.id, item).await?;
    inertia::flash("toast", "Item berhasil dihapus.")?;

    Ok(redirect!(service_requests::show, &service_request))
}

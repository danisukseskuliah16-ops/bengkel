use laravel::inertia;
use laravel::prelude::*;

use crate::actions::service_requests::upsert_quota;
use crate::http::handlers::vehicles;
use crate::models::{ServiceCategory, Vehicle, VehiclePolicy};

#[laravel::input]
#[validate(authorize(VehiclePolicy::manage))]
pub struct UpdateQuotaForm {
    #[validate(min_value(2020), max_value(2100))]
    tahun: i32,
    kategori: ServiceCategory,
    #[validate(min_value(0), max_value(50))]
    kuota_total: i32,
    #[serde(default)]
    #[validate(min_value(0), max_value(1_000_000_000))]
    satuan_harga_ref: i64,
}

pub async fn update(vehicle: Vehicle, Valid(form): Valid<UpdateQuotaForm>) -> laravel::Result<Redirect> {
    upsert_quota(
        vehicle.id,
        form.tahun,
        form.kategori,
        form.kuota_total,
        form.satuan_harga_ref,
    )
    .await?;

    inertia::flash(
        "toast",
        format!(
            "Kuota {} tahun {} berhasil diperbarui.",
            form.kategori.label(),
            form.tahun
        ),
    )?;

    Ok(redirect!(vehicles::show, &vehicle))
}

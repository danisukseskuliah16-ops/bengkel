use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::models::{User, Workshop, WorkshopPolicy};

#[laravel::input(fills = Workshop)]
#[validate(authorize(WorkshopPolicy::manage))]
pub struct WorkshopForm {
    #[validate(required, max_length(255))]
    nama: String,
    #[validate(max_length(500))]
    alamat: Option<String>,
    #[validate(max_length(50))]
    telepon: Option<String>,
    #[validate(max_length(255))]
    nama_pic: Option<String>,
    #[serde(default = "default_active")]
    is_active: bool,
}

fn default_active() -> bool {
    true
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(WorkshopPolicy::view_any, ()).await?;

    let workshops = Workshop::query()
        .with_count(Workshop::service_requests)
        .order_by(Workshop::id)
        .get()
        .await?;

    Ok(inertia::render("Workshops/Index", props! { workshops }))
}

pub async fn store(Valid(form): Valid<WorkshopForm>) -> laravel::Result<Redirect> {
    create!(Workshop { ..form }).await?;
    inertia::flash("toast", "Bengkel rekanan berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn update(mut workshop: Workshop, Valid(form): Valid<WorkshopForm>) -> laravel::Result<Redirect> {
    update!(workshop { ..form }).await?;
    inertia::flash("toast", "Data bengkel rekanan berhasil diperbarui.")?;

    Ok(redirect!(index))
}

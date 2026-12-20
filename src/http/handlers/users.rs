use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{User, UserPolicy, UserRole, Workshop};

#[laravel::input(fills = User)]
#[validate(authorize(UserPolicy::manage))]
pub struct StoreUserForm {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, ascii, alpha_dash, min_length(3), max_length(50), unique(User::username))]
    username: String,
    #[validate(required, password(min = 8))]
    password: Password,
    role: UserRole,
    workshop_id: Option<u64>,
    #[validate(max_length(50))]
    phone: Option<String>,
}

#[laravel::input]
#[validate(authorize(UserPolicy::manage))]
pub struct UpdateUserForm {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(
        required,
        ascii,
        alpha_dash,
        min_length(3),
        max_length(50),
        unique(User::username, ignore = route)
    )]
    username: String,
    role: UserRole,
    workshop_id: Option<u64>,
    #[validate(max_length(50))]
    phone: Option<String>,
    #[serde(default)]
    is_active: bool,
    #[validate(password(min = 8))]
    new_password: Option<Password>,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::manage, ()).await?;

    let users = User::query().with(User::workshop).order_by(User::id).get().await?;
    let workshops = Workshop::query().order_by(Workshop::id).get().await?;

    Ok(inertia::render("Users/Index", props! { users, workshops }))
}

pub async fn store(Valid(form): Valid<StoreUserForm>) -> laravel::Result<Redirect> {
    let workshop_id = if form.role == UserRole::Bengkel {
        let Some(wid) = form.workshop_id else {
            invalid!(workshop_id => "Akun bengkel wajib memilih bengkel rekanan.");
        };
        if Workshop::find(wid).await?.is_none() {
            invalid!(workshop_id => "Bengkel rekanan tidak ditemukan.");
        }
        Some(wid)
    } else {
        None
    };

    create!(User {
        name: &form.name,
        username: &form.username,
        password: &form.password,
        role: form.role,
        workshop_id,
        phone: form.phone.clone(),
        is_active: true,
    })
    .await?;

    inertia::flash("toast", "Akun pengguna berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn update(
    Authenticated(actor): Authenticated<User>,
    mut target: User,
    Valid(form): Valid<UpdateUserForm>,
) -> laravel::Result<Redirect> {
    if target.id == actor.id && !form.is_active {
        invalid!(is_active => "Anda tidak dapat menonaktifkan akun sendiri.");
    }

    let workshop_id = if form.role == UserRole::Bengkel {
        let Some(wid) = form.workshop_id else {
            invalid!(workshop_id => "Akun bengkel wajib memilih bengkel rekanan.");
        };
        if Workshop::find(wid).await?.is_none() {
            invalid!(workshop_id => "Bengkel rekanan tidak ditemukan.");
        }
        Some(wid)
    } else {
        None
    };

    if let Some(ref pw) = form.new_password {
        update!(target {
            name: &form.name,
            username: &form.username,
            role: form.role,
            workshop_id,
            phone: form.phone.clone(),
            is_active: form.is_active,
            password: pw,
        })
        .await?;
    } else {
        update!(target {
            name: &form.name,
            username: &form.username,
            role: form.role,
            workshop_id,
            phone: form.phone.clone(),
            is_active: form.is_active,
        })
        .await?;
    }

    inertia::flash("toast", "Akun pengguna berhasil diperbarui.")?;

    Ok(redirect!(index))
}

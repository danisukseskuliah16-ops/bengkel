use laravel::db::seeder;
use laravel::model::create;

use crate::models::{User, UserRole, Workshop};

#[seeder]
pub async fn users() -> laravel::Result<()> {
    super::workshops().await?;

    let workshops = Workshop::query().order_by(Workshop::id).get().await?;
    let default_password = std::env::var("SEED_DEFAULT_PASSWORD").unwrap_or_else(|_| "GantiPassword2026!".to_owned());

    let dprd_accounts = [("Admin DPRD 1", "admin1"), ("Admin DPRD 2", "admin2")];

    for (name, username) in dprd_accounts {
        User::first_or_create(
            User::username.eq(username),
            create!(User {
                name,
                password: default_password.as_str(),
                role: UserRole::DprdAdmin,
                ..
            }),
        )
        .await?;
    }

    for (idx, workshop) in workshops.iter().take(3).enumerate() {
        let username = format!("bengkel{}", idx + 1);
        let name = format!("PIC {}", workshop.nama);

        User::first_or_create(
            User::username.eq(&username),
            create!(User {
                name: name.as_str(),
                password: default_password.as_str(),
                role: UserRole::Bengkel,
                workshop_id: Some(workshop.id),
                ..
            }),
        )
        .await?;
    }

    Ok(())
}

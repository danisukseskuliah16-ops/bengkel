mod service_requests;
mod users;
mod vehicles;
mod workshops;

use laravel::db::seeder;

pub use service_requests::service_requests;
pub use users::users;
pub use vehicles::vehicles;
pub use workshops::workshops;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    workshops().await?;
    users().await?;
    vehicles().await?;
    service_requests().await?;

    Ok(())
}

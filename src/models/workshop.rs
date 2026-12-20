use laravel::auth::policy;
use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{ServiceRequest, User};

#[model]
pub struct Workshop {
    pub id: u64,
    pub nama: String,
    pub alamat: Option<String>,
    pub telepon: Option<String>,
    pub nama_pic: Option<String>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub users: HasMany<User>,
    #[has_many]
    pub service_requests: HasMany<ServiceRequest>,
}

pub struct WorkshopPolicy;

#[policy]
impl WorkshopPolicy {
    pub fn view_any(user: &User) -> bool {
        user.is_dprd()
    }

    pub fn manage(user: &User) -> bool {
        user.is_dprd()
    }
}

#[factory(Workshop)]
pub struct WorkshopFactory;

impl WorkshopFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Workshop> {
        create!(Workshop {
            nama: fake.company(),
            alamat: Some(fake.street_address()),
            telepon: Some("031-0000000".to_owned()),
            nama_pic: Some(fake.name()),
        })
    }
}

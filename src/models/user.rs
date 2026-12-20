use laravel::auth::{Authenticatable, RememberToken, policy};
use laravel::hash::PasswordHash;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::Workshop;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum UserRole {
    DprdAdmin,
    Bengkel,
}

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub name: String,
    #[auth(username)]
    pub username: String,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    #[default]
    pub role: UserRole,
    pub workshop_id: Option<u64>,
    pub phone: Option<String>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub workshop: BelongsTo<Option<Workshop>>,
}

impl User {
    pub fn is_dprd(&self) -> bool {
        self.role == UserRole::DprdAdmin
    }

    pub fn is_bengkel(&self) -> bool {
        self.role == UserRole::Bengkel
    }
}

pub struct UserPolicy;

#[policy]
impl UserPolicy {
    pub fn manage(user: &User) -> bool {
        user.is_dprd()
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        static SEQ: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(1);
        let n = SEQ.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        create!(User {
            name: fake.name(),
            username: format!("user_{n}"),
            password: "password",
            role: UserRole::DprdAdmin,
        })
    }

    pub fn bengkel(self, workshop_id: u64) -> Self {
        self.state(move |user, _| user.role(UserRole::Bengkel).workshop_id(Some(workshop_id)))
    }
}

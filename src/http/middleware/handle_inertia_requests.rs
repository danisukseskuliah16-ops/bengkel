use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::models::{ServiceRequest, ServiceStatus, User, Workshop};

#[derive(Serialize)]
struct SharedUser {
    id: u64,
    name: String,
    username: String,
    role: String,
    workshop_id: Option<u64>,
    workshop_name: Option<String>,
}

#[derive(Serialize)]
struct SharedCounts {
    action_needed: u64,
}

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let (auth_user, counts) = if let Some(u) = user {
            let workshop_name = if let Some(wid) = u.workshop_id {
                Workshop::find(wid).await?.map(|w| w.nama)
            } else {
                None
            };

            let action_needed = if u.is_dprd() {
                // Admin DPRD monitors active tickets read-only...
                ServiceRequest::query()
                    .filter(ServiceRequest::status.is_in([
                        ServiceStatus::Diajukan,
                        ServiceStatus::DiterimaBengkel,
                        ServiceStatus::Dikerjakan,
                        ServiceStatus::MenungguVerifikasi,
                    ]))
                    .count()
                    .await?
            } else if let Some(wid) = u.workshop_id {
                ServiceRequest::query()
                    .filter(
                        ServiceRequest::workshop_id.eq(wid)
                            & ServiceRequest::status.is_in([
                                ServiceStatus::Diajukan,
                                ServiceStatus::DiterimaBengkel,
                                ServiceStatus::Dikerjakan,
                                ServiceStatus::MenungguVerifikasi,
                            ]),
                    )
                    .count()
                    .await?
            } else {
                0
            };

            let is_dprd = u.is_dprd();
            (
                Some(SharedUser {
                    id: u.id,
                    name: u.name,
                    username: u.username,
                    role: if is_dprd {
                        "dprd_admin".to_owned()
                    } else {
                        "bengkel".to_owned()
                    },
                    workshop_id: u.workshop_id,
                    workshop_name,
                }),
                Some(SharedCounts { action_needed }),
            )
        } else {
            (None, None)
        };

        Ok(props! {
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            authUser => auth_user,
            navCounts => counts,
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }

    fn configure(&self, config: inertia::Config) -> inertia::Config {
        config.encrypt_history(true)
    }
}

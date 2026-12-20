mod handle_inertia_requests;

use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::User;

pub use handle_inertia_requests::HandleInertiaRequests;

/// Invalidates live sessions immediately once an admin deactivates an account...
#[middleware]
pub async fn ensure_active_user(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    if let Some(user) = auth.user().await?
        && !user.is_active
    {
        auth.logout().await?;
        if request.expects_json() {
            laravel::abort!(403, "Akun Anda sedang dinonaktifkan.");
        }
        return Ok(Redirect::to("/login").into_response());
    }

    Ok(next.run(request).await)
}

#[middleware]
pub async fn security_headers(request: Request, next: Next) -> Response {
    let response = next.run(request).await;
    response
        .with_header("x-content-type-options", "nosniff")
        .with_header("x-frame-options", "DENY")
        .with_header("referrer-policy", "strict-origin-when-cross-origin")
        .with_header(
            "permissions-policy",
            "camera=(self), microphone=(), geolocation=(), payment=()",
        )
}

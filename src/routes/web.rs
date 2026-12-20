use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    dashboard, service_evidences, service_items, service_request_statuses, service_requests, service_signatures,
    sessions, users, vehicle_quotas, vehicles, workshops,
};

pub fn routes(route: &mut Router) {
    route.redirect("/", "/dashboard");

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", sessions::destroy);
        route.get("/dashboard", dashboard::show);

        route.get("/vehicles", vehicles::index);
        route.post("/vehicles", vehicles::store);
        route.get("/vehicles/{vehicle}", vehicles::show);
        route.patch("/vehicles/{vehicle}", vehicles::update);
        route.put("/vehicles/{vehicle}/quotas", vehicle_quotas::update);

        route.get("/workshops", workshops::index);
        route.post("/workshops", workshops::store);
        route.patch("/workshops/{workshop}", workshops::update);

        route.get("/users", users::index);
        route.post("/users", users::store);
        route.patch("/users/{user}", users::update);

        route.get("/service-requests", service_requests::index);
        route.get("/service-requests/create", service_requests::create);
        route.post("/service-requests", service_requests::store);
        route.get("/service-requests/{service_request}", service_requests::show);

        route.post(
            "/service-requests/{service_request}/statuses",
            service_request_statuses::store,
        );

        route.post("/service-requests/{service_request}/items", service_items::store);
        route.delete(
            "/service-requests/{service_request}/items/{item}",
            service_items::destroy,
        );

        route.post(
            "/service-requests/{service_request}/evidences",
            service_evidences::store,
        );
        route.get(
            "/service-requests/{service_request}/evidences/{evidence}",
            service_evidences::show,
        );
        route.delete(
            "/service-requests/{service_request}/evidences/{evidence}",
            service_evidences::destroy,
        );

        route.post(
            "/service-requests/{service_request}/signatures",
            service_signatures::store,
        );
        route.get(
            "/service-requests/{service_request}/signatures/{signature}",
            service_signatures::show,
        );
    });

    route.fallback(async || laravel::abort(404));
}

use app::models::{ServiceCategory, ServiceEvidence, ServiceRequest, User, Vehicle, VehicleQuota, Workshop};
use laravel::http::client::Attachment;
use laravel::model::{create, update};
use laravel::testing::prelude::*;

#[laravel::test]
async fn security_headers_are_set_on_web_responses(app: Application) -> laravel::Result<()> {
    let response = app.get("/login").await;
    response.assert_ok();
    response.assert_header("x-content-type-options", "nosniff");
    response.assert_header("x-frame-options", "DENY");
    response.assert_header("referrer-policy", "strict-origin-when-cross-origin");
    response.assert_header(
        "permissions-policy",
        "camera=(self), microphone=(), geolocation=(), payment=()",
    );
    Ok(())
}

#[laravel::test]
async fn deactivated_user_cannot_keep_using_session(app: Application) -> laravel::Result<()> {
    let mut user = User::factory().create().await?;
    update!(user { is_active: false }).await?;

    app.get("/dashboard")
        .acting_as(&user)
        .await
        .assert_redirect_to("/login");

    Ok(())
}

#[laravel::test]
async fn spoofed_upload_content_type_is_rejected(app: Application) -> laravel::Result<()> {
    let workshop = Workshop::factory().create().await?;
    let bengkel = User::factory().bengkel(workshop.id).create().await?;
    let vehicle = Vehicle::factory().create().await?;

    create!(VehicleQuota {
        vehicle_id: vehicle.id,
        tahun: 2026,
        kategori: ServiceCategory::Ringan,
        kuota_total: 2,
        kuota_terpakai: 0,
        satuan_harga_ref: 3_931_318,
    })
    .await?;

    app.post("/service-requests")
        .acting_as(&bengkel)
        .form([
            ("vehicle_id", vehicle.id.to_string().as_str()),
            ("tahun_anggaran", "2026"),
            ("nama_driver", "Supir"),
            ("km_servis", "1000"),
            ("keluhan", "Cek rutin"),
            ("kategori", "ringan"),
        ])
        .await
        .assert_redirect();

    let ticket = ServiceRequest::query().first_or_fail().await?;

    app.post(format!("/service-requests/{}/evidences", ticket.id))
        .acting_as(&bengkel)
        .form([("tipe", "nota")])
        .attach(
            "file",
            Attachment::from_data(b"<script>alert(1)</script>".to_vec(), "fake.png"),
        )
        .await
        .assert_redirect();

    assert_eq!(ServiceEvidence::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn creating_bengkel_user_with_missing_workshop_returns_validation_error(app: Application) -> laravel::Result<()> {
    let admin = User::factory().create().await?;

    app.post("/users")
        .acting_as(&admin)
        .form([
            ("name", "PIC Palsu"),
            ("username", "pic_palsu"),
            ("password", "Password123!"),
            ("role", "bengkel"),
            ("workshop_id", "999999"),
        ])
        .await
        .assert_redirect();

    assert_eq!(User::query().filter(User::username.eq("pic_palsu")).count().await?, 0);

    Ok(())
}

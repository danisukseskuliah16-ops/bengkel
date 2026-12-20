use app::models::{ServiceCategory, ServiceRequest, ServiceStatus, User, Vehicle, VehicleQuota, Workshop};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_redirected_to_login(app: Application) -> laravel::Result<()> {
    app.get("/dashboard").await.assert_redirect_to("/login");
    Ok(())
}

#[laravel::test]
async fn users_can_log_in_with_username(app: Application) -> laravel::Result<()> {
    let workshop = Workshop::factory().create().await?;
    let user = User::factory().bengkel(workshop.id).create().await?;

    let ok = app
        .post("/login")
        .form([("username", user.username.as_str()), ("password", "password")])
        .await;
    ok.assert_redirect_to("/dashboard");

    Ok(())
}

#[laravel::test]
async fn admin_dprd_is_read_only_on_service_requests(app: Application) -> laravel::Result<()> {
    let admin = User::factory().create().await?;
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

    app.get("/service-requests/create")
        .acting_as(&admin)
        .await
        .assert_forbidden();

    app.post("/service-requests")
        .acting_as(&admin)
        .form([
            ("vehicle_id", vehicle.id.to_string().as_str()),
            ("tahun_anggaran", "2026"),
            ("nama_driver", "Supir Dinas"),
            ("km_servis", "50000"),
            ("keluhan", "Ganti oli"),
            ("kategori", "ringan"),
        ])
        .await
        .assert_forbidden();

    app.post("/service-requests")
        .acting_as(&bengkel)
        .form([
            ("vehicle_id", vehicle.id.to_string().as_str()),
            ("tahun_anggaran", "2026"),
            ("nama_driver", "Supir Dinas"),
            ("km_servis", "50000"),
            ("keluhan", "Ganti oli"),
            ("kategori", "ringan"),
        ])
        .await
        .assert_redirect();

    let ticket = ServiceRequest::query().first_or_fail().await?;

    app.get(format!("/service-requests/{}", ticket.id))
        .acting_as(&admin)
        .await
        .assert_ok();

    app.post(format!("/service-requests/{}/statuses", ticket.id))
        .acting_as(&admin)
        .form([("next_status", "diterima_bengkel")])
        .await
        .assert_forbidden();

    app.post(format!("/service-requests/{}/items", ticket.id))
        .acting_as(&admin)
        .form([
            ("jenis", "part"),
            ("nama_item", "Filter Oli"),
            ("qty", "1"),
            ("harga_satuan", "100000"),
        ])
        .await
        .assert_forbidden();

    app.post(format!("/service-requests/{}/signatures", ticket.id))
        .acting_as(&admin)
        .form([
            ("role_ttd", "bengkel_pic"),
            ("nama_penandatangan", "Admin"),
            ("signature_data_url", "data:image/png;base64,iVBORw0KGgo="),
        ])
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn quota_is_reserved_and_blocks_when_exhausted(app: Application) -> laravel::Result<()> {
    let workshop = Workshop::factory().create().await?;
    let bengkel = User::factory().bengkel(workshop.id).create().await?;
    let vehicle = Vehicle::factory().create().await?;

    create!(VehicleQuota {
        vehicle_id: vehicle.id,
        tahun: 2026,
        kategori: ServiceCategory::Berat,
        kuota_total: 1,
        kuota_terpakai: 0,
        satuan_harga_ref: 16_498_070,
    })
    .await?;

    let first = app
        .post("/service-requests")
        .acting_as(&bengkel)
        .form([
            ("vehicle_id", vehicle.id.to_string().as_str()),
            ("tahun_anggaran", "2026"),
            ("nama_driver", "Supir Dinas"),
            ("km_servis", "120000"),
            ("keluhan", "Transmisi bermasalah"),
            ("is_darurat", "true"),
            ("kategori", "ringan"),
        ])
        .await;
    first.assert_redirect();

    let created = ServiceRequest::query().first_or_fail().await?;
    assert_eq!(created.workshop_id, workshop.id);
    assert_eq!(created.kategori, ServiceCategory::Berat);
    assert_eq!(created.status, ServiceStatus::Diajukan);

    let quota = VehicleQuota::query()
        .filter(VehicleQuota::vehicle_id.eq(vehicle.id) & VehicleQuota::kategori.eq(ServiceCategory::Berat))
        .first_or_fail()
        .await?;
    assert_eq!(quota.kuota_terpakai, 1);

    let second = app
        .post("/service-requests")
        .acting_as(&bengkel)
        .form([
            ("vehicle_id", vehicle.id.to_string().as_str()),
            ("tahun_anggaran", "2026"),
            ("nama_driver", "Supir Dinas"),
            ("km_servis", "120500"),
            ("keluhan", "Perbaikan ulang"),
            ("is_darurat", "true"),
            ("kategori", "berat"),
            ("override_duplikat", "true"),
        ])
        .await;
    second.assert_redirect();
    assert_eq!(ServiceRequest::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn workshop_cannot_view_another_workshops_ticket(app: Application) -> laravel::Result<()> {
    let workshop_a = Workshop::factory().create().await?;
    let user_a = User::factory().bengkel(workshop_a.id).create().await?;
    let workshop_b = Workshop::factory().create().await?;
    let user_b = User::factory().bengkel(workshop_b.id).create().await?;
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
        .acting_as(&user_a)
        .form([
            ("vehicle_id", vehicle.id.to_string().as_str()),
            ("tahun_anggaran", "2026"),
            ("nama_driver", "Supir A"),
            ("km_servis", "50000"),
            ("keluhan", "Ganti oli rutin"),
            ("kategori", "ringan"),
        ])
        .await
        .assert_redirect();

    let ticket = ServiceRequest::query().first_or_fail().await?;

    app.get(format!("/service-requests/{}", ticket.id))
        .acting_as(&user_b)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn bengkel_can_complete_own_ticket_and_update_vehicle_km(app: Application) -> laravel::Result<()> {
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
            ("nama_driver", "Supir R"),
            ("km_servis", "65000"),
            ("keluhan", "Servis berkala"),
            ("kategori", "ringan"),
        ])
        .await
        .assert_redirect();

    let ticket = ServiceRequest::query().first_or_fail().await?;

    for next in ["diterima_bengkel", "dikerjakan", "selesai"] {
        app.post(format!("/service-requests/{}/statuses", ticket.id))
            .acting_as(&bengkel)
            .form([("next_status", next)])
            .await
            .assert_redirect();
    }

    let finished = ServiceRequest::find_or_fail(ticket.id).await?;
    assert_eq!(finished.status, ServiceStatus::Selesai);
    assert!(finished.tanggal_selesai.is_some());
    assert!(finished.verified_by.is_none());

    let updated_vehicle = Vehicle::find_or_fail(vehicle.id).await?;
    assert_eq!(updated_vehicle.last_km, 65000);

    Ok(())
}

#[laravel::test]
async fn cancelling_ticket_refunds_quota(app: Application) -> laravel::Result<()> {
    let workshop = Workshop::factory().create().await?;
    let bengkel = User::factory().bengkel(workshop.id).create().await?;
    let vehicle = Vehicle::factory().create().await?;

    create!(VehicleQuota {
        vehicle_id: vehicle.id,
        tahun: 2026,
        kategori: ServiceCategory::Sedang,
        kuota_total: 1,
        kuota_terpakai: 0,
        satuan_harga_ref: 8_540_000,
    })
    .await?;

    app.post("/service-requests")
        .acting_as(&bengkel)
        .form([
            ("vehicle_id", vehicle.id.to_string().as_str()),
            ("tahun_anggaran", "2026"),
            ("nama_driver", "Supir S"),
            ("km_servis", "80000"),
            ("keluhan", "AC tidak dingin"),
            ("kategori", "sedang"),
        ])
        .await
        .assert_redirect();

    let ticket = ServiceRequest::query().first_or_fail().await?;

    app.post(format!("/service-requests/{}/statuses", ticket.id))
        .acting_as(&bengkel)
        .form([("next_status", "dibatalkan"), ("catatan", "Salah pilih unit")])
        .await
        .assert_redirect();

    let quota = VehicleQuota::query()
        .filter(VehicleQuota::vehicle_id.eq(vehicle.id) & VehicleQuota::kategori.eq(ServiceCategory::Sedang))
        .first_or_fail()
        .await?;
    assert_eq!(quota.kuota_terpakai, 0);

    Ok(())
}

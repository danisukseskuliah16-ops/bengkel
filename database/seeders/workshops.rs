use laravel::db::seeder;
use laravel::model::create;

use crate::models::Workshop;

#[seeder]
pub async fn workshops() -> laravel::Result<()> {
    // Replace placeholder names via the Admin DPRD > Bengkel Rekanan page once official names arrive...
    let defaults = [
        (
            "[REAL DATA] Bengkel Rekanan 1",
            "Alamat bengkel rekanan 1",
            "031-0000001",
            "PIC Bengkel 1",
        ),
        (
            "[REAL DATA] Bengkel Rekanan 2",
            "Alamat bengkel rekanan 2",
            "031-0000002",
            "PIC Bengkel 2",
        ),
        (
            "[REAL DATA] Bengkel Rekanan 3",
            "Alamat bengkel rekanan 3",
            "031-0000003",
            "PIC Bengkel 3",
        ),
    ];

    for (nama, alamat, telepon, nama_pic) in defaults {
        Workshop::first_or_create(
            Workshop::nama.eq(nama),
            create!(Workshop {
                alamat: Some(alamat.to_owned()),
                telepon: Some(telepon.to_owned()),
                nama_pic: Some(nama_pic.to_owned()),
                ..
            }),
        )
        .await?;
    }

    Ok(())
}

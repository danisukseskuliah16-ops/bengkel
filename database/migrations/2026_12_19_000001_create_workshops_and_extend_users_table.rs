use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("workshops", |table| {
            table.id();
            table.string("nama");
            table.text("alamat").nullable();
            table.string("telepon").nullable();
            table.string("nama_pic").nullable();
            table.boolean("is_active").default(true);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .alter("users", |table| {
            table.string("role").default("dprd_admin");
            table
                .foreign_id("workshop_id")
                .nullable()
                .references("workshops")
                .null_on_delete();
            table.string("phone").nullable();
            table.boolean("is_active").default(true);

            table.index(["role", "workshop_id"]);
        })
        .await?;

    tx.query(
        "ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('dprd_admin', 'bengkel'))",
    )
    .statement()
    .await?;

    Ok(())
}

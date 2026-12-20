use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("vehicles", |table| {
            table.id();
            table.integer("no_urut").unique();
            table.string("jenis_kendaraan");
            table.string("merk_tipe");
            table.string("nopol_utama").unique();
            table.string("nopol_alternatif").nullable();
            table.string("no_register").unique();
            table.big_integer("limit_ref_rp").default(0);
            table.integer("last_km").default(0);
            table.boolean("is_active").default(true);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("vehicle_quotas", |table| {
            table.id();
            table
                .foreign_id("vehicle_id")
                .constrained()
                .cascade_on_delete();
            table.integer("tahun");
            table.string("kategori");
            table.integer("kuota_total").default(0);
            table.integer("kuota_terpakai").default(0);
            table.big_integer("satuan_harga_ref").default(0);
            table.timestamps();

            table.unique(["vehicle_id", "tahun", "kategori"]);
            table.index(["tahun", "kategori"]);
        })
        .await?;

    tx.query(
        "ALTER TABLE vehicle_quotas ADD CONSTRAINT vehicle_quotas_kategori_check \
         CHECK (kategori IN ('ringan', 'sedang', 'berat'))",
    )
    .statement()
    .await?;

    tx.query(
        "ALTER TABLE vehicle_quotas ADD CONSTRAINT vehicle_quotas_bounds_check \
         CHECK (kuota_total >= 0 AND kuota_terpakai >= 0 AND kuota_terpakai <= kuota_total)",
    )
    .statement()
    .await?;

    Ok(())
}

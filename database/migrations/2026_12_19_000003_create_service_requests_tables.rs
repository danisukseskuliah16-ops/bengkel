use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("service_requests", |table| {
            table.id();
            table.string("kode_tiket").unique();
            table
                .foreign_id("vehicle_id")
                .constrained()
                .restrict_on_delete();
            table
                .foreign_id("workshop_id")
                .constrained()
                .restrict_on_delete();
            table.integer("tahun_anggaran");
            table.string("nama_driver");
            table.integer("km_servis");
            table.text("alasan_km_turun").nullable();
            table.text("keluhan");
            table.boolean("is_darurat").default(false);
            table.string("kategori");
            table.string("status").default("diajukan");
            table.string("estimasi_waktu").nullable();
            table.timestamp("tanggal_masuk");
            table.timestamp("tanggal_selesai").nullable();
            table.big_integer("total_biaya").default(0);
            table
                .foreign_id("created_by")
                .references("users")
                .restrict_on_delete();
            table
                .foreign_id("verified_by")
                .nullable()
                .references("users")
                .null_on_delete();
            table.timestamp("verified_at").nullable();
            table.text("catatan_admin").nullable();
            table.text("catatan_bengkel").nullable();
            table.timestamps();

            table.index(["vehicle_id", "tahun_anggaran", "kategori"]);
            table.index(["workshop_id", "status"]);
            table.index(["status", "created_at"]);
        })
        .await?;

    tx.query(
        "ALTER TABLE service_requests ADD CONSTRAINT sr_kategori_check \
         CHECK (kategori IN ('ringan', 'sedang', 'berat'))",
    )
    .statement()
    .await?;

    tx.query(
        "ALTER TABLE service_requests ADD CONSTRAINT sr_status_check \
         CHECK (status IN ('diajukan', 'diterima_bengkel', 'dikerjakan', 'menunggu_verifikasi', 'selesai', 'ditolak', 'dibatalkan'))",
    )
    .statement()
    .await?;

    tx.query(
        "ALTER TABLE service_requests ADD CONSTRAINT sr_darurat_berat_check \
         CHECK (NOT is_darurat OR kategori = 'berat')",
    )
    .statement()
    .await?;

    tx.schema()
        .create("service_items", |table| {
            table.id();
            table
                .foreign_id("service_request_id")
                .constrained()
                .cascade_on_delete();
            table.string("jenis").default("part");
            table.string("nama_item");
            table.integer("qty").default(1);
            table.big_integer("harga_satuan").default(0);
            table.big_integer("subtotal").default(0);
            table.timestamps();

            table.index(["service_request_id"]);
        })
        .await?;

    tx.query(
        "ALTER TABLE service_items ADD CONSTRAINT service_items_jenis_check \
         CHECK (jenis IN ('part', 'jasa'))",
    )
    .statement()
    .await?;

    tx.query(
        "ALTER TABLE service_items ADD CONSTRAINT service_items_qty_price_check \
         CHECK (qty > 0 AND harga_satuan >= 0 AND subtotal >= 0)",
    )
    .statement()
    .await?;

    tx.schema()
        .create("service_evidences", |table| {
            table.id();
            table
                .foreign_id("service_request_id")
                .constrained()
                .cascade_on_delete();
            table.string("tipe");
            table.string("original_name");
            table.string("storage_path");
            table.string("mime_type");
            table.big_integer("size_bytes");
            table.text("keterangan").nullable();
            table
                .foreign_id("uploaded_by")
                .references("users")
                .restrict_on_delete();
            table.timestamps();

            table.index(["service_request_id", "tipe"]);
        })
        .await?;

    tx.query(
        "ALTER TABLE service_evidences ADD CONSTRAINT service_evidences_tipe_check \
         CHECK (tipe IN ('odometer', 'sebelum', 'sesudah', 'nota', 'pdf_permohonan', 'pdf_bukti'))",
    )
    .statement()
    .await?;

    tx.schema()
        .create("service_signatures", |table| {
            table.id();
            table
                .foreign_id("service_request_id")
                .constrained()
                .cascade_on_delete();
            table.string("role_ttd");
            table.string("nama_penandatangan");
            table.string("jabatan").nullable();
            table.string("storage_path");
            table
                .foreign_id("signed_by")
                .references("users")
                .restrict_on_delete();
            table.timestamp("signed_at");
            table.timestamps();

            table.unique(["service_request_id", "role_ttd"]);
        })
        .await?;

    tx.query(
        "ALTER TABLE service_signatures ADD CONSTRAINT service_signatures_role_check \
         CHECK (role_ttd IN ('dprd_pengaju', 'bengkel_pic', 'dprd_verifikator'))",
    )
    .statement()
    .await?;

    tx.schema()
        .create("service_status_logs", |table| {
            table.id();
            table
                .foreign_id("service_request_id")
                .constrained()
                .cascade_on_delete();
            table.string("from_status").nullable();
            table.string("to_status");
            table
                .foreign_id("actor_id")
                .references("users")
                .restrict_on_delete();
            table.text("catatan").nullable();
            table.timestamp("created_at");

            table.index(["service_request_id", "created_at"]);
        })
        .await?;

    Ok(())
}

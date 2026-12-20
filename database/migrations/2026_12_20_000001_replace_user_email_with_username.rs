use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("username").nullable();
        })
        .await?;

    tx.query(
        "UPDATE users \
         SET username = lower(regexp_replace(split_part(email, '@', 1), '[^a-zA-Z0-9_-]', '_', 'g')) \
         WHERE username IS NULL",
    )
    .statement()
    .await?;

    tx.query("ALTER TABLE users ALTER COLUMN username SET NOT NULL")
        .statement()
        .await?;

    tx.query("ALTER TABLE users ADD CONSTRAINT users_username_unique UNIQUE (username)")
        .statement()
        .await?;

    tx.schema()
        .alter("users", |table| {
            table.drop_column("email");
            table.drop_column("email_verified_at");
        })
        .await?;

    Ok(())
}

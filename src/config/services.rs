use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct SupabaseStorage {
    #[env("SUPABASE_URL")]
    pub url: Option<String>,

    #[env("SUPABASE_SERVICE_ROLE_KEY")]
    pub service_role_key: Option<String>,

    #[env("SUPABASE_BUCKET", default = "evidences")]
    pub bucket: String,
}

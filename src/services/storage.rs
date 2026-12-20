use std::path::PathBuf;

use laravel::http::client;
use tokio::fs;

use crate::config::services::SupabaseStorage;

#[derive(Debug, thiserror::Error)]
#[error("{0}")]
struct StorageHttpError(&'static str);

fn storage_error(status: u16, msg: &'static str) -> laravel::Error {
    laravel::Error::new(status, StorageHttpError(msg))
}

fn remote_config() -> Option<(String, String, String)> {
    let config = laravel::config();
    let cfg = config.section::<SupabaseStorage>();
    let url = cfg.url.as_deref()?.trim().trim_end_matches('/').to_owned();
    let key = cfg.service_role_key.as_deref()?.trim().to_owned();

    if url.is_empty() || key.is_empty() {
        return None;
    }

    Some((url, key, cfg.bucket.clone()))
}

fn validate_key(path: &str) -> laravel::Result<&str> {
    if path.is_empty()
        || path.starts_with('/')
        || path.contains("..")
        || path.contains('\\')
        || path.contains('\0')
        || path.contains('%')
        || path.contains('?')
        || path.contains('#')
        || path.chars().any(char::is_whitespace)
    {
        return Err(storage_error(400, "Path file tidak valid."));
    }

    Ok(path)
}

fn local_full_path(key: &str) -> PathBuf {
    laravel::config()
        .app
        .storage_path(format!("app/private/evidences/{key}"))
}

/// Stores bytes in Supabase Storage when configured, or local private disk in dev...
pub async fn put(key: &str, bytes: Vec<u8>, content_type: &str) -> laravel::Result<()> {
    let key = validate_key(key)?;

    if let Some((url, service_key, bucket)) = remote_config() {
        let endpoint = format!("{url}/storage/v1/object/{bucket}/{key}");
        let response = client::post(&endpoint)
            .token(&service_key)
            .header("apikey", &service_key)
            .header("x-upsert", "true")
            .body(bytes, content_type)
            .await?;

        if !response.successful() {
            tracing::error!(status = %response.status(), path = key, "Supabase upload failed");
            return Err(storage_error(502, "Gagal mengunggah berkas ke penyimpanan."));
        }

        return Ok(());
    }

    let full = local_full_path(key);
    if let Some(parent) = full.parent() {
        fs::create_dir_all(parent).await?;
    }
    fs::write(full, bytes).await?;

    Ok(())
}

pub async fn get(key: &str) -> laravel::Result<Vec<u8>> {
    let key = validate_key(key)?;

    if let Some((url, service_key, bucket)) = remote_config() {
        let endpoint = format!("{url}/storage/v1/object/authenticated/{bucket}/{key}");
        let response = client::get(&endpoint)
            .token(&service_key)
            .header("apikey", &service_key)
            .await?;

        if response.status() == 404 {
            return Err(storage_error(404, "Berkas tidak ditemukan."));
        }

        if !response.successful() {
            tracing::error!(status = %response.status(), path = key, "Supabase download failed");
            return Err(storage_error(502, "Gagal mengambil berkas dari penyimpanan."));
        }

        return Ok(response.bytes().to_vec());
    }

    let full = local_full_path(key);
    if !full.exists() {
        return Err(storage_error(404, "Berkas tidak ditemukan."));
    }

    Ok(fs::read(full).await?)
}

pub async fn delete(key: &str) -> laravel::Result<()> {
    let key = validate_key(key)?;

    if let Some((url, service_key, bucket)) = remote_config() {
        let endpoint = format!("{url}/storage/v1/object/{bucket}/{key}");
        let response = client::delete(&endpoint)
            .token(&service_key)
            .header("apikey", &service_key)
            .await?;

        if !response.successful() && response.status() != 404 {
            tracing::warn!(status = %response.status(), path = key, "Supabase delete failed");
        }

        return Ok(());
    }

    let full = local_full_path(key);
    if full.exists() {
        fs::remove_file(full).await?;
    }

    Ok(())
}

output "service_url" {
  description = "URL pública del servicio Cloud Run."
  value       = google_cloud_run_v2_service.service.uri
}

output "runtime_service_account" {
  description = "Email de la SA con la que corre el servicio."
  value       = google_service_account.runtime.email
}

output "image_repository" {
  description = "Ruta base del repo de Artifact Registry para las imágenes."
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.images.repository_id}"
}

output "api_keys_secret_id" {
  description = "Secret ID en Secret Manager con las API keys (keyId:sha256hex)."
  value       = google_secret_manager_secret.api_keys.secret_id
}

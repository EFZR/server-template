# APIs necesarias. Firestore ya está habilitado en los proyectos wink (lo usa el
# monolito), pero lo declaramos por idempotencia; no se destruyen al hacer destroy.
resource "google_project_service" "required" {
  for_each = toset([
    "run.googleapis.com",
    "artifactregistry.googleapis.com",
    "secretmanager.googleapis.com",
    "firestore.googleapis.com",
  ])

  project            = var.project_id
  service            = each.value
  disable_on_destroy = false
}

# -------- Artifact Registry (imágenes del servicio) --------
resource "google_artifact_registry_repository" "images" {
  project       = var.project_id
  location      = var.region
  repository_id = var.artifact_registry_repo
  description   = "Imágenes del servicio ${var.service_name}"
  format        = "DOCKER"

  depends_on = [google_project_service.required]
}

# -------- Service Account de runtime (con la que corre Cloud Run) --------
# Privilegio mínimo: solo acceso a Firestore (datastore.user) y a leer el secreto
# de API keys.
resource "google_service_account" "runtime" {
  project      = var.project_id
  account_id   = "${var.service_name}-run"
  display_name = "Runtime SA para ${var.service_name}"
}

resource "google_project_iam_member" "runtime_firestore" {
  project = var.project_id
  role    = "roles/datastore.user"
  member  = "serviceAccount:${google_service_account.runtime.email}"
}

# -------- Secreto con las API keys (formato keyId:sha256hex,...) --------
resource "google_secret_manager_secret" "api_keys" {
  project   = var.project_id
  secret_id = "${var.service_name}-api-keys"

  replication {
    auto {}
  }

  depends_on = [google_project_service.required]
}

# Versión inicial placeholder: se reemplaza subiendo una versión nueva con las
# claves reales (`gcloud secrets versions add`). Terraform ignora cambios en el
# contenido para no pisar las versiones administradas fuera de IaC.
resource "google_secret_manager_secret_version" "api_keys_initial" {
  secret      = google_secret_manager_secret.api_keys.id
  secret_data = "changeme:0000000000000000000000000000000000000000000000000000000000000000"

  lifecycle {
    ignore_changes = [secret_data]
  }
}

resource "google_secret_manager_secret_iam_member" "runtime_access" {
  project   = var.project_id
  secret_id = google_secret_manager_secret.api_keys.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime.email}"
}

# -------- Cloud Run service --------
resource "google_cloud_run_v2_service" "service" {
  project             = var.project_id
  name                = var.service_name
  location            = var.region
  deletion_protection = false
  ingress             = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.runtime.email

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    containers {
      image = var.image

      ports {
        container_port = 3000
      }

      env {
        name  = "ENVIRONMENT"
        value = var.environment
      }
      env {
        name  = "GOOGLE_PROJECT"
        value = var.project_id
      }
      env {
        name  = "GOOGLE_LOCATION"
        value = var.region
      }
      env {
        name  = "CORS_ORIGINS"
        value = var.cors_origins
      }

      # API_KEYS se inyecta desde Secret Manager (última versión).
      env {
        name = "API_KEYS"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.api_keys.secret_id
            version = "latest"
          }
        }
      }
    }
  }

  # La imagen la administra el pipeline de CI (gcloud run deploy). Terraform la
  # setea solo en el primer apply y luego ignora cambios para no revertir deploys.
  lifecycle {
    ignore_changes = [template[0].containers[0].image, client, client_version]
  }

  depends_on = [
    google_secret_manager_secret_iam_member.runtime_access,
    google_project_iam_member.runtime_firestore,
  ]
}

# -------- Permisos del deployer de CI (GitHub Actions vía WIF) --------
# Reutilizamos la SA existente del monolito; aquí solo le damos lo justo para
# publicar imágenes y desplegar ESTE servicio, y para actuar como la SA de runtime.
resource "google_artifact_registry_repository_iam_member" "deployer_push" {
  project    = var.project_id
  location   = var.region
  repository = google_artifact_registry_repository.images.repository_id
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${var.deployer_sa_email}"
}

resource "google_cloud_run_v2_service_iam_member" "deployer_admin" {
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.service.name
  role     = "roles/run.developer"
  member   = "serviceAccount:${var.deployer_sa_email}"
}

# Necesario para que el deployer pueda desplegar revisiones que corren como la
# SA de runtime.
resource "google_service_account_iam_member" "deployer_actas_runtime" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${var.deployer_sa_email}"
}

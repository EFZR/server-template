variable "project_id" {
  description = "Proyecto GCP donde vive Firestore y se despliega el servicio."
  type        = string
}

variable "region" {
  description = "Región de Cloud Run y Artifact Registry."
  type        = string
  default     = "us-central1"
}

variable "environment" {
  description = "Valor de ENV_VARS.ENVIRONMENT que corre el servicio."
  type        = string
}

variable "service_name" {
  description = "Nombre del servicio Cloud Run (y prefijo de SA/secreto/repo)."
  type        = string
  default     = "server-template"
}

variable "artifact_registry_repo" {
  description = "Nombre del repo de Artifact Registry (docker) donde vive la imagen."
  type        = string
  default     = "server-template"
}

variable "image" {
  description = <<-EOT
    Imagen inicial del contenedor. En el primer apply se usa una imagen
    placeholder pública; después el pipeline de CI actualiza la imagen real (el
    recurso ignora cambios en la imagen, ver lifecycle en main.tf).
  EOT
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}

variable "deployer_sa_email" {
  description = <<-EOT
    Service account existente que GitHub Actions usa vía Workload Identity
    Federation. Se le otorgan permisos de deploy sobre este servicio y actAs
    sobre la SA de runtime.
  EOT
  type        = string
}

variable "cors_origins" {
  description = "Orígenes permitidos por CORS (coma-separados). Vacío en dev."
  type        = string
  default     = ""
}

variable "min_instances" {
  description = "Instancias mínimas de Cloud Run (0 = escala a cero)."
  type        = number
  default     = 0
}

variable "max_instances" {
  description = "Instancias máximas de Cloud Run."
  type        = number
  default     = 4
}

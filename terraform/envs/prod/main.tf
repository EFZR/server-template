terraform {
  required_version = ">= 1.5.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 5.0.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# TODO: ajusta estos valores a tu proyecto de producción.
variable "project_id" {
  type    = string
  default = "YOUR_PROD_PROJECT_ID"
}

variable "region" {
  type    = string
  default = "us-central1"
}

# TODO: SA existente que GitHub Actions usa vía WIF en tu proyecto de prod.
variable "deployer_sa_email" {
  type    = string
  default = "github-deployer@YOUR_PROD_PROJECT_ID.iam.gserviceaccount.com"
}

variable "cors_origins" {
  description = "Orígenes permitidos por CORS en producción (coma-separados)."
  type        = string
  default     = ""
}

module "service" {
  source = "../../modules/service"

  project_id        = var.project_id
  region            = var.region
  environment       = "production"
  deployer_sa_email = var.deployer_sa_email
  cors_origins      = var.cors_origins
  min_instances     = 0
  max_instances     = 4
}

output "service_url" {
  value = module.service.service_url
}

output "image_repository" {
  value = module.service.image_repository
}

output "api_keys_secret_id" {
  value = module.service.api_keys_secret_id
}

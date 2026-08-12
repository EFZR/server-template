# Terraform — Server Template

Provisiona la infraestructura del servicio en GCP. Reemplaza los placeholders `YOUR_*` en
`envs/dev/main.tf` y `envs/prod/main.tf` (project id, número de proyecto, SA deployer) antes de usar.

## Qué crea (`modules/service`)
- Artifact Registry (docker) para las imágenes.
- Service Account de runtime con `roles/datastore.user` (Firestore, privilegio mínimo).
- Secret Manager `<service_name>-api-keys` (contenido `keyId:sha256hex,...`) + acceso para la SA.
- Cloud Run v2 (corre como la SA, inyecta `API_KEYS` desde el secreto).
- Permisos al deployer de CI: push a Artifact Registry, `run.developer` y `actAs` sobre la SA de runtime.

La imagen la administra el pipeline de CI; Terraform la fija solo en el primer apply y luego ignora
cambios (`lifecycle.ignore_changes`).

## Estado
Usa **estado local** (`terraform.tfstate` en `envs/<env>/`), sin bucket. No se commitea
(`.gitignore` lo ignora). Para estado remoto (equipo/CI con locking), descomenta el bloque
`backend "gcs"` en `envs/<env>/backend.tf`.

## Uso
```bash
cd terraform/envs/dev        # o envs/prod
terraform init
terraform plan
terraform apply
```

## Después del primer apply: cargar las API keys reales
El secreto arranca con un placeholder. Sube una versión con las claves reales (genera pares con
`npm run hash-key`):
```bash
printf 'cliente:<sha256hex>' | \
  gcloud secrets versions add <service_name>-api-keys --project=<project_id> --data-file=-
```

## Pasos manuales fuera de Terraform
- **WIF por repo:** autoriza tu repo de GitHub a impersonar la SA deployer:
  ```bash
  gcloud iam service-accounts add-iam-policy-binding <deployer_sa_email> \
    --project=<project_id> --role=roles/iam.workloadIdentityUser \
    --member="principalSet://iam.googleapis.com/projects/<project_number>/locations/global/workloadIdentityPools/github-pool/attribute.repository/<ORG>/<REPO>"
  ```
- **Hacer público el servicio** (si el cliente solo usa `x-api-key`, sin credenciales de Google):
  ```bash
  gcloud run services add-iam-policy-binding <service_name> \
    --project=<project_id> --region=us-central1 \
    --member="allUsers" --role="roles/run.invoker"
  ```

# Estado local (terraform.tfstate en esta carpeta). Suficiente para un servicio
# chico administrado por una sola persona; no requiere bucket GCS. El estado NO
# se commitea (.gitignore ya ignora *.tfstate*).
#
# Si más adelante quieres estado remoto compartido (equipo/CI, con locking),
# descomenta y ajusta el bucket:
#
# terraform {
#   backend "gcs" {
#     bucket = "<tu-bucket-existente>"
#     prefix = "wink-tickets/prod"
#   }
# }

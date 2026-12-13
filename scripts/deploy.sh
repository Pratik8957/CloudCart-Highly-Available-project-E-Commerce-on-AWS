#!/usr/bin/env bash
# Deploy from Linux, macOS or Git Bash:  ./scripts/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/../terraform"

command -v terraform >/dev/null || { echo "Terraform is not installed"; exit 1; }
aws sts get-caller-identity >/dev/null || { echo "Run 'aws configure' first"; exit 1; }
[ -f terraform.tfvars ] || { echo "Copy terraform.tfvars.example to terraform.tfvars and set alert_email"; exit 1; }

terraform init
terraform fmt
terraform validate
terraform plan -out=tfplan
read -r -p "Create these paid AWS resources? (yes/no) " answer
[ "$answer" = "yes" ] || exit 0
terraform apply tfplan
terraform output

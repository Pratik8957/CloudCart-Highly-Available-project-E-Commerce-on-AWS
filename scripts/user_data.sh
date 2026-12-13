#!/bin/bash
# EC2 boot script (rendered by Terraform templatefile). No passwords are stored here.
set -euo pipefail
exec > >(tee -a /var/log/cloudcart-setup.log) 2>&1
export HOME=/root
echo "CloudCart setup started: $(date -u)"

# Retry network operations: the NAT Gateway or IAM role may take a few seconds to be ready.
retry() {
  for attempt in 1 2 3 4 5 6; do
    "$@" && return 0
    echo "Attempt $attempt failed: $1. Retrying..." >&2
    sleep 10
  done
  return 1
}

# 1-2. Node.js and tools
retry dnf install -y nodejs22 nodejs22-npm unzip
alternatives --set node /usr/bin/node-22 || true

# 3. Application code from the private S3 bucket
mkdir -p /opt/cloudcart
retry aws s3 cp "s3://${artifact_bucket}/${artifact_key}" /tmp/cloudcart.zip --region "${region}"
unzip -oq /tmp/cloudcart.zip -d /opt/cloudcart
rm -f /tmp/cloudcart.zip

# 5. Node.js dependencies (exact versions from package-lock.json)
cd /opt/cloudcart/backend
retry npm-22 ci --omit=dev --no-audit --no-fund

# Certificate bundle used to verify the TLS connection to RDS
retry curl -fsSL https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem -o /etc/pki/cloudcart-rds-ca.pem
chmod 644 /etc/pki/cloudcart-rds-ca.pem

# 4. Configuration. The password is fetched at boot and stored readable by root only.
DB_PASSWORD=$(retry aws secretsmanager get-secret-value --secret-id "${secret_arn}" --region "${region}" --query SecretString --output text)
(
  umask 077
  cat > /etc/cloudcart.env <<ENVFILE
DB_HOST=${db_host}
DB_PORT=${db_port}
DB_NAME=${db_name}
DB_USER=${db_user}
DB_PASSWORD=$DB_PASSWORD
DB_SSL_CA=/etc/pki/cloudcart-rds-ca.pem
PORT=${app_port}
AWS_REGION=${region}
NODE_ENV=production
ENVFILE
)
unset DB_PASSWORD

# 6-9. Run as an unprivileged user under systemd (restarts on crash and after reboot)
id cloudcart >/dev/null 2>&1 || useradd --system --shell /sbin/nologin cloudcart
cat > /etc/systemd/system/cloudcart.service <<'UNIT'
[Unit]
Description=CloudCart Node.js application
After=network-online.target
Wants=network-online.target

[Service]
User=cloudcart
WorkingDirectory=/opt/cloudcart/backend
EnvironmentFile=/etc/cloudcart.env
ExecStart=/usr/bin/node-22 server.js
Restart=always
RestartSec=5
NoNewPrivileges=true
ProtectSystem=full

[Install]
WantedBy=multi-user.target
UNIT

# Helper for Demo 3: show orders stored in MySQL
cat > /usr/local/bin/cloudcart-db <<'HELPER'
#!/bin/bash
set -a
. /etc/cloudcart.env
set +a
cd /opt/cloudcart/backend && exec /usr/bin/node-22 scripts/showOrders.js
HELPER

# Helper for the Auto Scaling demo: keep every CPU busy (default 10 minutes)
cat > /usr/local/bin/cloudcart-stress <<'HELPER'
#!/bin/bash
SECONDS_TO_RUN=600
if [ -n "$1" ]; then SECONDS_TO_RUN=$1; fi
for i in $(seq 1 "$(nproc)"); do
  nohup timeout "$SECONDS_TO_RUN" yes >/dev/null 2>&1 &
done
echo "CPU load started on $(nproc) cores for $SECONDS_TO_RUN seconds"
HELPER
chmod 755 /usr/local/bin/cloudcart-db /usr/local/bin/cloudcart-stress

systemctl daemon-reload
systemctl enable --now cloudcart

# 10. Startup check
for i in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:${app_port}/api/health" >/dev/null 2>&1; then
    echo "CloudCart is healthy: $(date -u)"
    exit 0
  fi
  sleep 5
done
echo "CloudCart did not become healthy. Check: journalctl -u cloudcart" >&2
exit 1

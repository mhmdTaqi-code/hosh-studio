#!/usr/bin/env bash
# One-shot provisioning for a fresh Ubuntu 24.04 droplet.
#
#   ssh root@YOUR_DROPLET_IP
#   curl -fsSL https://raw.githubusercontent.com/<you>/hosh-studio/main/deploy/setup.sh | bash -s -- <repo-url> <domain> <email>
#
# or, after cloning by hand:  bash deploy/setup.sh <repo-url> <domain> <email>
#
# Installs Docker, clones the site, writes .env with fresh secrets, and starts
# it behind Caddy with automatic HTTPS. Safe to re-run.
set -euo pipefail

REPO="${1:?usage: setup.sh <repo-url> <domain> <email>}"
DOMAIN="${2:?usage: setup.sh <repo-url> <domain> <email>}"
EMAIL="${3:?usage: setup.sh <repo-url> <domain> <email>}"
APP_DIR="/opt/hosh-studio"

say() { printf '\n\033[36m==> %s\033[0m\n' "$1"; }

say "Installing Docker"
if ! command -v docker >/dev/null 2>&1; then
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl git ufw
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -qq
  apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi

say "Opening the firewall for HTTP/HTTPS and SSH"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp   >/dev/null
ufw allow 443/tcp  >/dev/null
ufw --force enable >/dev/null

say "Fetching the site"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only
else
  git clone --depth 1 "$REPO" "$APP_DIR"
fi
cd "$APP_DIR"

if [ ! -f .env ]; then
  say "Generating .env with fresh secrets"
  ADMIN_PASSWORD="$(head -c 12 /dev/urandom | base64 | tr -d '/+=' | head -c 16)"
  cat > .env <<EOF
SITE_DOMAIN=$DOMAIN
ADMIN_EMAIL=$EMAIL

ADMIN_PASSWORD=$ADMIN_PASSWORD
ADMIN_SECRET=$(head -c 48 /dev/urandom | base64 | tr -d '/+=')

# Fill these in to have contact-form messages emailed to you.
# Gmail needs a 16-character App Password, not your account password.
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=$EMAIL
SMTP_PASS=
EOF
  chmod 600 .env
  NEW_PASSWORD="$ADMIN_PASSWORD"
fi

say "Building and starting"
docker compose up -d --build

say "Done"
echo "Site:      https://$DOMAIN"
echo "Dashboard: https://$DOMAIN/admin"
if [ -n "${NEW_PASSWORD:-}" ]; then
  echo
  echo "  Admin password: $NEW_PASSWORD"
  echo "  (also in $APP_DIR/.env — save it now)"
fi
echo
echo "Certificates are issued on the first HTTPS request, so give it a minute"
echo "after the DNS A record for $DOMAIN points at this server."
echo
echo "Logs:    docker compose -f $APP_DIR/docker-compose.yml logs -f"
echo "Update:  cd $APP_DIR && git pull && docker compose up -d --build"

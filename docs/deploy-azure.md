# Deploying Bogcha to Microsoft Azure

Single **App Service** running the Express API, which also serves the built
React SPA, backed by **Azure Database for PostgreSQL – Flexible Server**.

> You run these commands with your own Azure account. They create **paid**
> resources (a Basic App Service + Burstable Postgres). Use a free student
> credit if you have one, and delete the resource group when finished.

## 0. Prerequisites
- Azure account + the **Azure CLI** (`az`): https://aka.ms/InstallAzureCli
- Node 20+, and the repo building locally.

```bash
az login
az account set --subscription "<your-subscription-id>"
```

## 1. Variables (edit these)
```bash
RG=bogcha-rg
LOC=uksouth
APP=bogcha-<yourname>            # must be globally unique -> becomes the URL
PG=bogcha-pg-<yourname>          # must be globally unique
PGADMIN=bogchaadmin
PGPASS='<a-strong-password>'
```

## 2. Resource group
```bash
az group create -n $RG -l $LOC
```

## 3. PostgreSQL Flexible Server + database
```bash
az postgres flexible-server create -g $RG -n $PG -l $LOC \
  --tier Burstable --sku-name Standard_B1ms \
  --admin-user $PGADMIN --admin-password "$PGPASS" \
  --version 16 --storage-size 32 --yes
az postgres flexible-server db create -g $RG -s $PG -d bogcha
# Allow Azure services to reach the server (dev-grade; tighten for real use):
az postgres flexible-server firewall-rule create -g $RG -n $PG \
  --rule-name allow-azure --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
```
Load the schema (needs `psql`, or run it from any machine that can reach it):
```bash
PGPASSWORD="$PGPASS" psql "host=$PG.postgres.database.azure.com port=5432 dbname=bogcha user=$PGADMIN sslmode=require" -f db/schema.sql
```

## 4. App Service (Linux, Node 20)
```bash
az appservice plan create -g $RG -n bogcha-plan --is-linux --sku B1
az webapp create -g $RG -p bogcha-plan -n $APP --runtime "NODE:20-lts"
```

## 5. App settings (secrets live here, never in git)
```bash
DBURL="postgresql://$PGADMIN:$PGPASS@$PG.postgres.database.azure.com:5432/bogcha"
az webapp config appsettings set -g $RG -n $APP --settings \
  NODE_ENV=production \
  DATABASE_URL="$DBURL" \
  PGSSLMODE=require \
  JWT_SECRET="$(openssl rand -base64 48)" \
  IDENTITY_KEY="$(openssl rand -base64 32)" \
  WEB_DIST="/home/site/wwwroot/web/dist" \
  SCM_DO_BUILD_DURING_DEPLOYMENT=true

# Start command: run the API (which also serves the SPA).
az webapp config set -g $RG -n $APP --startup-file "node server/src/server.js"
```

## 6. Build the frontend, then deploy the repo
```bash
cd web && npm ci && npm run build && cd ..      # produces web/dist
cd server && npm ci && cd ..                     # ensure server deps resolve

# Zip-deploy the whole project (server + web/dist + db).
az webapp deploy -g $RG -n $APP --src-path . --type zip
```

## 7. Verify
- API health: `https://$APP.azurewebsites.net/api/health` → `{"status":"ok","db":"ok"}`
- App: `https://$APP.azurewebsites.net/` → the login page over **HTTPS**.
- Seed demo data against Azure (optional): set the same `DATABASE_URL`/`PGSSLMODE`
  in `server/.env` temporarily and run `npm run seed`, or run `db/schema.sql` + a
  manual insert.

## Report evidence (section 3)
Capture: the App Service **Configuration** blade (app settings), the Postgres
**Connection security** (SSL required), the deployment logs, and a browser
screenshot showing the padlock (HTTPS/TLS). Note in §3 that TLS termination,
routing and the reverse proxy are handled by App Service — contrast with a
self-managed Nginx + PM2 + certbot setup.

## Clean up (stop billing)
```bash
az group delete -n $RG --yes --no-wait
```

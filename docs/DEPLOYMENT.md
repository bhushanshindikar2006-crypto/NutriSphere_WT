# NutriSphere Deployment, Operations & Backup Guide

## 1. Prerequisites & Stack Versions
- **Java**: OpenJDK 17 (Spring Boot `3.3.4`, Maven Wrapper `mvnw`)
- **Database**: MySQL `8.0` with Flyway schema migrations (`V1` through `V22`)
- **Frontend**: Node.js `22+`, React `19.2.8`, Vite `8.3.x`, TypeScript `5+` (hybrid JSX/TSX with `allowJs: true`)
- **Optional OCR / AI**:
  - Tesseract OCR native library + English `eng.traineddata` (`TESSDATA_PREFIX`) for scanned PDFs and lab images
  - OpenAI-compatible chat endpoint (`OPENAI_API_KEY` / `AI_ENABLED=true|false`) — optional; the platform safely falls back to the deterministic Rule-Based diet planner and manual lab value confirmation whenever disabled or unconfigured.

## 2. Environment Variables (`.env`)
Never commit `.env`, private keys, or API secrets into version control. Configure the following required environment variables in production:

```env
SPRING_PROFILES_ACTIVE=prod
DB_URL=jdbc:mysql://mysqldb:3306/nutrisphere?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
DB_USERNAME=nutrisphere_app
DB_PASSWORD=<strong-random-db-password>
JWT_SECRET=<minimum-64-char-cryptographically-random-hs256-secret>
FRONTEND_URL=https://app.nutrisphere.example.com
FILE_UPLOAD_DIR=/var/nutrisphere/uploads

# Optional SMTP (notifications & verification)
MAIL_HOST=smtp.provider.com
MAIL_PORT=587
MAIL_USERNAME=<smtp-user>
MAIL_PASSWORD=<smtp-password>
MAIL_FROM=noreply@nutrisphere.example.com

# Optional AI Plan Generation
AI_ENABLED=true
AI_PROVIDER=openai
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini

# Security Rate Limiting
app.security.rate-limit.enabled=true
app.security.rate-limit.auth-per-minute=60
```

## 3. Docker Compose Production Deployment
Production services are defined in [`deployment/docker-compose.prod.yml`](../deployment/docker-compose.prod.yml):
- **`mysqldb`**: MySQL `8.0` with healthcheck (`mysqladmin ping`) and persistent volume `prod_mysql_data`.
- **`backend`**: Spring Boot fat JAR via [`deployment/Dockerfile.backend`](Dockerfile.backend) running with `SPRING_PROFILES_ACTIVE=prod`, structured JSON console logging (`reqId` MDC correlation), and `/actuator/health` enabled.
- **`frontend`**: Multi-stage Node build served via Nginx ([`deployment/nginx.conf`](nginx.conf)) exposing ports `80` / `443`.

Start and verify the stack:
```bash
docker compose -f deployment/docker-compose.prod.yml up -d --build
./deployment/health-check.sh
```
> Note: On machines without a running Docker daemon, [`deployment/health-check.sh`](../deployment/health-check.sh) and `MySqlFlowIntegrationTest` (`@Testcontainers(disabledWithoutDocker = true)`) verify health probes and Flyway migrations once Docker is active.

## 4. Observability & Health Checks
- **Public health endpoints**:
  - `GET /actuator/health` -> returns `{"status":"UP"}` when DB & disk are healthy (`management.health.mail.enabled=false` prevents false outages if external SMTP is unconfigured).
  - `GET /api/health` -> legacy application liveness check.
- **Admin telemetry endpoints** (`ROLE_ADMIN` required):
  - `GET /actuator/metrics`
  - `GET /api/admin/system-health` (DB row count, JVM heap utilization, uptime, dataset versions `ICMR-NIN-2020-v1.0` & `IFCT-2017-v1`, active `@Scheduled` jobs)
  - `GET /api/admin/audit-logs`
- **Dev Seeder Safety**: `DevDemoDataSeeder` is annotated with `@Profile("dev")` and only inserts sample accounts when `users` is empty. It **never** runs under `--spring.profiles.active=prod`.

## 5. CORS & Rate-Limiting Review
- `CorsConfig` dynamically parses `FRONTEND_URL` (comma-separated origins supported) alongside local development origins (`http://localhost:5173`, `http://localhost:3000`), and restricts allowed headers/methods explicitly.
- `AuthRateLimitFilter` enforces a sliding-window 60 req/min/IP limit on `/api/auth/login`, `/api/auth/register`, `/api/auth/forgot-password`, and `/api/auth/2fa/*` returning HTTP `429 Too Many Requests` with `Retry-After: 60`, while attaching an `X-Request-Id` correlation header to all responses.
- Secret scan: verified clean against hardcoded AWS/Gemini/OpenAI/GitHub/private-key patterns.

## 6. Database Backup & Restore Runbook
### Automated Logical Backup (MySQL `mysqldump`)
Run daily off-peak via cron on the host/backup volume:
```bash
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
docker exec nutrisphere-prod-mysql mysqldump \
  --single-transaction --routines --triggers \
  -u root -p"${MYSQL_ROOT_PASSWORD}" nutrisphere \
  | gzip > /var/backups/nutrisphere/nutrisphere_${TIMESTAMP}.sql.gz

# Back up uploaded lab/license documents
tar -czf /var/backups/nutrisphere/uploads_${TIMESTAMP}.tar.gz \
  -C /var/nutrisphere/uploads .
```
Encrypt archives before offsite sync (`gpg --symmetric --cipher-algo AES256`) and retain 30 daily + 12 monthly snapshots.

### Verified Restore Procedure
1. Stop backend traffic before restoring so Hibernate/Flyway remain consistent:
   ```bash
   docker compose -f deployment/docker-compose.prod.yml stop backend
   ```
2. Restore MySQL dump and uploaded files:
   ```bash
   gunzip -c /var/backups/nutrisphere/nutrisphere_<TIMESTAMP>.sql.gz \
     | docker exec -i nutrisphere-prod-mysql mysql -u root -p"${MYSQL_ROOT_PASSWORD}" nutrisphere

   tar -xzf /var/backups/nutrisphere/uploads_<TIMESTAMP>.tar.gz -C /var/nutrisphere/uploads
   ```
3. Restart backend & run [`deployment/health-check.sh`](../deployment/health-check.sh):
   ```bash
   docker compose -f deployment/docker-compose.prod.yml start backend
   ./deployment/health-check.sh
   ```

## 7. Continuous Integration (`.github/workflows/ci.yml`)
Every push/PR to `main` or `develop` runs:
1. `backend-test`: `./mvnw clean test` (Unit tests + `SecurityMatrixIntegrationTest` + Testcontainers `MySqlFlowIntegrationTest`).
2. `frontend-quality`: `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test` (Vitest), `npm run build`, and `npx playwright install chromium && npm run test:e2e`.

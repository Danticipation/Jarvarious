# TradeFlo Deployment Guide

Complete guide for deploying TradeFlo to production environments.

---

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Configuration](#environment-configuration)
3. [Database Setup](#database-setup)
4. [Application Deployment](#application-deployment)
5. [Integration Setup](#integration-setup)
6. [Monitoring & Logging](#monitoring--logging)
7. [Security Hardening](#security-hardening)
8. [Scaling Strategies](#scaling-strategies)
9. [Backup & Disaster Recovery](#backup--disaster-recovery)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Services
- **PostgreSQL 14+** - Primary database
- **Node.js 18+** - Runtime environment
- **Redis 7+** - Session storage and caching (optional but recommended)
- **NGINX** - Reverse proxy and load balancer
- **SSL Certificate** - TLS/HTTPS encryption (Let's Encrypt recommended)

### Third-Party Integrations (Optional)
- **Twilio** - SMS and Voice communications
- **SendGrid or Amazon SES** - Transactional email
- **Stripe or Square** - Payment processing
- **QuickBooks** - Accounting integration
- **Google Maps API** - Geocoding and routing
- **Deepgram or AssemblyAI** - Call transcription

### Development Tools
- **Git** - Version control
- **npm or yarn** - Package management
- **pm2** - Process manager (production)
- **Docker** (optional) - Containerization

---

## Environment Configuration

### 1. Create Environment File

Copy the example environment file:

```bash
cp .env.example .env
```

### 2. Configure Environment Variables

Edit `.env` with your production values:

```bash
# === APPLICATION ===
NODE_ENV=production
PORT=3000
API_BASE_URL=https://api.yourdomain.com

# === DATABASE ===
DATABASE_URL=postgresql://user:password@localhost:5432/tradeflo_prod

# Pool configuration
DB_POOL_MAX=20
DB_POOL_IDLE_TIMEOUT=30000
DB_POOL_CONNECTION_TIMEOUT=2000

# === JWT SECRETS ===
# Generate with: openssl rand -base64 64
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
JWT_REFRESH_SECRET=your-super-secret-refresh-key-minimum-32-characters
JWT_ACCESS_EXPIRY=24h
JWT_REFRESH_EXPIRY=7d

# === CORS ===
CORS_ORIGIN=https://yourdomain.com,https://app.yourdomain.com

# === TWILIO (SMS & Voice) ===
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890
TWILIO_VERIFY_SERVICE_SID=VAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# === EMAIL ===
# Option 1: SendGrid
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=noreply@yourdomain.com
SENDGRID_FROM_NAME=TradeFlo

# Option 2: Amazon SES
AWS_SES_REGION=us-east-1
AWS_SES_ACCESS_KEY_ID=AKIAxxxxxxxxxxxxxxxx
AWS_SES_SECRET_ACCESS_KEY=your_aws_secret_access_key
AWS_SES_FROM_EMAIL=noreply@yourdomain.com

# === STRIPE (Payments) ===
STRIPE_SECRET_KEY=your_stripe_secret_key_here
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key_here
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret_here

# === SQUARE (Alternative Payment Processor) ===
SQUARE_ACCESS_TOKEN=EAAAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SQUARE_LOCATION_ID=your_location_id
SQUARE_WEBHOOK_SIGNATURE_KEY=your_webhook_signature_key

# === QUICKBOOKS (Accounting) ===
QUICKBOOKS_CLIENT_ID=your_quickbooks_client_id
QUICKBOOKS_CLIENT_SECRET=your_quickbooks_client_secret
QUICKBOOKS_REDIRECT_URI=https://api.yourdomain.com/api/tradeflo/integrations/quickbooks/callback
QUICKBOOKS_ENVIRONMENT=production

# === GOOGLE MAPS ===
GOOGLE_MAPS_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# === AI SERVICES ===
# Deepgram (Call Transcription)
DEEPGRAM_API_KEY=your_deepgram_api_key

# AssemblyAI (Alternative Transcription)
ASSEMBLYAI_API_KEY=your_assemblyai_api_key

# OpenAI (AI Features)
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# === REDIS (Session & Caching) ===
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your_redis_password

# === S3 (File Storage) ===
AWS_S3_REGION=us-east-1
AWS_S3_BUCKET=tradeflo-files-prod
AWS_S3_ACCESS_KEY_ID=AKIAxxxxxxxxxxxxxxxx
AWS_S3_SECRET_ACCESS_KEY=your_aws_secret_access_key

# === MONITORING ===
# Sentry (Error Tracking)
SENTRY_DSN=https://xxxxxx@o123456.ingest.sentry.io/123456

# Datadog (APM & Monitoring)
DATADOG_API_KEY=your_datadog_api_key
DATADOG_APP_KEY=your_datadog_app_key

# === RATE LIMITING ===
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100

# === LOGGING ===
LOG_LEVEL=info
LOG_FORMAT=json
```

### 3. Security Best Practices

**Never commit `.env` to version control!**

- Add `.env` to `.gitignore`
- Use separate `.env` files for each environment (dev, staging, prod)
- Rotate secrets regularly (every 90 days minimum)
- Use environment variable management tools:
  - **AWS Secrets Manager**
  - **HashiCorp Vault**
  - **Azure Key Vault**
  - **Google Cloud Secret Manager**

---

## Database Setup

### 1. Install PostgreSQL

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

**macOS (Homebrew):**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Docker:**
```bash
docker run --name tradeflo-postgres \
  -e POSTGRES_PASSWORD=secure_password \
  -e POSTGRES_DB=tradeflo_prod \
  -p 5432:5432 \
  -v tradeflo_pgdata:/var/lib/postgresql/data \
  -d postgres:14
```

### 2. Create Database and User

```sql
-- Connect to PostgreSQL
sudo -u postgres psql

-- Create database
CREATE DATABASE tradeflo_prod;

-- Create user with password
CREATE USER tradeflo_user WITH ENCRYPTED PASSWORD 'secure_password_here';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE tradeflo_prod TO tradeflo_user;

-- Connect to the database
\c tradeflo_prod

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO tradeflo_user;
```

### 3. Run Database Migrations

```bash
# Generate migrations from schema
npm run db:generate

# Run migrations
npm run db:migrate

# Verify migration
npm run db:studio
```

### 4. Seed Initial Data (Optional)

```bash
# Load seed data (demo companies, users, pricebook)
npm run db:seed
```

### 5. Database Optimization

**Create Indexes (already in schema, but verify):**
```sql
-- Verify indexes exist
SELECT tablename, indexname
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename;
```

**Configure PostgreSQL for Production:**

Edit `/etc/postgresql/14/main/postgresql.conf`:

```conf
# Memory settings (adjust based on available RAM)
shared_buffers = 256MB          # 25% of RAM
effective_cache_size = 1GB      # 50-75% of RAM
maintenance_work_mem = 64MB
work_mem = 4MB

# Connection settings
max_connections = 100

# Performance
random_page_cost = 1.1  # For SSD
effective_io_concurrency = 200  # For SSD

# Logging
log_min_duration_statement = 1000  # Log slow queries (>1s)
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '
```

Restart PostgreSQL:
```bash
sudo systemctl restart postgresql
```

---

## Application Deployment

### Option 1: Traditional Server Deployment

#### 1. Clone Repository

```bash
cd /var/www
git clone https://github.com/your-org/tradeflo.git
cd tradeflo
git checkout main
```

#### 2. Install Dependencies

```bash
npm ci --production
```

#### 3. Build Application

```bash
npm run build
```

#### 4. Install PM2 Process Manager

```bash
npm install -g pm2
```

#### 5. Create PM2 Ecosystem File

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'tradeflo-api',
    script: './server/index.js',
    instances: 'max',  // Use all CPU cores
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    max_memory_restart: '1G',
    max_restarts: 10,
    min_uptime: '10s',
    autorestart: true,
    watch: false
  }]
};
```

#### 6. Start Application with PM2

```bash
# Start application
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup
# Follow the instructions from the command output
```

#### 7. Monitor Application

```bash
# View running processes
pm2 list

# Monitor logs
pm2 logs tradeflo-api

# Monitor metrics
pm2 monit

# View detailed info
pm2 show tradeflo-api
```

### Option 2: Docker Deployment

#### 1. Create Dockerfile

Create `Dockerfile` in project root:

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY pnpm-lock.yaml ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build application
RUN npm run build

# Production image
FROM node:18-alpine

WORKDIR /app

# Install PM2
RUN npm install -g pm2

# Copy built application
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/package*.json ./

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:3000/api/tradeflo/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

# Start application
CMD ["pm2-runtime", "start", "ecosystem.config.js"]
```

#### 2. Create docker-compose.yml

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    container_name: tradeflo-postgres
    environment:
      POSTGRES_DB: tradeflo_prod
      POSTGRES_USER: tradeflo_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    container_name: tradeflo-redis
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    restart: unless-stopped

  api:
    build: .
    container_name: tradeflo-api
    depends_on:
      - postgres
      - redis
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://tradeflo_user:${DB_PASSWORD}@postgres:5432/tradeflo_prod
      REDIS_URL: redis://:${REDIS_PASSWORD}@redis:6379
    env_file:
      - .env
    ports:
      - "3000:3000"
    restart: unless-stopped
    volumes:
      - ./logs:/app/logs

  nginx:
    image: nginx:alpine
    container_name: tradeflo-nginx
    depends_on:
      - api
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

#### 3. Deploy with Docker Compose

```bash
# Build and start containers
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop containers
docker-compose down

# Update application
git pull
docker-compose build api
docker-compose up -d api
```

---

## Integration Setup

### 1. Twilio (SMS & Voice)

1. Sign up at https://www.twilio.com
2. Get Account SID and Auth Token from dashboard
3. Purchase a phone number
4. Add credentials to `.env`
5. Configure webhooks:
   - SMS Status: `https://api.yourdomain.com/api/tradeflo/webhooks/twilio/sms`
   - Voice Status: `https://api.yourdomain.com/api/tradeflo/webhooks/twilio/voice`

### 2. SendGrid (Email)

1. Sign up at https://sendgrid.com
2. Create API key with "Mail Send" permissions
3. Verify sender domain
4. Add API key to `.env`
5. Configure webhooks:
   - Event Webhook: `https://api.yourdomain.com/api/tradeflo/webhooks/sendgrid/events`

### 3. Stripe (Payments)

1. Sign up at https://stripe.com
2. Get API keys from dashboard
3. Configure webhook endpoint:
   - URL: `https://api.yourdomain.com/api/tradeflo/webhooks/stripe`
   - Events: `payment_intent.succeeded`, `payment_intent.failed`, `customer.created`, `customer.updated`
4. Add API keys and webhook secret to `.env`

### 4. QuickBooks (Accounting)

1. Create app at https://developer.intuit.com
2. Get Client ID and Client Secret
3. Configure redirect URI: `https://api.yourdomain.com/api/tradeflo/integrations/quickbooks/callback`
4. Add credentials to `.env`

### 5. Google Maps (Geocoding & Routing)

1. Create project in Google Cloud Console
2. Enable APIs:
   - Maps JavaScript API
   - Geocoding API
   - Distance Matrix API
   - Directions API
3. Create API key with restrictions
4. Add API key to `.env`

---

## Monitoring & Logging

### 1. Application Logging

Configure structured JSON logging for production:

```typescript
// server/utils/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'tradeflo-api' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}

export default logger;
```

### 2. Error Tracking with Sentry

Install Sentry:
```bash
npm install @sentry/node @sentry/profiling-node
```

Configure in `server/index.ts`:
```typescript
import * as Sentry from "@sentry/node";

if (process.env.NODE_ENV === 'production') {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}
```

### 3. Application Performance Monitoring (APM)

**Option A: Datadog**
```bash
npm install dd-trace --save
```

Create `server/datadog.ts`:
```typescript
import tracer from 'dd-trace';

tracer.init({
  service: 'tradeflo-api',
  env: process.env.NODE_ENV,
  logInjection: true,
});

export default tracer;
```

**Option B: New Relic**
```bash
npm install newrelic
```

Add `newrelic.js` to project root.

### 4. Database Monitoring

Install **PgHero** for PostgreSQL monitoring:

```bash
docker run -d -p 8080:8080 \
  -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  ankane/pghero
```

Access at http://localhost:8080

---

## Security Hardening

### 1. NGINX Configuration

Create `nginx.conf`:

```nginx
events {
    worker_connections 4096;
}

http {
    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=100r/m;
    limit_req_status 429;

    # Upstream API servers
    upstream tradeflo_api {
        least_conn;
        server api:3000 max_fails=3 fail_timeout=30s;
    }

    # Redirect HTTP to HTTPS
    server {
        listen 80;
        server_name api.yourdomain.com;
        return 301 https://$host$request_uri;
    }

    # HTTPS server
    server {
        listen 443 ssl http2;
        server_name api.yourdomain.com;

        # SSL certificates
        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;

        # SSL security settings
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;
        ssl_prefer_server_ciphers on;

        # Security headers
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Frame-Options "DENY" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header Content-Security-Policy "default-src 'self'" always;

        # API proxy
        location /api/ {
            limit_req zone=api_limit burst=20 nodelay;

            proxy_pass http://tradeflo_api;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;

            # Timeouts
            proxy_connect_timeout 60s;
            proxy_send_timeout 60s;
            proxy_read_timeout 60s;
        }

        # Health check endpoint
        location /health {
            access_log off;
            proxy_pass http://tradeflo_api/api/tradeflo/health;
        }
    }
}
```

### 2. Firewall Rules

**UFW (Ubuntu):**
```bash
sudo ufw allow 22/tcp     # SSH
sudo ufw allow 80/tcp     # HTTP
sudo ufw allow 443/tcp    # HTTPS
sudo ufw enable
```

**iptables:**
```bash
# Allow HTTP/HTTPS
sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT

# Save rules
sudo netfilter-persistent save
```

### 3. SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d api.yourdomain.com

# Auto-renewal is configured automatically
# Verify with:
sudo certbot renew --dry-run
```

### 4. Secure PostgreSQL

Edit `postgresql.conf`:
```conf
# Listen only on localhost (if app is on same server)
listen_addresses = 'localhost'

# SSL
ssl = on
ssl_cert_file = '/etc/ssl/certs/server.crt'
ssl_key_file = '/etc/ssl/private/server.key'
```

Edit `pg_hba.conf`:
```conf
# Require SSL for remote connections
hostssl all all 0.0.0.0/0 md5
```

---

## Scaling Strategies

### Horizontal Scaling

#### 1. Load Balancer Setup

**NGINX Load Balancer:**
```nginx
upstream tradeflo_api {
    least_conn;
    server api1.internal:3000;
    server api2.internal:3000;
    server api3.internal:3000;
}
```

**AWS Application Load Balancer (ALB):**
- Create target group for API servers
- Configure health checks: `/api/tradeflo/health`
- Enable sticky sessions for WebSocket support

#### 2. Database Read Replicas

**PostgreSQL Replication:**
```sql
-- On primary server
ALTER SYSTEM SET wal_level = replica;
ALTER SYSTEM SET max_wal_senders = 3;
ALTER SYSTEM SET wal_keep_size = '1GB';

-- Create replication user
CREATE USER replicator WITH REPLICATION ENCRYPTED PASSWORD 'password';
```

Application read/write splitting:
```typescript
// Use primary for writes
const writeDb = drizzle(writePg, { schema });

// Use replica for reads
const readDb = drizzle(readPg, { schema });
```

### Vertical Scaling

**Database Server:**
- CPU: 8+ cores
- RAM: 32GB+ (adjust PostgreSQL shared_buffers to 8GB)
- Storage: NVMe SSD with 5000+ IOPS

**API Servers:**
- CPU: 4+ cores
- RAM: 8GB+ per instance
- Storage: 50GB SSD

---

## Backup & Disaster Recovery

### 1. Database Backups

**Automated Daily Backups:**

Create backup script `/usr/local/bin/backup-tradeflo.sh`:
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"
DB_NAME="tradeflo_prod"

# Create backup directory
mkdir -p $BACKUP_DIR

# Perform backup
pg_dump -U tradeflo_user $DB_NAME | gzip > $BACKUP_DIR/tradeflo_$DATE.sql.gz

# Upload to S3
aws s3 cp $BACKUP_DIR/tradeflo_$DATE.sql.gz s3://your-bucket/backups/

# Keep only last 30 days locally
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

echo "Backup completed: tradeflo_$DATE.sql.gz"
```

Make executable:
```bash
chmod +x /usr/local/bin/backup-tradeflo.sh
```

**Schedule with Cron:**
```bash
sudo crontab -e

# Add line (runs daily at 2 AM):
0 2 * * * /usr/local/bin/backup-tradeflo.sh >> /var/log/backup-tradeflo.log 2>&1
```

### 2. File Storage Backups

For S3-backed file storage, enable versioning and cross-region replication.

### 3. Restore Procedure

**Restore from backup:**
```bash
# Download from S3
aws s3 cp s3://your-bucket/backups/tradeflo_20260107_020000.sql.gz .

# Extract
gunzip tradeflo_20260107_020000.sql.gz

# Restore
psql -U tradeflo_user tradeflo_prod < tradeflo_20260107_020000.sql
```

---

## Troubleshooting

### Common Issues

#### 1. Database Connection Errors

**Symptom:** `Error: connect ECONNREFUSED`

**Solution:**
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Check database credentials
psql -U tradeflo_user -d tradeflo_prod -h localhost

# Verify DATABASE_URL in .env
echo $DATABASE_URL
```

#### 2. High Memory Usage

**Symptom:** API crashes with "Out of Memory"

**Solution:**
```bash
# Increase PM2 max memory restart
pm2 delete tradeflo-api
pm2 start ecosystem.config.js --max-memory-restart 2G

# Optimize PostgreSQL connections
# Edit server/db/index.ts
max: 10,  // Reduce from 20
```

#### 3. Slow API Responses

**Symptom:** Requests taking >1s

**Solutions:**
- Check database slow query log
- Verify indexes exist
- Enable Redis caching
- Check for N+1 queries

```bash
# PostgreSQL slow query log
sudo tail -f /var/log/postgresql/postgresql-14-main.log | grep "duration:"

# Check connection pool
pm2 logs tradeflo-api | grep "pool"
```

#### 4. SSL Certificate Renewal Fails

**Symptom:** Certbot renewal fails

**Solution:**
```bash
# Check cert expiry
sudo certbot certificates

# Manual renewal
sudo certbot renew --force-renewal

# Check NGINX config
sudo nginx -t
```

---

## Performance Benchmarks

Expected performance on recommended hardware:

| Metric | Value |
|--------|-------|
| API Response Time (p50) | <50ms |
| API Response Time (p95) | <200ms |
| API Response Time (p99) | <500ms |
| Database Query Time (avg) | <10ms |
| Throughput | 1000+ req/s per server |
| Concurrent Connections | 10,000+ |

---

## Production Checklist

Before going live, verify:

- [ ] Environment variables configured correctly
- [ ] Database migrations applied
- [ ] SSL certificates installed and auto-renewal configured
- [ ] Firewall rules configured
- [ ] Rate limiting enabled
- [ ] Error tracking (Sentry) configured
- [ ] APM (Datadog/New Relic) configured
- [ ] Automated backups configured
- [ ] Monitoring alerts configured
- [ ] Load testing completed
- [ ] Security audit completed
- [ ] Third-party integrations tested
- [ ] Disaster recovery plan documented
- [ ] Team access credentials distributed
- [ ] DNS records configured
- [ ] Domain verification completed
- [ ] Webhook endpoints configured

---

## Support

For deployment assistance:
- Email: support@tradeflo.io
- Documentation: https://docs.tradeflo.io
- Status Page: https://status.tradeflo.io

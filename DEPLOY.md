# YoBot® Command Center Deployment Guide

**Production-grade deployment guide for YoBot Command Center**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Local Development](#local-development)
- [Production Build](#production-build)
- [Deployment Options](#deployment-options)
- [Module Registration](#module-registration)
- [Health Checks](#health-checks)
- [Troubleshooting](#troubleshooting)
- [Security Considerations](#security-considerations)

---

## Overview

YoBot Command Center is a full-stack TypeScript/React application with:
- **Frontend:** React 19 + Vite 7 (serves on port 5177 in dev, builds to static files for production)
- **Backend:** Express 4.21 + TypeScript 5.8 (serves on port 3001)
- **Database:** PostgreSQL with Drizzle ORM
- **Optional:** Python 3.9+ for RAG engine and iCloud calendar sync

In production, the Express server serves both the API routes (`/api/*`) and the static frontend files from `client/dist/`.

---

## Technology Stack

### Core Stack
- **Node.js:** v18+ (required)
- **pnpm:** v9+ (recommended) or npm
- **TypeScript:** 5.8
- **Express:** 4.21 (TypeScript backend)
- **React:** 19 (TypeScript frontend)
- **Vite:** 7 (build tool)
- **PostgreSQL:** v14+ (for persistent storage)

### Optional Python Stack
- **Python:** 3.9+ (only for RAG and calendar sync features)
- **Dependencies:** See `requirements.txt`

---

## Prerequisites

### Required
1. **Node.js:** v18 or higher
   ```bash
   node --version  # Should be v18+
   ```

2. **pnpm** (recommended) or npm:
   ```bash
   npm install -g pnpm@latest
   pnpm --version  # Should be v9+
   ```

3. **PostgreSQL:** v14+ (local or hosted)
   - Local: Download from [postgresql.org](https://www.postgresql.org/download/)
   - Hosted: [Neon](https://neon.tech/), [Supabase](https://supabase.com/), [Railway](https://railway.app/)

4. **Environment Variables:** See [Environment Variables](#environment-variables) section

### Optional (for specific features)
5. **Python 3.9+:** Only required for:
   - RAG (document retrieval/search) - Phase 6
   - iCloud calendar sync
   ```bash
   python --version  # Should be 3.9+
   pip install -r requirements.txt
   ```

---

## Environment Variables

### Quick Setup
```bash
cp .env.example .env
# Edit .env with your actual credentials
```

### Required for Core Operations

```bash
# Database (REQUIRED)
DATABASE_URL=postgresql://user:password@localhost:5432/yobot

# Server (REQUIRED)
PORT=3001
NODE_ENV=development  # or production

# Airtable (REQUIRED - used by 6+ modules)
AIRTABLE_API_KEY=keyXXXXXXXXXXXXXX
AIRTABLE_BASE_ID=appXXXXXXXXXXXXXX
AIRTABLE_TABLE_NAME="Command Center - Metrics Tracker"
COMMAND_CENTER_BASE_ID=appXXXXXXXXXXXXXX
```

### Phase-Specific Variables

#### Phase 1: Voice & Telephony
```bash
TWILIO_ACCOUNT_SID=ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1XXXXXXXXXX
ELEVENLABS_API_KEY=your_api_key
ELEVENLABS_VOICE_ID=voice_id
VOICEBOT_API_KEY=your_voicebot_key
```

#### Phase 2: Lead Scraping
```bash
APOLLO_API_KEY=your_apollo_key
PHANTOMBUSTER_API_KEY=your_phantombuster_key
LINKEDIN_SESSION_COOKIE=your_session_cookie
APIFY_API_KEY=your_apify_key
```

#### Phase 3: Sales & Documents
```bash
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
DOCUSIGN_ACCESS_TOKEN=your_docusign_token
EMAIL_APP_PASSWORD=your_email_password
```

#### Phase 4: Integrations
```bash
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
SLACK_BOT_TOKEN=xoxb-...
STRIPE_SECRET_KEY=sk_test_...
HUBSPOT_API_KEY=your_hubspot_key
ZENDESK_API_TOKEN=your_zendesk_token
```

#### Phase 6: AI/RAG (Python Required)
```bash
OPENAI_API_KEY=sk-...
```

**See `.env.example` for complete list with descriptions.**

---

## Local Development

### 1. Clone Repository
```bash
git clone https://github.com/tyson-yobot/command-center.git
cd command-center
```

### 2. Install Dependencies
```bash
# Install all workspace dependencies (client + server + shared)
pnpm install

# Or using npm
npm install
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your API keys and database URL
```

### 4. Setup Database
```bash
# Make sure PostgreSQL is running
# Create database if it doesn't exist
createdb yobot

# Run migrations (if applicable)
pnpm db:migrate
```

### 5. Start Development Servers
```bash
# Start both client and server in dev mode
pnpm dev

# This runs concurrently:
# - Backend: tsx server/server.ts (port 3001, hot reload)
# - Frontend: vite (port 5177, HMR)
```

### 6. Access Application
- **Frontend:** http://localhost:5177
- **Backend API:** http://localhost:3001
- **Health Check:** http://localhost:3001/healthz

### 7. Optional: Install Python Dependencies
```bash
# Only needed for RAG (Phase 6) and iCloud calendar sync
pip install -r requirements.txt
```

---

## Production Build

### Step 1: Build Client

The client must be built into static files before production deployment.

```bash
cd client
npm run build

# Output: client/dist/
# - index.html
# - assets/index-[hash].css
# - assets/index-[hash].js
```

**Verify build:**
```bash
ls -la client/dist
# Should see index.html and assets/ folder
```

### Step 2: Set Production Environment Variables

```bash
# Set NODE_ENV to production
export NODE_ENV=production
export PORT=3001
export DATABASE_URL=postgresql://user:password@host:5432/yobot

# Set all required API keys
export AIRTABLE_API_KEY=your_key
export AIRTABLE_BASE_ID=your_base_id
# ... (see Environment Variables section)
```

### Step 3: Start Production Server

```bash
# From project root
npm start

# Or explicitly:
tsx server/server.ts

# Or with node (if compiled):
node server/server.js
```

The Express server will:
1. Serve API routes from `/api/*`
2. Serve static frontend files from `client/dist/`
3. Fall back to `index.html` for client-side routing

### Step 4: Verify Deployment

```bash
# Check health endpoint
curl http://localhost:3001/healthz

# Expected response:
# {"status":"ok","timestamp":"2025-12-04T..."}
```

---

## Deployment Options

### Option 1: Render (Recommended)

**Advantages:** Auto-deploy from GitHub, easy environment variables, PostgreSQL included

#### Setup:
1. **Connect GitHub Repository**
   - Go to [Render Dashboard](https://dashboard.render.com/)
   - Click "New +" → "Web Service"
   - Connect your GitHub repo

2. **Configure Service**
   ```yaml
   Name: yobot-command-center
   Environment: Node
   Build Command: cd client && npm install && npm run build && cd .. && pnpm install
   Start Command: tsx server/server.ts
   ```

3. **Set Environment Variables**
   - Add all required variables from `.env.example`
   - Use Render's built-in PostgreSQL for `DATABASE_URL`

4. **Deploy**
   - Click "Create Web Service"
   - Render will build and deploy automatically

#### Auto-Deploy:
Render auto-deploys on every push to `main` branch.

---

### Option 2: Railway

**Advantages:** Generous free tier, built-in PostgreSQL, simple deployment

#### Setup:
1. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   railway login
   ```

2. **Initialize Project**
   ```bash
   railway init
   railway link
   ```

3. **Add PostgreSQL**
   ```bash
   railway add --plugin postgresql
   ```

4. **Set Environment Variables**
   ```bash
   railway variables set NODE_ENV=production
   railway variables set PORT=3001
   # ... add all required variables
   ```

5. **Deploy**
   ```bash
   railway up
   ```

Railway will detect the build process automatically.

---

### Option 3: AWS EC2

**Advantages:** Full control, scalable, production-grade

#### Setup:
1. **Launch EC2 Instance**
   - Ubuntu 22.04 LTS
   - t3.medium or larger
   - Security Group: Allow ports 22 (SSH), 80 (HTTP), 443 (HTTPS)

2. **Install Dependencies**
   ```bash
   # SSH into instance
   ssh -i your-key.pem ubuntu@your-ec2-ip

   # Install Node.js 18+
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install pnpm
   npm install -g pnpm

   # Install PostgreSQL
   sudo apt-get install postgresql postgresql-contrib
   ```

3. **Clone and Build**
   ```bash
   git clone https://github.com/tyson-yobot/command-center.git
   cd command-center
   pnpm install
   cd client && npm run build && cd ..
   ```

4. **Setup Environment**
   ```bash
   cp .env.example .env
   nano .env  # Edit with production values
   ```

5. **Setup Process Manager (PM2)**
   ```bash
   npm install -g pm2
   pm2 start server/server.ts --name yobot --interpreter tsx
   pm2 save
   pm2 startup
   ```

6. **Setup Nginx Reverse Proxy**
   ```bash
   sudo apt-get install nginx
   sudo nano /etc/nginx/sites-available/yobot
   ```

   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3001;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

   ```bash
   sudo ln -s /etc/nginx/sites-available/yobot /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

7. **Setup SSL (Let's Encrypt)**
   ```bash
   sudo apt-get install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

---

### Option 4: Docker

**Advantages:** Containerized, reproducible, portable

#### Dockerfile Example:
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package.json pnpm-lock.yaml ./
COPY client/package.json ./client/
RUN npm install -g pnpm
RUN pnpm install

# Copy source
COPY . .

# Build client
RUN cd client && npm run build

# Expose port
EXPOSE 3001

# Start server
CMD ["tsx", "server/server.ts"]
```

#### Deploy:
```bash
docker build -t yobot-command-center .
docker run -p 3001:3001 --env-file .env yobot-command-center
```

---

## Module Registration

### Overview

YoBot Command Center uses a module-based architecture. Each module in `server/modules/` must be explicitly registered in `server/routes.ts` to be accessible via API.

### Current Status (Phase 0)

Based on the module inventory, the registration status is:

| Module | Implemented | Registered | API Routes |
|--------|-------------|------------|------------|
| **airtable** | ✅ Yes | ✅ Yes | `/api/airtable/*` |
| **command-center** | ✅ Yes | ✅ Yes | `/api/command-center/*` |
| **automation** | ✅ Yes | ⚠️ No | N/A |
| **lead-scraper** | ✅ Yes | ⚠️ No | N/A |
| **sales** | ✅ Yes | ⚠️ No | N/A |
| **voice** | ✅ Yes | ⚠️ No | N/A |
| **webhooks** | ✅ Yes | ⚠️ No | N/A |
| **qa** | ✅ Yes | ⚠️ No | N/A |
| **rag** | ⚠️ Partial | ⚠️ Partial | `/api/rag/*` |
| **pdf** | ✅ Yes | ⚠️ No | Service layer only |
| **control-center** | ✅ Yes | ⚠️ No | Service layer only |
| **auth** | ✅ Yes | ✅ Yes | Middleware only |

### Registering a Module

To register a new module, edit `server/routes.ts`:

```typescript
import { Router } from 'express';
import airtableRoutes from './modules/airtable/routes';
import commandCenterRoutes from './modules/command-center/routes';
// Import your new module routes
import leadScraperRoutes from './modules/lead-scraper/routes';

export function registerRoutes(app: Express) {
  const router = Router();

  // Existing routes
  router.use('/airtable', airtableRoutes);
  router.use('/command-center', commandCenterRoutes);

  // Register new module
  router.use('/lead-scraper', leadScraperRoutes);

  // Mount all routes under /api
  app.use('/api', router);
}
```

### Phase Implementation Plan

- **Phase 0:** ✅ Core modules registered (airtable, command-center)
- **Phase 1:** Register voice module routes
- **Phase 2:** Register lead-scraper module routes
- **Phase 3:** Register sales module routes
- **Phase 4:** Register webhooks module routes
- **Phase 5:** Register automation & qa module routes
- **Phase 6:** Complete rag module routes

---

## Health Checks

### Health Endpoint

```bash
GET /healthz
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-12-04T12:34:56.789Z"
}
```

### Module Health Checks

Add module-specific health checks as needed:

```bash
GET /api/command-center/health
GET /api/airtable/health
```

### Database Health Check

```bash
GET /api/health/database
```

Expected response if database is connected:
```json
{
  "status": "ok",
  "database": "connected",
  "latency_ms": 45
}
```

---

## Troubleshooting

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::3001`

**Solution:**
```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3001 | xargs kill -9

# Or use the helper script
pnpm kill3000
```

---

### Module Not Found Errors

**Error:** `Cannot find module 'express-rate-limit'`

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules
pnpm install

# Or install specific package
pnpm add express-rate-limit -w
```

---

### Database Connection Failed

**Error:** `Error: connect ECONNREFUSED 127.0.0.1:5432`

**Solution:**
1. Verify PostgreSQL is running:
   ```bash
   # Mac
   brew services list | grep postgresql

   # Linux
   sudo systemctl status postgresql

   # Windows
   # Check Services app for PostgreSQL
   ```

2. Verify `DATABASE_URL` in `.env`:
   ```bash
   echo $DATABASE_URL
   # Should be: postgresql://user:password@host:5432/database
   ```

3. Test connection:
   ```bash
   psql $DATABASE_URL
   ```

---

### Build Failures

**Error:** `Error: Cannot find module '@/components/...'`

**Solution:**
```bash
# Clear Vite cache
rm -rf client/node_modules/.vite
rm -rf client/dist

# Rebuild
cd client && npm run build
```

---

### Environment Variables Not Loading

**Error:** `AIRTABLE_API_KEY is not defined`

**Solution:**
1. Verify `.env` file exists in project root:
   ```bash
   ls -la .env
   ```

2. Check variable is set:
   ```bash
   cat .env | grep AIRTABLE_API_KEY
   ```

3. Restart server after changing `.env`:
   ```bash
   # Stop server (Ctrl+C)
   pnpm dev  # Restart
   ```

---

### Client Build Succeeds But Shows Blank Page

**Issue:** Production deployment shows blank page

**Solution:**
1. Verify client build output:
   ```bash
   ls -la client/dist
   # Should see index.html and assets/
   ```

2. Check Express server is serving static files:
   ```typescript
   // In server/server.ts
   app.use(express.static(path.join(__dirname, '../client/dist')));
   ```

3. Check browser console for errors (F12)

4. Verify API proxy is not interfering in production

---

## Security Considerations

### Production Checklist

- [ ] **Environment Variables**
  - All sensitive keys in `.env` (never commit to Git)
  - `.env` added to `.gitignore`
  - Use strong, unique passwords for database

- [ ] **HTTPS**
  - Enable SSL/TLS in production (Let's Encrypt, Cloudflare)
  - Redirect HTTP to HTTPS
  - Set `secure: true` for cookies

- [ ] **CORS**
  - Configure CORS to allow only trusted origins
  - Don't use `*` (allow all) in production

- [ ] **Rate Limiting**
  - Implement rate limiting on API endpoints
  - Already configured with `express-rate-limit`

- [ ] **Input Validation**
  - All user inputs validated with Zod schemas
  - SQL injection protection (Drizzle ORM handles this)

- [ ] **Authentication**
  - Implement JWT or session-based auth for admin routes
  - Use `auth` middleware from `server/modules/auth/`

- [ ] **Database**
  - Use connection pooling for PostgreSQL
  - Enable SSL for database connections in production
  - Regular backups configured

- [ ] **Logging**
  - Log all errors and security events
  - Don't log sensitive information (API keys, passwords)
  - Use structured logging (JSON)

- [ ] **Dependencies**
  - Regular security audits: `pnpm audit`
  - Keep dependencies updated
  - Remove unused dependencies

---

## Monitoring & Logging

### Recommended Tools

1. **Application Monitoring:**
   - [Sentry](https://sentry.io/) - Error tracking
   - [LogRocket](https://logrocket.com/) - Session replay
   - [DataDog](https://www.datadoghq.com/) - APM

2. **Infrastructure Monitoring:**
   - [New Relic](https://newrelic.com/) - Full-stack observability
   - [Grafana](https://grafana.com/) - Metrics visualization

3. **Log Aggregation:**
   - [Papertrail](https://www.papertrail.com/) - Cloud logging
   - [Loggly](https://www.loggly.com/) - Log management

### Basic Logging Setup

```typescript
// server/core/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

export default logger;
```

---

## Performance Optimization

### Production Optimizations

1. **Enable Gzip Compression**
   ```typescript
   import compression from 'compression';
   app.use(compression());
   ```

2. **Static File Caching**
   ```typescript
   app.use(express.static('client/dist', {
     maxAge: '1y', // Cache static assets for 1 year
     etag: true
   }));
   ```

3. **Database Connection Pooling**
   ```typescript
   // Already configured in Drizzle
   const db = drizzle(postgres(DATABASE_URL, { max: 20 }));
   ```

4. **CDN for Static Assets**
   - Use Cloudflare or AWS CloudFront for `client/dist/assets/*`

5. **Database Indexing**
   - Add indexes for frequently queried fields
   - Use Drizzle migrations to add indexes

---

## Backup & Recovery

### Database Backups

```bash
# Manual backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore from backup
psql $DATABASE_URL < backup_20251204_123456.sql
```

### Automated Backups (cron)

```bash
# Add to crontab
crontab -e

# Backup daily at 2 AM
0 2 * * * pg_dump $DATABASE_URL > /backups/yobot_$(date +\%Y\%m\%d).sql
```

### Render Automated Backups

Render PostgreSQL plans include automatic daily backups with point-in-time recovery.

---

## Scaling Considerations

### Horizontal Scaling

1. **Load Balancer:** Use Nginx or AWS ALB
2. **Database:** PostgreSQL read replicas
3. **Session Storage:** Use Redis for session management
4. **File Storage:** Use S3 or Cloudflare R2 instead of local filesystem

### Vertical Scaling

- **Current minimum:** 1 vCPU, 2GB RAM
- **Recommended production:** 2 vCPU, 4GB RAM
- **High traffic:** 4 vCPU, 8GB RAM + read replicas

---

## Support & Resources

- **Documentation:** `docs/architecture/`
- **Issues:** [GitHub Issues](https://github.com/tyson-yobot/command-center/issues)
- **Architecture Guide:** `docs/architecture/command-center-overview.md`
- **Module Inventory:** `docs/architecture/server-modules-inventory.md`
- **Main README:** `README.md`

---

**Built with ❤️ by the YoBot team**

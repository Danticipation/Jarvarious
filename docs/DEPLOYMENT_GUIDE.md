# LegalFlo Deployment Guide

**Version:** 2.0.0
**Last Updated:** January 1, 2026
**Target Environment:** Production

---

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Setup](#environment-setup)
3. [Build Process](#build-process)
4. [Deployment Steps](#deployment-steps)
5. [Post-Deployment Validation](#post-deployment-validation)
6. [Rollback Procedure](#rollback-procedure)
7. [Monitoring](#monitoring)
8. [Troubleshooting](#troubleshooting)

---

## Pre-Deployment Checklist

### Code Quality ✅

- [x] All TypeScript errors resolved
- [x] Production build succeeds
- [x] All tests passing (130+ tests)
- [x] No console errors in production
- [x] Code reviewed and approved
- [x] Git branch up to date

### Environment Preparation

- [ ] Environment variables configured
- [ ] SSL certificates valid
- [ ] Database migrations ready
- [ ] Backup created
- [ ] Downtime window scheduled (if needed)

### Testing

- [ ] Smoke tests passed
- [ ] Integration tests passed
- [ ] UAT (User Acceptance Testing) complete
- [ ] Performance testing complete
- [ ] Security scan complete

### Documentation

- [x] CHANGELOG updated
- [x] API documentation current
- [x] Deployment notes prepared
- [ ] Runbook updated

---

## Environment Setup

### Environment Variables

Create a `.env.production` file:

```bash
# API Configuration
VITE_API_BASE_URL=https://api.legalflo.com
VITE_API_TIMEOUT=30000

# Authentication
VITE_AUTH_DOMAIN=auth.legalflo.com
VITE_AUTH_CLIENT_ID=your_client_id

# Feature Flags
VITE_ENABLE_AI_FEATURES=true
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_EXPERIMENTAL=false

# Integrations
VITE_SENTRY_DSN=your_sentry_dsn
VITE_ANALYTICS_ID=your_analytics_id

# Build Configuration
VITE_APP_VERSION=2.0.0
VITE_BUILD_DATE=2026-01-01
```

### Server Requirements

**Minimum:**
- Node.js 18+
- 2 CPU cores
- 4GB RAM
- 20GB disk space

**Recommended:**
- Node.js 20+
- 4 CPU cores
- 8GB RAM
- 50GB disk space
- CDN for static assets

### Dependencies

```bash
# Install production dependencies
npm ci --production

# Or for development
npm install
```

---

## Build Process

### 1. Clean Build

```bash
# Clean previous builds
rm -rf client/dist

# Clean node_modules (optional)
rm -rf client/node_modules
npm install
```

### 2. Run Production Build

```bash
cd client
npm run build
```

**Expected Output:**
```
✓ built in 3m 39s
✓ 3172 modules transformed
dist/index.html                    2.04 kB
dist/assets/index.css             99.23 kB
dist/assets/legal-module.js      492.51 kB
dist/assets/vendor.js          1,112.50 kB
```

### 3. Validate Build

```bash
# Check build directory
ls -lh client/dist

# Verify index.html exists
cat client/dist/index.html

# Check asset sizes
du -sh client/dist/*
```

### 4. Test Production Build Locally

```bash
# Serve production build
npx serve -s client/dist -p 3000

# Test in browser
# Open http://localhost:3000
# Check console for errors
# Test critical paths
```

---

## Deployment Steps

### Option 1: Static Hosting (Netlify, Vercel, AWS S3)

#### Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
cd client
netlify deploy --prod --dir=dist
```

#### Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd client
vercel --prod
```

#### AWS S3 + CloudFront

```bash
# Sync to S3
aws s3 sync client/dist s3://legalflo-production --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation \
  --distribution-id E1234567890ABC \
  --paths "/*"
```

### Option 2: Docker Deployment

**Dockerfile:**

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY client/package*.json ./client/

# Install dependencies
RUN npm install
RUN cd client && npm install

# Copy source
COPY . .

# Build
RUN cd client && npm run build

# Production image
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/client/dist /usr/share/nginx/html

# Copy nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**Build and Deploy:**

```bash
# Build image
docker build -t legalflo:2.0.0 .

# Tag for registry
docker tag legalflo:2.0.0 registry.example.com/legalflo:2.0.0

# Push to registry
docker push registry.example.com/legalflo:2.0.0

# Deploy to production
docker pull registry.example.com/legalflo:2.0.0
docker stop legalflo-prod
docker rm legalflo-prod
docker run -d \
  --name legalflo-prod \
  -p 80:80 \
  -p 443:443 \
  registry.example.com/legalflo:2.0.0
```

### Option 3: Kubernetes Deployment

**deployment.yaml:**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: legalflo-web
  namespace: production
spec:
  replicas: 3
  selector:
    matchLabels:
      app: legalflo-web
  template:
    metadata:
      labels:
        app: legalflo-web
        version: "2.0.0"
    spec:
      containers:
      - name: legalflo
        image: registry.example.com/legalflo:2.0.0
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: legalflo-web-service
  namespace: production
spec:
  selector:
    app: legalflo-web
  ports:
  - protocol: TCP
    port: 80
    targetPort: 80
  type: LoadBalancer
```

**Deploy:**

```bash
# Apply deployment
kubectl apply -f deployment.yaml

# Check status
kubectl get pods -n production
kubectl get svc -n production

# Check logs
kubectl logs -f deployment/legalflo-web -n production
```

---

## Post-Deployment Validation

### 1. Smoke Tests

```bash
# Health check
curl https://legalflo.com/health

# Check main page
curl -I https://legalflo.com/

# Verify assets load
curl -I https://legalflo.com/assets/index.js
```

### 2. Functional Testing

- [ ] Login works
- [ ] Dashboard loads
- [ ] All Legal modules accessible
- [ ] CRUD operations work
- [ ] Search functions properly
- [ ] Reports generate correctly
- [ ] Export features work (CSV/PDF)
- [ ] Mobile responsive

### 3. Performance Testing

```bash
# Lighthouse audit
npx lighthouse https://legalflo.com \
  --output=html \
  --output-path=./lighthouse-report.html

# Expected scores:
# Performance: > 80
# Accessibility: > 90
# Best Practices: > 90
# SEO: > 90
```

### 4. Error Monitoring

```bash
# Check Sentry for errors
# Review CloudWatch logs
# Monitor application metrics
```

### 5. User Acceptance

- [ ] Notify QA team
- [ ] Run regression tests
- [ ] Get stakeholder sign-off

---

## Rollback Procedure

### Quick Rollback (Static Hosting)

**Netlify:**
```bash
# List deployments
netlify deploy:list

# Rollback to previous
netlify rollback
```

**Vercel:**
```bash
# Revert via dashboard or CLI
vercel rollback
```

### Docker Rollback

```bash
# Stop current version
docker stop legalflo-prod

# Start previous version
docker run -d \
  --name legalflo-prod \
  -p 80:80 \
  registry.example.com/legalflo:1.9.0
```

### Kubernetes Rollback

```bash
# Rollback deployment
kubectl rollout undo deployment/legalflo-web -n production

# Check rollout status
kubectl rollout status deployment/legalflo-web -n production

# Verify pods
kubectl get pods -n production
```

### Database Rollback

```bash
# If migrations were run
npm run migrate:rollback

# Restore from backup
pg_restore -d legalflo_production backup_20260101.dump
```

---

## Monitoring

### Application Metrics

**Key Metrics to Monitor:**

1. **Performance:**
   - Page load time (< 3s)
   - API response time (< 500ms)
   - Error rate (< 1%)

2. **Business Metrics:**
   - Active users
   - Session duration
   - Feature adoption

3. **System Metrics:**
   - CPU usage (< 70%)
   - Memory usage (< 80%)
   - Disk space (> 20% free)

### Monitoring Tools

**Sentry (Error Tracking):**
```javascript
// Already configured in app
Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  environment: 'production',
  release: '2.0.0',
});
```

**Google Analytics:**
```javascript
// Track page views
gtag('config', 'GA_MEASUREMENT_ID', {
  page_path: window.location.pathname,
});
```

### Alerts

Set up alerts for:
- Error rate > 5%
- Response time > 2s
- Server downtime
- Failed deployments
- Security incidents

---

## Troubleshooting

### Build Fails

**Problem:** TypeScript errors

```bash
# Check errors
npm run build 2>&1 | grep error

# Fix TypeScript issues
npm run type-check
```

**Problem:** Out of memory

```bash
# Increase Node memory
NODE_OPTIONS=--max-old-space-size=4096 npm run build
```

### Deployment Fails

**Problem:** Assets not loading

```bash
# Check CORS headers
# Verify CDN configuration
# Check base URL in vite.config.ts
```

**Problem:** 404 errors on routes

```bash
# Configure server for SPA
# Nginx example:
location / {
  try_files $uri $uri/ /index.html;
}
```

### Runtime Issues

**Problem:** API calls failing

```bash
# Check environment variables
# Verify API endpoint
# Check CORS configuration
# Review network logs
```

**Problem:** White screen

```bash
# Check browser console for errors
# Verify all assets loaded
# Check JavaScript errors
# Test in incognito mode
```

---

## Security Checklist

### Pre-Deployment

- [ ] Dependencies audited (`npm audit`)
- [ ] Secrets not in code
- [ ] HTTPS enforced
- [ ] Security headers configured
- [ ] CSP (Content Security Policy) set
- [ ] CORS properly configured

### Headers Configuration

**Nginx:**

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';" always;
```

---

## CI/CD Pipeline

### GitHub Actions Example

```yaml
name: Deploy to Production

on:
  push:
    branches:
      - main
    tags:
      - 'v*'

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v3

    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
        cache: 'npm'

    - name: Install dependencies
      run: |
        npm ci
        cd client && npm ci

    - name: Run tests
      run: npm test

    - name: Build
      run: cd client && npm run build
      env:
        VITE_API_BASE_URL: ${{ secrets.API_BASE_URL }}

    - name: Deploy to Production
      run: |
        # Your deployment command
        npm run deploy:production
      env:
        DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}

    - name: Notify team
      if: success()
      run: echo "Deployment successful!"
```

---

## Maintenance Windows

### Scheduled Maintenance

1. **Announce** - 48 hours notice to users
2. **Backup** - Full database and file backup
3. **Deploy** - During low-traffic hours (2-4 AM)
4. **Validate** - Run smoke tests
5. **Monitor** - Watch for 1 hour post-deployment
6. **Notify** - Confirm completion to users

### Emergency Hotfix

1. **Identify** - Critical bug found
2. **Fix** - Develop and test fix
3. **Fast-track** - Abbreviated approval process
4. **Deploy** - Immediate deployment
5. **Monitor** - Intensive monitoring
6. **Document** - Post-mortem analysis

---

## Support Contacts

### Escalation Path

1. **L1 Support** - General issues
2. **L2 Support** - Technical issues
3. **DevOps** - Infrastructure issues
4. **On-Call Engineer** - Critical issues

### Contact Information

- **Slack:** #legalflo-support
- **Email:** devops@legalflo.com
- **PagerDuty:** Critical alerts
- **Phone:** +1-XXX-XXX-XXXX (emergencies)

---

## Changelog

### Version 2.0.0 (2026-01-01)

**Added:**
- Enterprise API client with caching
- All Legal modules enhanced
- Performance optimizations
- Mobile-responsive improvements
- Comprehensive error handling

**Changed:**
- Migrated from legalApi to apiClient
- Updated toast notification system
- Improved theme token system

**Fixed:**
- Build errors with generic arrow functions
- Missing CSS imports
- TypeScript strict mode issues

---

**Last Updated:** January 1, 2026
**Next Review:** February 1, 2026
**Maintained by:** DevOps Team

# LegalFlow v2.0 Production Deployment Checklist

## Overview
This checklist covers the complete deployment process for LegalFlow v2.0 enterprise upgrade, including database migrations, API deployment, and production verification.

**Deployment Date:** _____________
**Deployed By:** _____________
**Reviewed By:** _____________

---

## Pre-Deployment Verification

### Code Quality
- [ ] All TypeScript compilation passes with no errors
- [ ] Production build completes successfully (`npm run build`)
- [ ] All unit tests pass (`npm test`)
- [ ] All integration tests pass
- [ ] Code review completed and approved
- [ ] Security audit completed (SQL injection, XSS, authentication vulnerabilities)
- [ ] No secrets or API keys in codebase (check `.env.example` only)
- [ ] All dependencies up to date and scanned for vulnerabilities

### Documentation
- [ ] Database schema documentation complete (LEGALFLO_DATABASE_SCHEMA.md)
- [ ] API reference documentation complete (LEGALFLO_API_REFERENCE.md)
- [ ] API integration guide complete (LEGALFLO_API_INTEGRATION_GUIDE.md)
- [ ] Deployment guide reviewed and updated
- [ ] Rollback procedures documented

### Database Preparation
- [ ] Database backup completed and verified
- [ ] Migration script reviewed (server/db/migrations/0001_add_legalflow_schema.sql)
- [ ] Migration tested on staging environment
- [ ] Migration rollback script prepared
- [ ] Database user permissions configured
- [ ] Connection pool settings optimized for production

### Environment Configuration
- [ ] Production `.env` file prepared with all required variables
- [ ] Database credentials secured (use secrets manager)
- [ ] API keys configured (OpenAI, DocuSign, payment processors)
- [ ] JWT secret generated (strong, random, 256-bit minimum)
- [ ] CORS settings configured for production domain
- [ ] Rate limiting configured
- [ ] File upload limits configured (50MB default)
- [ ] Email/SMS provider credentials configured
- [ ] Logging configured (production log level, external logging service)

---

## Database Migration

### Pre-Migration Checks
- [ ] Current database version recorded: _____________
- [ ] Database backup timestamp: _____________
- [ ] Backup verification completed (restore test)
- [ ] Estimated downtime: _____________
- [ ] Maintenance window scheduled and communicated
- [ ] Database connection pool drained

### Migration Execution
```bash
# 1. Set maintenance mode
# PUT your application in maintenance mode here

# 2. Verify PostgreSQL version (14+ required)
psql --version

# 3. Connect to database
psql -U your_db_user -d your_db_name

# 4. Run migration
\i server/db/migrations/0001_add_legalflow_schema.sql

# 5. Verify migration
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name LIKE 'legal_%';
# Should return 22 tables

# 6. Verify indexes
SELECT schemaname, tablename, indexname
FROM pg_indexes
WHERE schemaname = 'public' AND tablename LIKE 'legal_%';
# Should return 80+ indexes

# 7. Verify triggers
SELECT trigger_name, event_object_table
FROM information_schema.triggers
WHERE event_object_table LIKE 'legal_%';
# Should show updated_at triggers

# 8. Test basic operations
INSERT INTO legal_clients (
  client_number, client_type, status, first_name, last_name, email
) VALUES (
  'TEST-001', 'individual', 'active', 'Test', 'Client', 'test@example.com'
) RETURNING id;

DELETE FROM legal_clients WHERE client_number = 'TEST-001';
```

### Post-Migration Verification
- [ ] All 22 tables created successfully
- [ ] All indexes created (80+ indexes)
- [ ] All triggers created (updated_at triggers)
- [ ] Foreign key constraints active
- [ ] Test insert/update/delete operations successful
- [ ] Schema version recorded in migration tracking table
- [ ] Migration duration: _____________ (for future reference)

---

## Application Deployment

### Build Process
```bash
# 1. Pull latest code
git checkout main
git pull origin main

# 2. Install dependencies
npm install --production

# 3. Build frontend
cd client
npm run build
# Verify: dist/ folder created with assets

# 4. Build backend (if TypeScript)
cd ..
npm run build
# Verify: build/ or dist/ folder created
```

### Build Verification
- [ ] Frontend build completed (client/dist/)
- [ ] Backend build completed (if applicable)
- [ ] Build size reasonable (check chunk warnings)
- [ ] Source maps generated (for debugging)
- [ ] Environment-specific configs applied
- [ ] Static assets compressed (gzip/brotli)

### Deployment Steps
- [ ] Stop current application instance
- [ ] Deploy new application build
- [ ] Update environment variables
- [ ] Start application instance
- [ ] Verify application starts without errors
- [ ] Check application logs for startup errors
- [ ] Verify database connections established
- [ ] Verify external service connections (AI, payment, email)

---

## Configuration Verification

### Required Environment Variables
```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/dbname
DB_POOL_MIN=2
DB_POOL_MAX=10

# Authentication
JWT_SECRET=<strong-random-secret-256-bit>
JWT_EXPIRES_IN=24h
SESSION_SECRET=<strong-random-secret>

# External Services
OPENAI_API_KEY=<your-key>
OPENAI_MODEL=gpt-4
DOCUSIGN_API_KEY=<your-key>
STRIPE_SECRET_KEY=<your-key>

# Email/SMS
SENDGRID_API_KEY=<your-key>
TWILIO_ACCOUNT_SID=<your-sid>
TWILIO_AUTH_TOKEN=<your-token>

# File Storage
STORAGE_PROVIDER=local  # or 's3', 'azure', 'google'
UPLOAD_DIR=/var/uploads
MAX_FILE_SIZE=52428800  # 50MB

# Application
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://yourdomain.com
LOG_LEVEL=info
RATE_LIMIT_WINDOW=15  # minutes
RATE_LIMIT_MAX=100    # requests per window

# Features
ENABLE_AI_FEATURES=true
ENABLE_VOICE_DICTATION=true
ENABLE_ESIGNATURE=true
```

### Configuration Checks
- [ ] All required environment variables set
- [ ] Database connection string valid
- [ ] External API keys valid and tested
- [ ] File storage configured and writable
- [ ] CORS settings allow production domain
- [ ] Rate limiting configured appropriately
- [ ] Logging destination configured
- [ ] Error tracking service configured (Sentry, etc.)

---

## Security Verification

### Authentication & Authorization
- [ ] JWT secret is strong and unique
- [ ] Password hashing uses bcrypt (cost factor 10+)
- [ ] Session management secure (httpOnly, secure cookies)
- [ ] CSRF protection enabled
- [ ] Rate limiting active on all endpoints
- [ ] API authentication required (except public endpoints)
- [ ] Role-based access control (RBAC) enforced

### Data Protection
- [ ] All sensitive data encrypted at rest
- [ ] SSL/TLS enabled (HTTPS only)
- [ ] Database connections encrypted
- [ ] File uploads validated (type, size, content)
- [ ] SQL injection protection verified (parameterized queries)
- [ ] XSS protection enabled (input sanitization, CSP headers)
- [ ] OWASP Top 10 vulnerabilities addressed

### Compliance
- [ ] IOLTA trust accounting compliance verified
- [ ] Client data encryption meets legal requirements
- [ ] Audit trail active (all critical operations logged)
- [ ] Data retention policies configured
- [ ] Backup encryption enabled
- [ ] Access logs enabled and monitored

---

## API Verification

### Core Endpoints Testing
```bash
# Base URL
API_BASE="https://yourdomain.com/api/legal"

# Health check
curl -X GET "$API_BASE/health"
# Expected: {"status": "healthy"}

# Authentication test
curl -X POST "$API_BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"yourpassword"}'
# Expected: {"token": "..."}

# Client creation test
curl -X POST "$API_BASE/clients" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientType": "individual",
    "firstName": "Test",
    "lastName": "Client",
    "email": "test@example.com"
  }'
# Expected: 201 Created with client data

# Matter creation test
curl -X POST "$API_BASE/matters" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "<client-id>",
    "name": "Test Matter",
    "practiceArea": "General Practice",
    "billingType": "hourly"
  }'
# Expected: 201 Created with matter data
```

### API Checks
- [ ] Health check endpoint responding
- [ ] Authentication endpoint working
- [ ] Client CRUD operations working
- [ ] Matter CRUD operations working
- [ ] Time entry creation working
- [ ] Invoice generation working
- [ ] Trust accounting operations working
- [ ] Document upload working
- [ ] AI operations responding (if enabled)
- [ ] Error responses formatted correctly
- [ ] Rate limiting active and returning 429 when exceeded
- [ ] CORS headers present and correct

---

## Frontend Verification

### Application Access
- [ ] Application accessible at production URL
- [ ] HTTPS redirect working (HTTP → HTTPS)
- [ ] Static assets loading correctly
- [ ] No console errors in browser
- [ ] Service worker registered (if applicable)

### Feature Testing
- [ ] Login page loads and functions
- [ ] Dashboard loads with correct data
- [ ] Client management (list, create, edit, delete)
- [ ] Matter management (list, create, edit, delete)
- [ ] Time entry creation and timer functionality
- [ ] Invoice generation and preview
- [ ] Trust accounting operations
- [ ] Document upload and preview
- [ ] Calendar and deadline tracking
- [ ] Communications logging
- [ ] Task management and Kanban board
- [ ] AI Assistant features (if enabled)
- [ ] Voice dictation (if enabled)
- [ ] E-signature workflow (if enabled)
- [ ] Reports and analytics

### UI/UX Checks
- [ ] Responsive design working (mobile, tablet, desktop)
- [ ] Loading states display correctly
- [ ] Error messages user-friendly
- [ ] Success/failure toasts working
- [ ] Forms validation working
- [ ] Data tables sorting and filtering
- [ ] Search functionality working
- [ ] Export features working (PDF, CSV)

---

## Performance Verification

### Response Times
- [ ] API response times < 200ms (average)
- [ ] Database query times < 100ms (average)
- [ ] Page load time < 3 seconds
- [ ] Time to interactive < 5 seconds
- [ ] No memory leaks detected
- [ ] CPU usage within acceptable limits

### Load Testing
```bash
# Use Apache Bench for basic load testing
ab -n 1000 -c 10 https://yourdomain.com/api/legal/clients

# Expected:
# - No 500 errors
# - 99th percentile < 1 second
# - No connection errors
```

### Performance Checks
- [ ] Load test completed (1000 requests)
- [ ] No errors under normal load
- [ ] Database connection pool not exhausted
- [ ] Memory usage stable under load
- [ ] Response times acceptable under load
- [ ] Database indexes used (check EXPLAIN ANALYZE)
- [ ] N+1 query problems addressed

---

## Monitoring & Alerting

### Logging Configuration
- [ ] Application logs configured
- [ ] Database query logs enabled (slow queries only)
- [ ] Error logs configured and monitored
- [ ] Access logs enabled
- [ ] Audit logs for sensitive operations
- [ ] Log rotation configured
- [ ] Centralized logging service configured (optional)

### Monitoring Setup
- [ ] Application uptime monitoring
- [ ] Database connection monitoring
- [ ] API endpoint monitoring
- [ ] Error rate monitoring
- [ ] Performance metrics tracking
- [ ] Disk space monitoring
- [ ] Memory usage monitoring
- [ ] CPU usage monitoring

### Alerts Configuration
- [ ] Application down alert
- [ ] High error rate alert
- [ ] Database connection failures alert
- [ ] Slow query alert
- [ ] Disk space low alert
- [ ] Memory usage high alert
- [ ] Failed login attempts alert
- [ ] Trust accounting imbalance alert

---

## Post-Deployment Tasks

### Immediate (Within 1 hour)
- [ ] Monitor application logs for errors
- [ ] Monitor error tracking service (Sentry, etc.)
- [ ] Verify real user traffic flowing correctly
- [ ] Check database connection pool usage
- [ ] Verify external service integrations
- [ ] Disable maintenance mode
- [ ] Send deployment notification to stakeholders

### Short-term (Within 24 hours)
- [ ] Review application performance metrics
- [ ] Review error logs and address any issues
- [ ] Monitor user feedback and support tickets
- [ ] Verify scheduled tasks running (if any)
- [ ] Verify email/SMS notifications working
- [ ] Check backup completion
- [ ] Document any deployment issues encountered

### Medium-term (Within 1 week)
- [ ] Analyze performance metrics and optimize if needed
- [ ] Review and address any user-reported issues
- [ ] Verify all integrations working correctly
- [ ] Review security logs for anomalies
- [ ] Schedule performance review meeting
- [ ] Update documentation based on deployment experience

---

## Rollback Procedures

### When to Rollback
- Critical bugs preventing core functionality
- Data corruption or integrity issues
- Security vulnerabilities discovered
- Performance degradation unacceptable
- Database migration failures

### Rollback Steps
```bash
# 1. Enable maintenance mode

# 2. Stop current application
pm2 stop app  # or equivalent

# 3. Restore previous application version
git checkout <previous-commit>
npm install
npm run build

# 4. Restore database (if migration occurred)
# WARNING: This will lose any data created since migration
psql -U your_db_user -d your_db_name < backup-YYYY-MM-DD.sql

# 5. Start application
pm2 start app

# 6. Verify application working
curl https://yourdomain.com/api/health

# 7. Disable maintenance mode

# 8. Document rollback reason and issues
```

### Rollback Verification
- [ ] Application running previous version
- [ ] Database restored to pre-migration state
- [ ] Users can access application
- [ ] Core functionality working
- [ ] Rollback reason documented
- [ ] Post-mortem scheduled

---

## Emergency Contacts

**Technical Lead:** _____________
**Database Administrator:** _____________
**DevOps Engineer:** _____________
**Security Team:** _____________
**Management Contact:** _____________

---

## Sign-off

### Deployment Team
- [ ] Technical Lead: _____________ Date: _______
- [ ] DevOps Engineer: _____________ Date: _______
- [ ] QA Lead: _____________ Date: _______

### Management Approval
- [ ] Product Owner: _____________ Date: _______
- [ ] CTO/Technical Director: _____________ Date: _______

---

## Appendix: Database Migration Details

### Tables Created (22 total)
1. legal_clients - Client management
2. legal_matters - Matter/case management
3. legal_time_entries - Time tracking
4. legal_invoices - Invoice management
5. legal_invoice_line_items - Invoice line items
6. legal_payments - Payment tracking
7. legal_trust_accounts - Trust account management
8. legal_trust_transactions - Trust transaction ledger
9. legal_documents - Document management
10. legal_document_versions - Version control
11. legal_calendar_events - Calendar and events
12. legal_court_deadlines - Court deadline tracking
13. legal_communications - Communication logging
14. legal_tasks - Task management
15. legal_matter_team - Matter team assignments
16. legal_expense_entries - Expense tracking
17. legal_conflict_checks - Conflict checking
18. legal_conflict_entities - Conflict check entities
19. legal_ai_operations - AI operation tracking
20. legal_esignature_requests - E-signature workflow
21. legal_reports - Custom reports
22. legal_webhooks - Webhook subscriptions

### Indexes Created (80+ total)
- Primary key indexes (22)
- Foreign key indexes (45+)
- Search indexes (10+)
- Unique constraint indexes (5+)

### Key Features
- UUID primary keys (distributed system ready)
- Automatic timestamps (created_at, updated_at)
- Full-text search indexes
- JSONB fields for flexible data
- IOLTA-compliant trust accounting
- AI-enhanced fields throughout
- E-signature workflow support
- Multi-provider file storage
- Comprehensive audit trail

---

## Notes
_Use this section to document any deployment-specific notes, issues encountered, or deviations from the checklist._

---

**Document Version:** 1.0
**Last Updated:** 2026-01-04
**Next Review Date:** _____________

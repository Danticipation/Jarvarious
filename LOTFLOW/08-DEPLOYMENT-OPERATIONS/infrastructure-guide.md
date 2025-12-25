# Deployment & Operations Guide
**LotFlow: AI-Powered Dealership Management Platform**

---

## Table of Contents
1. [AWS Infrastructure Architecture](#aws-infrastructure-architecture)
2. [CI/CD Pipeline](#cicd-pipeline)
3. [Environment Strategy](#environment-strategy)
4. [Monitoring & Observability](#monitoring--observability)
5. [Security & Compliance](#security--compliance)
6. [Disaster Recovery & Backup](#disaster-recovery--backup)
7. [Scaling Strategy](#scaling-strategy)
8. [Cost Optimization](#cost-optimization)
9. [Incident Response](#incident-response)
10. [Runbooks & Procedures](#runbooks--procedures)

---

## 1. AWS Infrastructure Architecture

### 1.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLOUDFRONT CDN (Global)                     │
│                     Static Assets + API Cache                       │
└────────────────┬────────────────────────────────┬───────────────────┘
                 │                                │
        ┌────────▼────────┐              ┌────────▼────────┐
        │   S3 Bucket     │              │   Route 53      │
        │ (Static Assets) │              │  (DNS + Health) │
        └─────────────────┘              └────────┬────────┘
                                                  │
┌─────────────────────────────────────────────────▼───────────────────┐
│                        APPLICATION LOAD BALANCER                    │
│                   (Multi-AZ, Auto-scaling, SSL)                     │
└────────────────┬────────────────────────────────┬───────────────────┘
                 │                                │
    ┌────────────▼────────────┐      ┌───────────▼───────────┐
    │   ECS Fargate Cluster   │      │   ECS Fargate Cluster │
    │      (us-east-1a)       │      │     (us-east-1b)      │
    │                         │      │                       │
    │  ┌──────────────────┐  │      │  ┌──────────────────┐ │
    │  │ API Service (×4) │  │      │  │ API Service (×4) │ │
    │  └──────────────────┘  │      │  └──────────────────┘ │
    │  ┌──────────────────┐  │      │  ┌──────────────────┐ │
    │  │ Worker Service   │  │      │  │ Worker Service   │ │
    │  └──────────────────┘  │      │  └──────────────────┘ │
    └─────────┬───────────────┘      └───────────┬───────────┘
              │                                  │
┌─────────────▼──────────────────────────────────▼───────────────────┐
│                        ELASTICACHE REDIS                            │
│                     (Multi-AZ, Cluster Mode)                        │
│               Session Store + Cache + Rate Limiting                 │
└─────────────────────────────────────────────────────────────────────┘
              │                                  │
┌─────────────▼──────────────────────────────────▼───────────────────┐
│                      RDS POSTGRESQL 15                              │
│              (Multi-AZ, Read Replicas ×2, Auto-scaling)            │
│                        Encrypted at Rest                            │
└─────────────────────────────────────────────────────────────────────┘
              │
┌─────────────▼───────────────────────────────────────────────────────┐
│                          S3 BUCKETS                                 │
│  • Vehicle Photos (Public via CloudFront)                          │
│  • Documents (Private, Pre-signed URLs)                            │
│  • Backups (Versioned, Lifecycle Policies)                         │
│  • Logs (Centralized, 90-day retention)                            │
└─────────────────────────────────────────────────────────────────────┘
              │
┌─────────────▼───────────────────────────────────────────────────────┐
│                      AWS SERVICES LAYER                             │
│  • SageMaker (ML Models)     • SES (Email)                         │
│  • Lambda (Webhooks)          • SNS/SQS (Messaging)                │
│  • Secrets Manager            • CloudWatch (Monitoring)            │
│  • WAF (Firewall)             • GuardDuty (Threat Detection)       │
└─────────────────────────────────────────────────────────────────────┘
```

### 1.2 Infrastructure as Code (Terraform)

**Directory Structure:**
```
infrastructure/
├── terraform/
│   ├── environments/
│   │   ├── production/
│   │   │   ├── main.tf
│   │   │   ├── variables.tf
│   │   │   └── terraform.tfvars
│   │   ├── staging/
│   │   └── development/
│   ├── modules/
│   │   ├── networking/
│   │   │   ├── vpc.tf
│   │   │   ├── subnets.tf
│   │   │   └── security_groups.tf
│   │   ├── compute/
│   │   │   ├── ecs.tf
│   │   │   ├── alb.tf
│   │   │   └── autoscaling.tf
│   │   ├── database/
│   │   │   ├── rds.tf
│   │   │   └── elasticache.tf
│   │   ├── storage/
│   │   │   └── s3.tf
│   │   └── monitoring/
│   │       ├── cloudwatch.tf
│   │       └── alarms.tf
│   └── backend.tf (S3 + DynamoDB for state)
```

**Example: ECS Fargate Service**
```hcl
# modules/compute/ecs.tf

resource "aws_ecs_cluster" "lotflow" {
  name = "lotflow-${var.environment}"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = {
    Environment = var.environment
    Project     = "LotFlow"
    ManagedBy   = "Terraform"
  }
}

resource "aws_ecs_task_definition" "api" {
  family                   = "lotflow-api-${var.environment}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "2048"  # 2 vCPU
  memory                   = "4096"  # 4 GB
  execution_role_arn       = aws_iam_role.ecs_execution.arn
  task_role_arn            = aws_iam_role.ecs_task.arn

  container_definitions = jsonencode([
    {
      name      = "api"
      image     = "${var.ecr_repository_url}:${var.image_tag}"
      essential = true

      portMappings = [
        {
          containerPort = 3000
          protocol      = "tcp"
        }
      ]

      environment = [
        {
          name  = "NODE_ENV"
          value = var.environment
        },
        {
          name  = "DATABASE_HOST"
          value = aws_db_instance.postgres.endpoint
        },
        {
          name  = "REDIS_HOST"
          value = aws_elasticache_cluster.redis.cache_nodes[0].address
        }
      ]

      secrets = [
        {
          name      = "DATABASE_PASSWORD"
          valueFrom = "${aws_secretsmanager_secret.db_password.arn}:password::"
        },
        {
          name      = "JWT_SECRET"
          valueFrom = "${aws_secretsmanager_secret.jwt.arn}:secret::"
        }
      ]

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = "/ecs/lotflow-api-${var.environment}"
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "api"
        }
      }

      healthCheck = {
        command     = ["CMD-SHELL", "curl -f http://localhost:3000/health || exit 1"]
        interval    = 30
        timeout     = 5
        retries     = 3
        startPeriod = 60
      }
    }
  ])
}

resource "aws_ecs_service" "api" {
  name            = "lotflow-api-${var.environment}"
  cluster         = aws_ecs_cluster.lotflow.id
  task_definition = aws_ecs_task_definition.api.arn
  desired_count   = var.api_desired_count
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.ecs_api.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = 3000
  }

  deployment_configuration {
    maximum_percent         = 200
    minimum_healthy_percent = 100
  }

  enable_execute_command = true  # For debugging

  tags = {
    Environment = var.environment
    Project     = "LotFlow"
  }
}

# Auto-scaling
resource "aws_appautoscaling_target" "api" {
  max_capacity       = 20
  min_capacity       = 2
  resource_id        = "service/${aws_ecs_cluster.lotflow.name}/${aws_ecs_service.api.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "api_cpu" {
  name               = "lotflow-api-cpu-${var.environment}"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.api.resource_id
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  service_namespace  = aws_appautoscaling_target.api.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value = 70.0
  }
}
```

**Example: RDS PostgreSQL**
```hcl
# modules/database/rds.tf

resource "aws_db_instance" "postgres" {
  identifier     = "lotflow-db-${var.environment}"
  engine         = "postgres"
  engine_version = "15.4"
  instance_class = var.db_instance_class  # db.r6g.xlarge for production

  allocated_storage     = 100
  max_allocated_storage = 1000  # Auto-scaling storage
  storage_type          = "gp3"
  storage_encrypted     = true
  kms_key_id            = aws_kms_key.rds.arn

  db_name  = "lotflow"
  username = "lotflow_admin"
  password = random_password.db_password.result

  multi_az               = var.environment == "production" ? true : false
  db_subnet_group_name   = aws_db_subnet_group.postgres.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  backup_retention_period = 30
  backup_window           = "03:00-04:00"
  maintenance_window      = "sun:04:00-sun:05:00"

  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]
  performance_insights_enabled    = true
  monitoring_interval             = 60
  monitoring_role_arn             = aws_iam_role.rds_monitoring.arn

  deletion_protection = var.environment == "production" ? true : false
  skip_final_snapshot = var.environment != "production"
  final_snapshot_identifier = var.environment == "production" ? "lotflow-db-final-${formatdate("YYYY-MM-DD-hhmm", timestamp())}" : null

  tags = {
    Environment = var.environment
    Project     = "LotFlow"
  }
}

# Read Replicas (Production only)
resource "aws_db_instance" "postgres_replica" {
  count = var.environment == "production" ? 2 : 0

  identifier             = "lotflow-db-replica-${count.index + 1}-${var.environment}"
  replicate_source_db    = aws_db_instance.postgres.identifier
  instance_class         = var.db_instance_class
  publicly_accessible    = false
  skip_final_snapshot    = true
  vpc_security_group_ids = [aws_security_group.rds.id]

  performance_insights_enabled = true

  tags = {
    Environment = var.environment
    Project     = "LotFlow"
    Role        = "ReadReplica"
  }
}
```

### 1.3 Networking

**VPC Configuration:**
```hcl
# modules/networking/vpc.tf

resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name        = "lotflow-vpc-${var.environment}"
    Environment = var.environment
  }
}

# Public Subnets (ALB, NAT Gateways)
resource "aws_subnet" "public" {
  count             = 3
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.${count.index}.0/24"
  availability_zone = data.aws_availability_zones.available.names[count.index]

  map_public_ip_on_launch = true

  tags = {
    Name        = "lotflow-public-subnet-${count.index + 1}-${var.environment}"
    Environment = var.environment
    Type        = "Public"
  }
}

# Private Subnets (ECS Tasks, RDS, ElastiCache)
resource "aws_subnet" "private" {
  count             = 3
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.${count.index + 10}.0/24"
  availability_zone = data.aws_availability_zones.available.names[count.index]

  tags = {
    Name        = "lotflow-private-subnet-${count.index + 1}-${var.environment}"
    Environment = var.environment
    Type        = "Private"
  }
}

# Internet Gateway
resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name        = "lotflow-igw-${var.environment}"
    Environment = var.environment
  }
}

# NAT Gateways (one per AZ for high availability)
resource "aws_eip" "nat" {
  count  = 3
  domain = "vpc"

  tags = {
    Name        = "lotflow-nat-eip-${count.index + 1}-${var.environment}"
    Environment = var.environment
  }
}

resource "aws_nat_gateway" "main" {
  count         = 3
  allocation_id = aws_eip.nat[count.index].id
  subnet_id     = aws_subnet.public[count.index].id

  tags = {
    Name        = "lotflow-nat-${count.index + 1}-${var.environment}"
    Environment = var.environment
  }
}
```

**Security Groups:**
```hcl
# modules/networking/security_groups.tf

# ALB Security Group
resource "aws_security_group" "alb" {
  name        = "lotflow-alb-${var.environment}"
  description = "Security group for Application Load Balancer"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "HTTPS from Internet"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTP from Internet (redirect to HTTPS)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "All outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "lotflow-alb-sg-${var.environment}"
    Environment = var.environment
  }
}

# ECS API Security Group
resource "aws_security_group" "ecs_api" {
  name        = "lotflow-ecs-api-${var.environment}"
  description = "Security group for ECS API tasks"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "Traffic from ALB"
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    description = "All outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "lotflow-ecs-api-sg-${var.environment}"
    Environment = var.environment
  }
}

# RDS Security Group
resource "aws_security_group" "rds" {
  name        = "lotflow-rds-${var.environment}"
  description = "Security group for RDS PostgreSQL"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "PostgreSQL from ECS tasks"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs_api.id]
  }

  egress {
    description = "All outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "lotflow-rds-sg-${var.environment}"
    Environment = var.environment
  }
}
```

---

## 2. CI/CD Pipeline

### 2.1 GitHub Actions Workflow

**File: `.github/workflows/deploy.yml`**

```yaml
name: Deploy to AWS

on:
  push:
    branches:
      - main        # Production
      - staging     # Staging
      - develop     # Development
  pull_request:
    branches:
      - main
      - staging

env:
  AWS_REGION: us-east-1
  ECR_REPOSITORY: lotflow-api

jobs:
  # Job 1: Run Tests
  test:
    name: Run Tests
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run linter
        run: npm run lint

      - name: Run unit tests
        run: npm run test:unit

      - name: Run integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/lotflow_test
          REDIS_URL: redis://localhost:6379

      - name: Upload test coverage
        uses: codecov/codecov-action@v3
        with:
          file: ./coverage/lcov.info
          fail_ci_if_error: true

  # Job 2: Security Scanning
  security:
    name: Security Scan
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          scan-ref: '.'
          format: 'sarif'
          output: 'trivy-results.sarif'

      - name: Upload Trivy results to GitHub Security
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: 'trivy-results.sarif'

      - name: Run npm audit
        run: npm audit --audit-level=high

      - name: Check for secrets
        uses: trufflesecurity/trufflehog@main
        with:
          path: ./
          base: ${{ github.event.repository.default_branch }}
          head: HEAD

  # Job 3: Build and Push Docker Image
  build:
    name: Build and Push Docker Image
    runs-on: ubuntu-latest
    needs: [test, security]
    if: github.event_name == 'push'

    outputs:
      image-tag: ${{ steps.meta.outputs.tags }}

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v2

      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ steps.login-ecr.outputs.registry }}/${{ env.ECR_REPOSITORY }}
          tags: |
            type=ref,event=branch
            type=sha,prefix={{branch}}-
            type=semver,pattern={{version}}

      - name: Build and push Docker image
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          build-args: |
            NODE_ENV=production
            BUILD_DATE=${{ github.event.head_commit.timestamp }}
            GIT_COMMIT=${{ github.sha }}

  # Job 4: Deploy to Environment
  deploy:
    name: Deploy to ${{ github.ref_name }}
    runs-on: ubuntu-latest
    needs: build
    if: github.event_name == 'push'

    environment:
      name: ${{ github.ref_name }}
      url: ${{ steps.deploy.outputs.url }}

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Determine environment
        id: env
        run: |
          if [[ "${{ github.ref_name }}" == "main" ]]; then
            echo "environment=production" >> $GITHUB_OUTPUT
            echo "cluster=lotflow-production" >> $GITHUB_OUTPUT
          elif [[ "${{ github.ref_name }}" == "staging" ]]; then
            echo "environment=staging" >> $GITHUB_OUTPUT
            echo "cluster=lotflow-staging" >> $GITHUB_OUTPUT
          else
            echo "environment=development" >> $GITHUB_OUTPUT
            echo "cluster=lotflow-development" >> $GITHUB_OUTPUT
          fi

      - name: Download task definition
        run: |
          aws ecs describe-task-definition \
            --task-definition lotflow-api-${{ steps.env.outputs.environment }} \
            --query taskDefinition > task-definition.json

      - name: Fill in new image ID
        id: task-def
        uses: aws-actions/amazon-ecs-render-task-definition@v1
        with:
          task-definition: task-definition.json
          container-name: api
          image: ${{ needs.build.outputs.image-tag }}

      - name: Deploy to ECS
        id: deploy
        uses: aws-actions/amazon-ecs-deploy-task-definition@v1
        with:
          task-definition: ${{ steps.task-def.outputs.task-definition }}
          service: lotflow-api-${{ steps.env.outputs.environment }}
          cluster: ${{ steps.env.outputs.cluster }}
          wait-for-service-stability: true

      - name: Run database migrations
        run: |
          aws ecs run-task \
            --cluster ${{ steps.env.outputs.cluster }} \
            --task-definition lotflow-migration-${{ steps.env.outputs.environment }} \
            --launch-type FARGATE \
            --network-configuration "awsvpcConfiguration={subnets=[${{ secrets.PRIVATE_SUBNETS }}],securityGroups=[${{ secrets.ECS_SECURITY_GROUP }}]}"

      - name: Warm up cache
        run: |
          curl -X POST https://api.${{ steps.env.outputs.environment }}.lotflow.com/admin/cache/warmup \
            -H "Authorization: Bearer ${{ secrets.ADMIN_TOKEN }}"

      - name: Run smoke tests
        run: |
          npm run test:smoke -- --env=${{ steps.env.outputs.environment }}

      - name: Notify deployment
        uses: slackapi/slack-github-action@v1
        with:
          channel-id: 'deployments'
          slack-message: |
            ✅ Deployment to ${{ steps.env.outputs.environment }} succeeded!
            Commit: ${{ github.event.head_commit.message }}
            Author: ${{ github.actor }}
            Image: ${{ needs.build.outputs.image-tag }}
        env:
          SLACK_BOT_TOKEN: ${{ secrets.SLACK_BOT_TOKEN }}

  # Job 5: Rollback on Failure
  rollback:
    name: Rollback on Failure
    runs-on: ubuntu-latest
    needs: deploy
    if: failure()

    steps:
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Rollback ECS service
        run: |
          aws ecs update-service \
            --cluster lotflow-${{ github.ref_name }} \
            --service lotflow-api-${{ github.ref_name }} \
            --force-new-deployment \
            --task-definition $(aws ecs describe-services \
              --cluster lotflow-${{ github.ref_name }} \
              --services lotflow-api-${{ github.ref_name }} \
              --query 'services[0].deployments[?status==`PRIMARY`].taskDefinition' \
              --output text | sed 's/:.*/:previous/')

      - name: Notify rollback
        uses: slackapi/slack-github-action@v1
        with:
          channel-id: 'incidents'
          slack-message: |
            🚨 Deployment to ${{ github.ref_name }} FAILED and was rolled back!
            Commit: ${{ github.event.head_commit.message }}
            Author: ${{ github.actor }}
        env:
          SLACK_BOT_TOKEN: ${{ secrets.SLACK_BOT_TOKEN }}
```

### 2.2 Dockerfile (Multi-Stage Build)

```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (including dev dependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Prune dev dependencies
RUN npm prune --production

# Stage 2: Production
FROM node:20-alpine

# Install dumb-init (proper signal handling)
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Set working directory
WORKDIR /app

# Copy built application from builder stage
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/package*.json ./

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start application
CMD ["node", "dist/server/index.js"]
```

---

## 3. Environment Strategy

### 3.1 Environment Definitions

| Environment | Purpose | Branch | URL | Infrastructure |
|-------------|---------|--------|-----|----------------|
| **Development** | Feature development, automated testing | `develop` | `dev.lotflow.com` | Minimal (1 ECS task, t3.medium RDS) |
| **Staging** | Pre-production testing, QA validation | `staging` | `staging.lotflow.com` | Production-like (2 ECS tasks, db.r6g.large) |
| **Production** | Live customer environment | `main` | `app.lotflow.com` | Full HA (4+ ECS tasks, Multi-AZ RDS) |

### 3.2 Environment Variables

**Managed via AWS Secrets Manager + Parameter Store:**

```bash
# Secrets (sensitive, encrypted)
/lotflow/production/database/password
/lotflow/production/jwt/secret
/lotflow/production/openai/api-key
/lotflow/production/stripe/secret-key
/lotflow/production/docusign/api-key

# Parameters (non-sensitive, versioned)
/lotflow/production/database/host
/lotflow/production/database/port
/lotflow/production/database/name
/lotflow/production/redis/host
/lotflow/production/api/url
/lotflow/production/frontend/url
```

**Accessing in Code:**
```javascript
// server/config/secrets.ts
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManagerClient({ region: 'us-east-1' });

export async function getSecret(secretName: string): Promise<string> {
  const command = new GetSecretValueCommand({ SecretId: secretName });
  const response = await client.send(command);
  return response.SecretString!;
}

// Usage
const dbPassword = await getSecret('/lotflow/production/database/password');
```

---

## 4. Monitoring & Observability

### 4.1 Metrics Dashboard (CloudWatch)

**Custom Metrics to Track:**

```javascript
// server/utils/metrics.ts
import { CloudWatchClient, PutMetricDataCommand } from '@aws-sdk/client-cloudwatch';

const cloudwatch = new CloudWatchClient({ region: 'us-east-1' });

export async function recordMetric(
  name: string,
  value: number,
  unit: string = 'Count',
  dimensions: Record<string, string> = {}
) {
  const params = {
    Namespace: 'LotFlow',
    MetricData: [
      {
        MetricName: name,
        Value: value,
        Unit: unit,
        Timestamp: new Date(),
        Dimensions: Object.entries(dimensions).map(([Name, Value]) => ({ Name, Value }))
      }
    ]
  };

  await cloudwatch.send(new PutMetricDataCommand(params));
}

// Usage examples
await recordMetric('VehicleAdded', 1, 'Count', { DealershipId: '123' });
await recordMetric('DealCreated', 1, 'Count', { DealershipId: '123' });
await recordMetric('APILatency', 250, 'Milliseconds', { Endpoint: '/api/vehicles' });
await recordMetric('CreditCheckDuration', 2800, 'Milliseconds');
```

**CloudWatch Dashboard Configuration:**
```json
{
  "widgets": [
    {
      "type": "metric",
      "properties": {
        "title": "API Request Rate",
        "metrics": [
          ["AWS/ApplicationELB", "RequestCount", { "stat": "Sum", "period": 60 }]
        ],
        "period": 300,
        "stat": "Sum",
        "region": "us-east-1",
        "yAxis": {
          "left": { "label": "Requests" }
        }
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "API Error Rate",
        "metrics": [
          ["AWS/ApplicationELB", "HTTPCode_Target_5XX_Count", { "stat": "Sum", "period": 60, "color": "#d62728" }],
          [".", "HTTPCode_Target_4XX_Count", { "stat": "Sum", "period": 60, "color": "#ff7f0e" }]
        ]
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "Database Connections",
        "metrics": [
          ["AWS/RDS", "DatabaseConnections", { "stat": "Average" }]
        ]
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "ECS CPU Utilization",
        "metrics": [
          ["AWS/ECS", "CPUUtilization", { "stat": "Average" }]
        ]
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "Business Metrics",
        "metrics": [
          ["LotFlow", "VehicleAdded", { "stat": "Sum", "period": 3600 }],
          [".", "DealCreated", { "stat": "Sum", "period": 3600 }],
          [".", "LeadCaptured", { "stat": "Sum", "period": 3600 }]
        ]
      }
    }
  ]
}
```

### 4.2 Logging (Structured Logs)

**Winston Logger Configuration:**
```javascript
// server/utils/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'lotflow-api',
    environment: process.env.NODE_ENV,
    version: process.env.GIT_COMMIT
  },
  transports: [
    // Console for local development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    // CloudWatch Logs for production
    new winston.transports.Stream({
      stream: process.stdout // ECS Fargate captures stdout/stderr
    })
  ]
});

// Usage
logger.info('Vehicle added', {
  vehicleId: 'abc-123',
  dealershipId: 'xyz-789',
  vin: '1HGBH41JXMN109186',
  make: 'Toyota',
  model: 'Camry'
});

logger.error('Database query failed', {
  error: error.message,
  stack: error.stack,
  query: 'SELECT * FROM vehicles',
  duration: 5000
});

export default logger;
```

**Log Insights Queries:**
```
# Find all errors in the past hour
fields @timestamp, @message, error.message, error.stack
| filter level = "error"
| sort @timestamp desc
| limit 100

# Average API response time by endpoint
fields endpoint, duration
| stats avg(duration) as avg_duration by endpoint
| sort avg_duration desc

# Top 10 slowest database queries
fields query, duration
| filter query_type = "database"
| sort duration desc
| limit 10

# Count of vehicles added per dealership
fields dealershipId
| filter message = "Vehicle added"
| stats count() as vehicle_count by dealershipId
| sort vehicle_count desc
```

### 4.3 Distributed Tracing (AWS X-Ray)

```javascript
// server/middleware/xray.ts
import AWSXRay from 'aws-xray-sdk-core';
import AWS from 'aws-sdk';

// Instrument AWS SDK
AWSXRay.captureAWS(AWS);

// Instrument HTTP requests
AWSXRay.captureHTTPsGlobal(require('http'));
AWSXRay.captureHTTPsGlobal(require('https'));

// Express middleware
import express from 'express';
const app = express();

app.use(AWSXRay.express.openSegment('LotFlow-API'));

app.get('/api/vehicles/:id', async (req, res) => {
  const segment = AWSXRay.getSegment();

  // Subsegment for database query
  const dbSegment = segment.addNewSubsegment('Database-GetVehicle');
  try {
    const vehicle = await db.query('SELECT * FROM vehicles WHERE id = $1', [req.params.id]);
    dbSegment.close();

    // Subsegment for external API call
    const apiSegment = segment.addNewSubsegment('VIN-Decode-API');
    const vinData = await fetch(`https://api.vindecoder.com/vin/${vehicle.vin}`);
    apiSegment.close();

    res.json(vehicle);
  } catch (error) {
    dbSegment.addError(error);
    dbSegment.close();
    throw error;
  }
});

app.use(AWSXRay.express.closeSegment());
```

### 4.4 Alerting (CloudWatch Alarms + SNS)

**Critical Alarms:**
```hcl
# High error rate
resource "aws_cloudwatch_metric_alarm" "high_error_rate" {
  alarm_name          = "lotflow-high-error-rate-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = 300
  statistic           = "Sum"
  threshold           = 50  # 50 errors in 5 minutes
  alarm_description   = "API is returning too many 5xx errors"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    LoadBalancer = aws_lb.main.arn_suffix
  }
}

# High database CPU
resource "aws_cloudwatch_metric_alarm" "high_db_cpu" {
  alarm_name          = "lotflow-high-db-cpu-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Average"
  threshold           = 80  # 80% CPU
  alarm_description   = "Database CPU is high"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.postgres.id
  }
}

# Low disk space
resource "aws_cloudwatch_metric_alarm" "low_disk_space" {
  alarm_name          = "lotflow-low-disk-space-${var.environment}"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = 1
  metric_name         = "FreeStorageSpace"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Average"
  threshold           = 10737418240  # 10 GB
  alarm_description   = "RDS free storage is low"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.postgres.id
  }
}

# SNS Topic for alerts
resource "aws_sns_topic" "alerts" {
  name = "lotflow-alerts-${var.environment}"
}

# PagerDuty integration
resource "aws_sns_topic_subscription" "pagerduty" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "https"
  endpoint  = var.pagerduty_endpoint
}

# Slack integration
resource "aws_sns_topic_subscription" "slack" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "lambda"
  endpoint  = aws_lambda_function.slack_notifier.arn
}
```

---

## 5. Security & Compliance

### 5.1 Security Layers

**1. Network Security:**
- WAF (Web Application Firewall) in front of ALB
- DDoS protection via AWS Shield Standard
- VPC with private subnets for all backend resources
- Security groups with least-privilege rules
- No public IPs on ECS tasks or databases

**2. Application Security:**
- HTTPS only (TLS 1.2+)
- JWT authentication with short expiration
- Role-based access control (RBAC)
- Rate limiting (Redis + Nginx)
- Input validation on all endpoints
- OWASP Top 10 protection

**3. Data Security:**
- Encryption at rest (RDS, S3, EBS)
- Encryption in transit (TLS)
- Database row-level security (RLS)
- Audit logging of all sensitive operations
- PII data masking in logs

**4. Secrets Management:**
- AWS Secrets Manager for credentials
- Automatic rotation every 90 days
- No secrets in code or environment variables
- Secrets Manager VPC endpoint (no internet access)

### 5.2 WAF Rules

```hcl
# modules/security/waf.tf

resource "aws_wafv2_web_acl" "main" {
  name  = "lotflow-waf-${var.environment}"
  scope = "REGIONAL"

  default_action {
    allow {}
  }

  # Rule 1: Rate limiting (100 req/5min per IP)
  rule {
    name     = "RateLimitRule"
    priority = 1

    action {
      block {
        custom_response {
          response_code = 429
        }
      }
    }

    statement {
      rate_based_statement {
        limit              = 100
        aggregate_key_type = "IP"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "RateLimitRule"
      sampled_requests_enabled   = true
    }
  }

  # Rule 2: Block SQL injection
  rule {
    name     = "SQLInjectionRule"
    priority = 2

    action {
      block {}
    }

    statement {
      sqli_match_statement {
        field_to_match {
          body {
            oversize_handling = "CONTINUE"
          }
        }
        text_transformation {
          priority = 1
          type     = "URL_DECODE"
        }
        text_transformation {
          priority = 2
          type     = "HTML_ENTITY_DECODE"
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "SQLInjectionRule"
      sampled_requests_enabled   = true
    }
  }

  # Rule 3: Block XSS
  rule {
    name     = "XSSRule"
    priority = 3

    action {
      block {}
    }

    statement {
      xss_match_statement {
        field_to_match {
          body {
            oversize_handling = "CONTINUE"
          }
        }
        text_transformation {
          priority = 1
          type     = "URL_DECODE"
        }
        text_transformation {
          priority = 2
          type     = "HTML_ENTITY_DECODE"
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "XSSRule"
      sampled_requests_enabled   = true
    }
  }

  # Rule 4: Geo-blocking (block countries if needed)
  rule {
    name     = "GeoBlockRule"
    priority = 4

    action {
      block {}
    }

    statement {
      geo_match_statement {
        country_codes = ["CN", "RU", "KP"]  # Block China, Russia, North Korea
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "GeoBlockRule"
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "LotFlowWAF"
    sampled_requests_enabled   = true
  }
}

# Associate WAF with ALB
resource "aws_wafv2_web_acl_association" "main" {
  resource_arn = aws_lb.main.arn
  web_acl_arn  = aws_wafv2_web_acl.main.arn
}
```

### 5.3 Compliance Checklist

**SOC 2 Type II Requirements:**

| Control | Implementation | Status |
|---------|----------------|--------|
| Access Control | RBAC with JWT, MFA for admins | ✅ Implemented |
| Encryption at Rest | RDS, S3, EBS encrypted with KMS | ✅ Implemented |
| Encryption in Transit | TLS 1.2+ on all endpoints | ✅ Implemented |
| Audit Logging | CloudTrail, application logs | ✅ Implemented |
| Backup & Recovery | Automated daily backups, 30-day retention | ✅ Implemented |
| Change Management | GitHub PR reviews, staging environment | ✅ Implemented |
| Monitoring | CloudWatch alarms, PagerDuty alerts | ✅ Implemented |
| Incident Response | Documented runbooks, on-call rotation | ⏳ In Progress |
| Vendor Management | Security questionnaires for all vendors | ⏳ Pending |
| Penetration Testing | Annual 3rd-party pen test | ⏳ Scheduled |

**GDPR Compliance:**
- Data residency: US customers in us-east-1, EU customers in eu-west-1
- Right to erasure: `/api/customers/:id/gdpr/delete` endpoint
- Data portability: `/api/customers/:id/export` (JSON download)
- Consent management: Explicit opt-in for marketing emails
- DPO contact: privacy@lotflow.com

---

## 6. Disaster Recovery & Backup

### 6.1 Backup Strategy

**RDS Automated Backups:**
- Daily automated snapshots at 3 AM UTC
- 30-day retention period
- Transaction logs backed up every 5 minutes
- Point-in-time recovery (PITR) to any second within retention window

**Manual Snapshots:**
- Pre-deployment snapshot (before major releases)
- Retained indefinitely until manually deleted

**S3 Versioning:**
- Enabled on all buckets
- Lifecycle policy: Delete old versions after 90 days
- Cross-region replication to us-west-2 (for disaster recovery)

### 6.2 Disaster Recovery Plan

**Recovery Time Objective (RTO):** 4 hours
**Recovery Point Objective (RPO):** 5 minutes

**DR Scenario 1: Single AZ Failure**
- **Impact:** Degraded performance, no downtime
- **Response:** Automatic (Multi-AZ RDS + ECS tasks in multiple AZs)
- **RTO:** 0 minutes
- **RPO:** 0 minutes

**DR Scenario 2: Regional Failure (us-east-1 outage)**
- **Impact:** Complete outage
- **Response:**
  1. Promote RDS read replica in us-west-2 to master (5 min)
  2. Update Route 53 DNS to point to us-west-2 ALB (5 min)
  3. Scale up ECS tasks in us-west-2 (10 min)
  4. Verify functionality (30 min)
- **RTO:** 1 hour
- **RPO:** 5 minutes

**DR Scenario 3: Database Corruption**
- **Impact:** Data integrity issues
- **Response:**
  1. Identify corruption timestamp (15 min)
  2. Restore RDS from PITR to 5 minutes before corruption (30 min)
  3. Validate data integrity (30 min)
  4. Update application to point to restored DB (5 min)
- **RTO:** 1.5 hours
- **RPO:** 5 minutes

### 6.3 DR Testing

**Quarterly DR Drill:**
```bash
# 1. Take snapshot of production DB
aws rds create-db-snapshot \
  --db-instance-identifier lotflow-db-production \
  --db-snapshot-identifier lotflow-dr-test-$(date +%Y%m%d)

# 2. Restore snapshot to test instance
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier lotflow-db-dr-test \
  --db-snapshot-identifier lotflow-dr-test-$(date +%Y%m%d)

# 3. Run smoke tests against DR instance
npm run test:smoke -- --db-host=lotflow-db-dr-test.xxxx.us-east-1.rds.amazonaws.com

# 4. Verify RTO/RPO metrics

# 5. Clean up test resources
aws rds delete-db-instance \
  --db-instance-identifier lotflow-db-dr-test \
  --skip-final-snapshot
```

---

## 7. Scaling Strategy

### 7.1 Horizontal Scaling (ECS Auto-scaling)

**CPU-based scaling:**
- Target: 70% CPU utilization
- Min tasks: 2
- Max tasks: 20
- Scale out: Add 2 tasks when CPU > 70% for 2 minutes
- Scale in: Remove 1 task when CPU < 40% for 5 minutes

**Request-based scaling:**
- Target: 1000 requests per task per minute
- Scale out when: Total requests / current tasks > 1000

**Scheduled scaling (anticipate traffic patterns):**
```hcl
resource "aws_appautoscaling_scheduled_action" "scale_up_morning" {
  name               = "scale-up-morning"
  service_namespace  = "ecs"
  resource_id        = "service/lotflow-production/lotflow-api-production"
  scalable_dimension = "ecs:service:DesiredCount"
  schedule           = "cron(0 8 * * MON-FRI *)"  # 8 AM weekdays

  scalable_target_action {
    min_capacity = 8
    max_capacity = 20
  }
}

resource "aws_appautoscaling_scheduled_action" "scale_down_evening" {
  name               = "scale-down-evening"
  service_namespace  = "ecs"
  resource_id        = "service/lotflow-production/lotflow-api-production"
  scalable_dimension = "ecs:service:DesiredCount"
  schedule           = "cron(0 18 * * MON-FRI *)"  # 6 PM weekdays

  scalable_target_action {
    min_capacity = 2
    max_capacity = 10
  }
}
```

### 7.2 Vertical Scaling (Database)

**Read Scaling (Read Replicas):**
- 2 read replicas in production
- Application uses read replicas for:
  - Analytics queries
  - Reporting dashboards
  - Search functionality
  - Customer 360 views

```javascript
// server/db/connection.ts
import { Pool } from 'pg';

// Primary DB (read/write)
export const primaryDb = new Pool({
  host: process.env.DB_PRIMARY_HOST,
  database: 'lotflow',
  max: 20,
  idleTimeoutMillis: 30000
});

// Read replicas (read-only)
const replicaHosts = [
  process.env.DB_REPLICA_1_HOST,
  process.env.DB_REPLICA_2_HOST
];

let currentReplicaIndex = 0;

export function getReadDb(): Pool {
  // Round-robin across replicas
  const host = replicaHosts[currentReplicaIndex];
  currentReplicaIndex = (currentReplicaIndex + 1) % replicaHosts.length;

  return new Pool({
    host,
    database: 'lotflow',
    max: 20,
    idleTimeoutMillis: 30000
  });
}

// Usage
const writeResult = await primaryDb.query('INSERT INTO vehicles ...');
const readResult = await getReadDb().query('SELECT * FROM vehicles ...');
```

**Storage Auto-Scaling:**
- Enabled on RDS (max 1 TB)
- Scales up when < 10% free space
- Scales in 10% increments

### 7.3 Caching Strategy

**Multi-Level Caching:**

**Level 1: Application Cache (In-Memory)**
```javascript
// server/cache/memory.ts
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 300 }); // 5 minute TTL

export function get(key: string): any | undefined {
  return cache.get(key);
}

export function set(key: string, value: any, ttl: number = 300): void {
  cache.set(key, value, ttl);
}

// Usage
const vehicle = cache.get(`vehicle:${id}`);
if (!vehicle) {
  const vehicle = await db.query('SELECT * FROM vehicles WHERE id = $1', [id]);
  cache.set(`vehicle:${id}`, vehicle, 600); // 10 min cache
}
```

**Level 2: Redis Cache (Distributed)**
```javascript
// server/cache/redis.ts
import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: 6379,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true
});

export async function get(key: string): Promise<any | null> {
  const value = await redis.get(key);
  return value ? JSON.parse(value) : null;
}

export async function set(key: string, value: any, ttl: number = 300): Promise<void> {
  await redis.setex(key, ttl, JSON.stringify(value));
}

export async function del(key: string): Promise<void> {
  await redis.del(key);
}

// Cache invalidation
export async function invalidatePattern(pattern: string): Promise<void> {
  const keys = await redis.keys(pattern);
  if (keys.length > 0) {
    await redis.del(...keys);
  }
}

// Usage
await redis.set(`vehicle:${id}`, vehicle, 3600); // 1 hour
await redis.invalidatePattern('vehicle:*'); // Clear all vehicle cache
```

**Level 3: CDN Cache (CloudFront)**
- Static assets: 1 year TTL
- API responses (GET only): 5 minute TTL
- Cache invalidation on deploy

---

## 8. Cost Optimization

### 8.1 Monthly Cost Breakdown (Production at 100 Customers)

| Service | Configuration | Monthly Cost |
|---------|---------------|--------------|
| **ECS Fargate** | 4 tasks × 2 vCPU × 4 GB (24/7) | $350 |
| **RDS PostgreSQL** | db.r6g.xlarge (Multi-AZ) | $520 |
| **RDS Read Replicas** | 2 × db.r6g.large | $480 |
| **ElastiCache Redis** | cache.r6g.large (Multi-AZ) | $280 |
| **Application Load Balancer** | 1 ALB + 100M requests | $40 |
| **S3 Storage** | 500 GB (photos + docs) | $12 |
| **CloudFront** | 1 TB data transfer | $85 |
| **Secrets Manager** | 20 secrets | $8 |
| **CloudWatch Logs** | 50 GB ingestion + 30 day retention | $35 |
| **Route 53** | 1 hosted zone | $1 |
| **WAF** | 1 Web ACL + 4 rules | $10 |
| **Data Transfer** | 200 GB out | $18 |
| **Backup Storage** | 1 TB RDS snapshots | $95 |
| **SageMaker** | 2 endpoints (ML models) | $180 |
| **Lambda** | 1M invocations (webhooks) | $2 |
| **SNS/SQS** | 10M messages | $1 |
| **TOTAL** | | **~$2,117/month** |

**Cost per Customer:** $21.17/month
**Gross Margin:** 95%+ (if charging $79-499/month)

### 8.2 Cost Optimization Strategies

**1. Reserved Instances (40% savings):**
```bash
# Purchase 1-year reserved instances for baseline capacity
aws rds purchase-reserved-db-instances-offering \
  --reserved-db-instances-offering-id xxx \
  --db-instance-count 1

# Savings: $520 → $312/month on primary RDS
```

**2. Savings Plans (ECS Fargate):**
- Commit to $200/month for 1 year
- Saves 20% on Fargate costs
- Automatically applied to all Fargate usage

**3. S3 Intelligent-Tiering:**
```hcl
resource "aws_s3_bucket_lifecycle_configuration" "photos" {
  bucket = aws_s3_bucket.vehicle_photos.id

  rule {
    id     = "intelligent-tiering"
    status = "Enabled"

    transition {
      days          = 0
      storage_class = "INTELLIGENT_TIERING"
    }
  }

  rule {
    id     = "delete-old-thumbnails"
    status = "Enabled"

    filter {
      prefix = "thumbnails/"
    }

    expiration {
      days = 90  # Delete thumbnails after 90 days
    }
  }
}
```

**4. Spot Instances for Non-Critical Workloads:**
```hcl
# Run batch jobs on Spot instances (70% cheaper)
resource "aws_ecs_task_definition" "batch_job" {
  family                   = "lotflow-batch-job"
  requires_compatibilities = ["FARGATE_SPOT"]
  # ... rest of config
}
```

**5. Auto-Scaling Aggressively:**
- Scale down to min capacity during nights/weekends
- Estimated savings: $100/month

---

## 9. Incident Response

### 9.1 On-Call Rotation

**PagerDuty Schedule:**
- Primary on-call: Senior Engineer (rotates weekly)
- Secondary on-call: DevOps Engineer
- Escalation: CTO (after 15 minutes)

**Severity Levels:**

| Severity | Description | Response Time | Escalation |
|----------|-------------|---------------|------------|
| **P0 - Critical** | Complete outage, data loss | 15 minutes | Immediate |
| **P1 - High** | Partial outage, degraded performance | 1 hour | After 30 min |
| **P2 - Medium** | Minor issues, workarounds available | 4 hours | After 2 hours |
| **P3 - Low** | Cosmetic issues, feature requests | Next business day | None |

### 9.2 Incident Response Playbook

**Step 1: Acknowledge (< 5 minutes)**
```bash
# 1. Acknowledge PagerDuty alert
# 2. Check status page
curl https://status.lotflow.com/api/incidents

# 3. Check CloudWatch dashboard
open https://console.aws.amazon.com/cloudwatch/home#dashboards:name=LotFlow-Production

# 4. Post in #incidents Slack channel
/slack post "#incidents" "🚨 P0 incident: Database connection errors. Investigating."
```

**Step 2: Investigate (< 15 minutes)**
```bash
# 1. Check recent deployments
git log --oneline -10

# 2. Check ECS task health
aws ecs describe-services \
  --cluster lotflow-production \
  --services lotflow-api-production

# 3. Check database metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/RDS \
  --metric-name DatabaseConnections \
  --dimensions Name=DBInstanceIdentifier,Value=lotflow-db-production \
  --start-time $(date -u -d '30 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 60 \
  --statistics Average

# 4. Check application logs
aws logs tail /ecs/lotflow-api-production --follow --since 30m
```

**Step 3: Mitigate (< 30 minutes)**
```bash
# Option 1: Rollback deployment
gh workflow run rollback.yml --ref main

# Option 2: Scale up resources
aws ecs update-service \
  --cluster lotflow-production \
  --service lotflow-api-production \
  --desired-count 10

# Option 3: Failover to DR region
./scripts/failover-to-us-west-2.sh
```

**Step 4: Communicate**
```bash
# Update status page
curl -X POST https://api.statuspage.io/v1/incidents \
  -H "Authorization: Bearer $STATUSPAGE_API_KEY" \
  -d '{"name":"Database Connection Issues","status":"investigating"}'

# Send customer email
./scripts/send-incident-email.sh

# Update Slack
/slack post "#incidents" "✅ Mitigation deployed. Monitoring for 15 minutes."
```

**Step 5: Resolve & Postmortem**
```bash
# Mark incident as resolved
curl -X PATCH https://api.statuspage.io/v1/incidents/$INCIDENT_ID \
  -H "Authorization: Bearer $STATUSPAGE_API_KEY" \
  -d '{"status":"resolved"}'

# Schedule postmortem (within 48 hours)
# Template: LOTFLOW/runbooks/postmortem-template.md
```

### 9.3 Postmortem Template

```markdown
# Postmortem: [Incident Title]

**Date:** 2025-01-24
**Duration:** 45 minutes (3:15 PM - 4:00 PM UTC)
**Severity:** P1
**Impact:** 30% of API requests returning 503 errors
**Root Cause:** Database connection pool exhaustion

## Timeline

| Time | Event |
|------|-------|
| 3:15 PM | PagerDuty alert triggered: High error rate |
| 3:18 PM | On-call engineer acknowledged alert |
| 3:22 PM | Identified database connection pool at max capacity (100/100) |
| 3:25 PM | Increased pool size to 200 via config change |
| 3:30 PM | Deployed fix to production |
| 3:35 PM | Error rate returned to normal |
| 4:00 PM | Incident marked as resolved |

## Root Cause Analysis

The database connection pool was configured with a maximum of 100 connections. During a traffic spike (3x normal load), all connections were exhausted, causing new requests to fail with "ECONNREFUSED" errors.

## What Went Well

- Fast detection (< 3 minutes)
- Clear runbook for connection pool issues
- Rollback plan was ready (not needed)

## What Went Wrong

- No alerting on connection pool utilization
- Connection pool size was not load-tested
- No automatic scaling of connection pool

## Action Items

| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| Add CloudWatch alarm for connection pool > 80% | DevOps | 2025-01-25 | ✅ Done |
| Implement dynamic connection pool sizing | Backend | 2025-01-28 | 🔄 In Progress |
| Add load testing for 10x traffic | QA | 2025-02-01 | ⏳ Pending |
| Update runbook with connection pool procedures | DevOps | 2025-01-25 | ✅ Done |

## Lessons Learned

1. Always monitor resource limits (connections, memory, file descriptors)
2. Load test at 10x expected capacity, not 2x
3. Implement graceful degradation (e.g., queue requests instead of failing)
```

---

## 10. Runbooks & Procedures

### 10.1 Common Runbooks

#### Runbook 1: Database Connection Pool Exhausted

**Symptoms:**
- API returns 503 errors
- CloudWatch logs show "ECONNREFUSED" or "too many clients"
- Database metric `DatabaseConnections` at max

**Diagnosis:**
```bash
# Check current connection count
psql -h lotflow-db-production.xxxx.us-east-1.rds.amazonaws.com -U lotflow_admin -d lotflow -c "
  SELECT count(*) as total_connections,
         state,
         application_name
  FROM pg_stat_activity
  GROUP BY state, application_name
  ORDER BY total_connections DESC;
"

# Check max connections limit
psql -c "SHOW max_connections;"
```

**Resolution:**
```bash
# Quick fix: Increase connection pool size
# Edit server/db/connection.ts
max: 20 → max: 50

# Deploy immediately
git commit -am "Increase DB connection pool to 50"
git push origin main

# Long-term fix: Optimize queries to hold connections for less time
# Add connection timeout
idleTimeoutMillis: 30000  # 30 seconds
```

#### Runbook 2: High Memory Usage (OOM)

**Symptoms:**
- ECS tasks restarting frequently
- CloudWatch logs show "JavaScript heap out of memory"
- Metric `MemoryUtilization` > 90%

**Diagnosis:**
```bash
# Check task memory usage
aws ecs describe-tasks \
  --cluster lotflow-production \
  --tasks $(aws ecs list-tasks --cluster lotflow-production --service-name lotflow-api-production --query 'taskArns[0]' --output text)

# Generate heap dump (if task is still running)
aws ecs execute-command \
  --cluster lotflow-production \
  --task $TASK_ARN \
  --container api \
  --interactive \
  --command "/bin/sh"

# Inside container
kill -USR2 $PID  # Trigger heap dump
```

**Resolution:**
```bash
# Quick fix: Increase task memory
# Edit terraform/environments/production/variables.tf
task_memory = "4096" → task_memory = "8192"

terraform apply

# Long-term fix: Find memory leak
npm install -g node-memwatch
# Add to code
const memwatch = require('node-memwatch');
memwatch.on('leak', (info) => {
  console.error('Memory leak detected:', info);
});
```

#### Runbook 3: Slow Database Queries

**Symptoms:**
- API response times > 2 seconds
- CloudWatch logs show slow query warnings
- Metric `ReadLatency` or `WriteLatency` high

**Diagnosis:**
```bash
# Enable slow query log (if not enabled)
aws rds modify-db-parameter-group \
  --db-parameter-group-name lotflow-production \
  --parameters "ParameterName=log_min_duration_statement,ParameterValue=1000"

# Check slow queries
psql -c "
  SELECT query, mean_exec_time, calls
  FROM pg_stat_statements
  ORDER BY mean_exec_time DESC
  LIMIT 10;
"

# Check missing indexes
psql -c "
  SELECT schemaname, tablename, attname, n_distinct, correlation
  FROM pg_stats
  WHERE schemaname = 'public'
    AND n_distinct > 100
    AND correlation < 0.1
  ORDER BY n_distinct DESC;
"
```

**Resolution:**
```sql
-- Add missing index
CREATE INDEX CONCURRENTLY idx_vehicles_dealership_status
  ON lf_vehicles(dealership_id, status)
  WHERE deleted_at IS NULL;

-- Analyze table
ANALYZE lf_vehicles;

-- If query still slow, add covering index
CREATE INDEX CONCURRENTLY idx_vehicles_search
  ON lf_vehicles(dealership_id, status, year, make, model)
  INCLUDE (price_asking, mileage);
```

---

## Conclusion

This infrastructure is designed for:
1. **99.99% Uptime** (52 minutes downtime per year)
2. **Auto-Scaling** (handle 10x traffic spikes)
3. **Security-First** (SOC 2, GDPR compliant)
4. **Cost-Optimized** ($21/customer/month)
5. **Observable** (metrics, logs, traces, alerts)

**Next Steps:**
1. Provision infrastructure via Terraform
2. Set up CI/CD pipeline in GitHub Actions
3. Configure monitoring dashboards
4. Schedule DR drills quarterly
5. Complete SOC 2 audit

---

**Document Version:** 1.0
**Last Updated:** 2025-01-24
**Author:** LotFlow DevOps Team

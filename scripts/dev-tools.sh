#!/bin/bash

# LegalFlo Development Tools
# Utility scripts for common development tasks

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Helper functions
print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

# ============================================================================
# COMMAND: setup
# Install dependencies and prepare development environment
# ============================================================================
cmd_setup() {
    print_header "Setting up development environment"

    print_info "Installing root dependencies..."
    cd "$PROJECT_ROOT"
    npm install

    print_info "Installing client dependencies..."
    cd "$PROJECT_ROOT/client"
    npm install

    print_info "Checking TypeScript configuration..."
    npx tsc --noEmit || print_warning "TypeScript errors found (check output above)"

    print_success "Development environment ready!"
    echo ""
    print_info "Next steps:"
    echo "  - Run 'npm run dev' to start development server"
    echo "  - Run './scripts/dev-tools.sh test' to run tests"
    echo "  - Run './scripts/dev-tools.sh build' to create production build"
}

# ============================================================================
# COMMAND: test
# Run test suite with optional coverage
# ============================================================================
cmd_test() {
    print_header "Running test suite"

    cd "$PROJECT_ROOT/client"

    if [ "$1" = "--coverage" ] || [ "$1" = "-c" ]; then
        print_info "Running tests with coverage..."
        npm test -- --coverage --watchAll=false
    elif [ "$1" = "--watch" ] || [ "$1" = "-w" ]; then
        print_info "Running tests in watch mode..."
        npm test
    else
        print_info "Running all tests..."
        npm test -- --watchAll=false
    fi

    print_success "Tests complete!"
}

# ============================================================================
# COMMAND: build
# Create production build
# ============================================================================
cmd_build() {
    print_header "Building for production"

    cd "$PROJECT_ROOT/client"

    print_info "Running production build..."
    npm run build

    print_success "Build complete!"
    print_info "Output directory: client/dist"

    # Show build statistics
    echo ""
    print_info "Build statistics:"
    du -sh dist
    ls -lh dist/assets/*.js dist/assets/*.css 2>/dev/null | awk '{print $5, $9}'
}

# ============================================================================
# COMMAND: lint
# Run linting and type checking
# ============================================================================
cmd_lint() {
    print_header "Running linters and type checks"

    cd "$PROJECT_ROOT/client"

    print_info "Running ESLint..."
    npx eslint src --ext .ts,.tsx || print_warning "ESLint found issues"

    print_info "Running TypeScript type check..."
    npx tsc --noEmit || print_warning "TypeScript errors found"

    print_success "Linting complete!"
}

# ============================================================================
# COMMAND: format
# Format code with Prettier
# ============================================================================
cmd_format() {
    print_header "Formatting code"

    cd "$PROJECT_ROOT/client"

    if [ "$1" = "--check" ]; then
        print_info "Checking code formatting..."
        npx prettier --check "src/**/*.{ts,tsx,css}"
    else
        print_info "Formatting code..."
        npx prettier --write "src/**/*.{ts,tsx,css}"
        print_success "Code formatted!"
    fi
}

# ============================================================================
# COMMAND: clean
# Clean build artifacts and dependencies
# ============================================================================
cmd_clean() {
    print_header "Cleaning project"

    print_warning "This will remove:"
    echo "  - node_modules"
    echo "  - dist directories"
    echo "  - build caches"
    echo ""
    read -p "Continue? (y/N) " -n 1 -r
    echo ""

    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_info "Removing node_modules..."
        rm -rf "$PROJECT_ROOT/node_modules"
        rm -rf "$PROJECT_ROOT/client/node_modules"

        print_info "Removing build directories..."
        rm -rf "$PROJECT_ROOT/client/dist"
        rm -rf "$PROJECT_ROOT/client/.vite"

        print_info "Removing lock files..."
        rm -f "$PROJECT_ROOT/package-lock.json"
        rm -f "$PROJECT_ROOT/client/package-lock.json"

        print_success "Project cleaned!"
        print_info "Run './scripts/dev-tools.sh setup' to reinstall"
    else
        print_info "Clean cancelled"
    fi
}

# ============================================================================
# COMMAND: analyze
# Analyze bundle size and dependencies
# ============================================================================
cmd_analyze() {
    print_header "Analyzing bundle"

    cd "$PROJECT_ROOT/client"

    if [ ! -d "dist" ]; then
        print_error "Build not found. Run build first."
        exit 1
    fi

    print_info "Bundle size breakdown:"
    echo ""

    # Show total size
    echo "Total size:"
    du -sh dist

    echo ""
    echo "JavaScript bundles:"
    ls -lh dist/assets/*.js | awk '{printf "  %s  %s\n", $5, $9}'

    echo ""
    echo "CSS bundles:"
    ls -lh dist/assets/*.css | awk '{printf "  %s  %s\n", $5, $9}'

    echo ""
    print_info "Gzipped sizes:"
    for file in dist/assets/*.js dist/assets/*.css; do
        if [ -f "$file" ]; then
            gzip -c "$file" | wc -c | awk -v file="$file" '{printf "  %d KB  %s\n", $1/1024, file}'
        fi
    done
}

# ============================================================================
# COMMAND: new-module
# Create a new Legal module from template
# ============================================================================
cmd_new_module() {
    print_header "Create new Legal module"

    if [ -z "$1" ]; then
        print_error "Module name required"
        echo "Usage: ./scripts/dev-tools.sh new-module <ModuleName>"
        exit 1
    fi

    MODULE_NAME="$1"
    MODULE_DIR="$PROJECT_ROOT/client/src/pages/Legal/$MODULE_NAME"

    if [ -d "$MODULE_DIR" ]; then
        print_error "Module already exists: $MODULE_DIR"
        exit 1
    fi

    print_info "Creating module: $MODULE_NAME"
    mkdir -p "$MODULE_DIR"

    # Create main component file
    cat > "$MODULE_DIR/${MODULE_NAME}Page.tsx" <<'EOFMODULE'
/**
 * LegalFlo - MODULE_NAME Module
 * TODO: Add module description
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { toast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';

// ============================================================================
// TYPES
// ============================================================================

interface DataItem {
  id: string;
  name: string;
  createdAt: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const MODULE_NAMEPage: React.FC = () => {
  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DataItem[]>([]);

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const response = await apiClient.get<DataItem[]>('/api/module-endpoint', {
        cache: { enabled: true, ttl: 30000 },
      });

      if (response.success && response.data) {
        setData(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load data');
      }
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message || 'Failed to load data');

      if (!showLoading) {
        toast.error('Failed to refresh data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    fetchData(false);
  }, [fetchData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleCreate = useCallback(async () => {
    // TODO: Implement create
    toast.info('Create not yet implemented');
  }, []);

  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================

  const filteredData = useMemo(() => {
    return data;
  }, [data]);

  // ============================================================================
  // RENDER
  // ============================================================================

  if (error) {
    return (
      <LegalErrorState
        title="Failed to load data"
        message={error}
        onRetry={() => fetchData()}
      />
    );
  }

  if (loading) {
    return <LegalSkeleton height={400} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-display font-bold text-[var(--legal-text-primary)]">
              MODULE_NAME
            </h1>
            <p className="text-[var(--legal-text-secondary)] mt-1">
              TODO: Add description
            </p>
          </div>
          <LegalButton
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </LegalButton>
        </div>

        <LegalButton variant="primary" onClick={handleCreate}>
          Create New
        </LegalButton>
      </div>

      {/* Content */}
      <LegalCard padding="md">
        <p>Module content goes here</p>
        <p className="text-[var(--legal-text-muted)] mt-2">
          {filteredData.length} items
        </p>
      </LegalCard>
    </div>
  );
};
EOFMODULE

    # Replace MODULE_NAME placeholder
    sed -i "s/MODULE_NAME/$MODULE_NAME/g" "$MODULE_DIR/${MODULE_NAME}Page.tsx"

    print_success "Module created: $MODULE_DIR"
    print_info "Next steps:"
    echo "  1. Edit $MODULE_DIR/${MODULE_NAME}Page.tsx"
    echo "  2. Add route to your router configuration"
    echo "  3. Add navigation item"
    echo "  4. Implement business logic"
    echo "  5. Add tests"
}

# ============================================================================
# COMMAND: git-summary
# Show git statistics and recent activity
# ============================================================================
cmd_git_summary() {
    print_header "Git Repository Summary"

    cd "$PROJECT_ROOT"

    print_info "Branch: $(git branch --show-current)"
    print_info "Latest commit: $(git log -1 --pretty=format:'%h - %s (%ar)')"

    echo ""
    print_info "Recent commits (last 10):"
    git log --oneline -10

    echo ""
    print_info "Changed files:"
    git status --short

    echo ""
    print_info "Contributors:"
    git shortlog -sn --all | head -10
}

# ============================================================================
# COMMAND: help
# Show available commands
# ============================================================================
cmd_help() {
    cat <<'EOFHELP'
LegalFlo Development Tools

Usage: ./scripts/dev-tools.sh <command> [options]

Commands:
  setup           Install dependencies and prepare environment
  test [opts]     Run test suite
    --coverage    Run with coverage report
    --watch       Run in watch mode
  build           Create production build
  lint            Run ESLint and TypeScript checks
  format [opts]   Format code with Prettier
    --check       Check formatting without making changes
  clean           Remove build artifacts and dependencies
  analyze         Analyze bundle size
  new-module      Create a new Legal module
  git-summary     Show git repository statistics
  help            Show this help message

Examples:
  ./scripts/dev-tools.sh setup
  ./scripts/dev-tools.sh test --coverage
  ./scripts/dev-tools.sh new-module Contracts
  ./scripts/dev-tools.sh build
EOFHELP
}

# ============================================================================
# MAIN
# ============================================================================

# Check if a command was provided
if [ $# -eq 0 ]; then
    cmd_help
    exit 0
fi

COMMAND=$1
shift

case "$COMMAND" in
    setup)
        cmd_setup "$@"
        ;;
    test)
        cmd_test "$@"
        ;;
    build)
        cmd_build "$@"
        ;;
    lint)
        cmd_lint "$@"
        ;;
    format)
        cmd_format "$@"
        ;;
    clean)
        cmd_clean "$@"
        ;;
    analyze)
        cmd_analyze "$@"
        ;;
    new-module)
        cmd_new_module "$@"
        ;;
    git-summary)
        cmd_git_summary "$@"
        ;;
    help|--help|-h)
        cmd_help
        ;;
    *)
        print_error "Unknown command: $COMMAND"
        echo ""
        cmd_help
        exit 1
        ;;
esac

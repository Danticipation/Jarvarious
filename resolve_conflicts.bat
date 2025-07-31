@echo off
echo Resolving merge conflicts by accepting dev version for most files...

REM Accept dev version (current HEAD) for most files
git checkout --ours .config/.semgrep/semgrep_rules.json
git checkout --ours .gitignore
git checkout --ours .vscode/tasks.json
git checkout --ours AGENTS.md
git checkout --ours DEPLOY.md
git checkout --ours Feature_Module_Status_Check.csv
git checkout --ours YOBOT_BRAND_GUIDE.md
git checkout --ours client/.env
git checkout --ours client/airtable_schema_export.csv
git checkout --ours client/package-lock.json
git checkout --ours client/package.json
git checkout --ours client/postcss.config.js

REM Accept main version for README.md (keep the updated version)
git checkout --theirs README.md

REM Accept dev version for all client components (they're more up to date)
git checkout --ours client/src/components/
git checkout --ours client/src/hooks/
git checkout --ours client/src/lib/
git checkout --ours client/src/modules/
git checkout --ours client/src/pages/
git checkout --ours client/src/styles/
git checkout --ours client/src/types/
git checkout --ours client/src/utils/

REM Accept dev version for server modules
git checkout --ours server/

REM Accept dev version for shared files
git checkout --ours shared/

REM Accept dev version for configuration files
git checkout --ours package.json
git checkout --ours package-lock.json
git checkout --ours pnpm-lock.yaml
git checkout --ours pnpm-workspace.yaml
git checkout --ours nodemon.json
git checkout --ours render.yaml
git checkout --ours requirements.txt
git checkout --ours metrics.module.ts

REM Clean up any remaining conflicts
git add .
echo Conflicts resolved. Ready to commit.
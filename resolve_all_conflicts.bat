@echo off
echo Starting systematic merge conflict resolution...

REM Process each branch individually
echo Processing codex/centralize-airtable-configuration-constants
git checkout codex/centralize-airtable-configuration-constants
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Processing codex/consolidate-variable-declarations-in-airtable.ts
git checkout codex/consolidate-variable-declarations-in-airtable.ts
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Processing codex/consolidate-variable-declarations-in-metrics.module.ts
git checkout codex/consolidate-variable-declarations-in-metrics.module.ts
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Processing codex/create-analytics-dashboard-card-components
git checkout codex/create-analytics-dashboard-card-components
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Processing codex/fix-automation-code-in-specified-files
git checkout codex/fix-automation-code-in-specified-files
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Processing codex/fix-code-conflicts-in-scrapingpipeline.ts
git checkout codex/fix-code-conflicts-in-scrapingpipeline.ts
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Processing codex/fix-conflicts-in-scraping-files
git checkout codex/fix-conflicts-in-scraping-files
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Processing codex/fix-typescript-errors-in-lead-scraper
git checkout codex/fix-typescript-errors-in-lead-scraper
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts by accepting dev version"
    )
)

echo Merge conflict resolution complete!
git checkout dev
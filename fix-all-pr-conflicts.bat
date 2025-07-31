@echo off
echo Fixing ALL PR conflicts from the list...

REM Get latest main
git fetch origin
git checkout origin/main -b main-latest 2>nul

REM All branches from the PR list
set branches=codex/clean-.gitignore-duplicates codex/refine-readme-setup-flow codex/fix-duplicate-try-catch-in-routes codex/unify-airtable-api-key-helper codex/fix-stray-code-in-scrapingapiendpoints codex/clean-lead-scraper-modules codex/fix-/api/voice/personas-route codex/fix-package.json-scripts codex/refactor-airtable-client-config codex/fix-.gitignore-duplicates codex/add-voiceperformancecard-component codex/centralize-airtable-config codex/update-readme-setup-instructions codex/refactor-airtableconfig-to-unify-constants codex/refactor-airtable-config-in-metrics-module codex/fix-automation-code-paths codex/enforce-explicit-airtable-api-key codex/add-jest-tests-for-metrics-module codex/remove-credentials-and-ignore-client-env codex/implement-analytics-cards-and-grid-layout codex/refactor:-load-airtable-key-from-env

for %%b in (%branches%) do (
    echo.
    echo === Processing %%b ===
    
    git checkout origin/%%b -b %%b-fix 2>nul
    if not errorlevel 1 (
        git merge main-latest --no-edit
        
        REM Auto-resolve all conflicts by taking our version
        for /f "tokens=*" %%f in ('git diff --name-only --diff-filter=U 2^>nul') do (
            echo Resolving %%f...
            git checkout --ours "%%f"
            git add "%%f"
        )
        
        REM Commit if needed
        git status | findstr "All conflicts fixed" >nul 2>nul
        if not errorlevel 1 git commit --no-edit
        
        git push origin %%b-fix:%%b --force
        git checkout main-latest
        git branch -D %%b-fix 2>nul
    )
)

git checkout main 2>nul
git branch -D main-latest 2>nul
echo All PRs processed!
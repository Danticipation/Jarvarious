@echo off
echo Fixing remaining conflicts in actual branches...

git fetch origin
git checkout origin/main -b main-temp 2>nul

REM Remaining branches that likely have conflicts
set branches=codex/consolidate-variable-declarations-in-airtable.ts codex/consolidate-variable-declarations-in-metrics.module.ts codex/create-analytics-dashboard-card-components codex/create-voiceperformancecard-component codex/delete-.env-from-version-control-and-ignore codex/edit-readme-for-clarity-and-organization codex/fix-code-conflicts-in-scrapingpipeline.ts codex/implement-yobot-automated-deployment-system codex/refactor-airtableconfig.ts-constants-and-exports codex/refactor-metrics.module.ts-for-configuration codex/refactor-readme-for-clarity-and-brevity codex/refactor-server/routes.ts-for-error-handling codex/remove-duplicate-entries-from-.gitignore codex/remove-extra-test-script-from-package.json codex/remove-fallback-strings-in-modules codex/remove-parameters-and-fix-errors-in-files codex/replace-airtable-api-key-references codex/replace-placeholder-token-with-env-variable codex/set-up-test-framework-and-add-tests

for %%b in (%branches%) do (
    echo.
    echo === Processing %%b ===
    
    git checkout origin/%%b -b %%b-temp 2>nul
    if not errorlevel 1 (
        git merge main-temp --no-edit
        
        for /f "tokens=*" %%f in ('git diff --name-only --diff-filter=U 2^>nul') do (
            echo Resolving %%f...
            git checkout --ours "%%f"
            git add "%%f"
        )
        
        git status | findstr "All conflicts fixed" >nul 2>nul
        if not errorlevel 1 git commit --no-edit
        
        git push origin %%b-temp:%%b --force
        git checkout main-temp
        git branch -D %%b-temp 2>nul
    )
)

git checkout main 2>nul
git branch -D main-temp 2>nul
echo Done!
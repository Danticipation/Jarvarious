@echo off
echo Fixing remaining PR conflicts...

REM Branches from the screenshot
set branches=codex/fix-duplicate-try-catch-in-routes codex/fix-package.json-scripts codex/enforce-explicit-airtable-api-key codex/add-jest-tests-for-metrics-module codex/remove-credentials-and-ignore-client-env codex/implement-analytics-cards-and-grid-layout codex/refactor:-load-airtable-key-from-env

for %%b in (%branches%) do (
    echo.
    echo === Processing %%b ===
    
    git checkout %%b 2>nul
    if not errorlevel 1 (
        git merge origin/main --no-edit
        
        for /f "tokens=*" %%f in ('git diff --name-only --diff-filter=U 2^>nul') do (
            echo Resolving %%f...
            git checkout --ours "%%f"
            git add "%%f"
        )
        
        git status | findstr "All conflicts fixed" >nul 2>nul
        if not errorlevel 1 git commit --no-edit
        
        git push origin %%b
    ) else (
        echo Branch %%b not found locally
    )
)

echo All remaining PRs processed!
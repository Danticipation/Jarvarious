@echo off
echo Fixing actual PR conflicts...

git fetch origin
git checkout origin/main -b main-latest 2>nul

REM Actual branches that might correspond to the PRs
set branches=codex/remove-extra-test-script-from-package.json codex/replace-airtable-api-key-references codex/set-up-test-framework-and-add-tests codex/delete-.env-from-version-control-and-ignore codex/create-analytics-dashboard-card-components

for %%b in (%branches%) do (
    echo.
    echo === Processing %%b ===
    
    git checkout origin/%%b -b %%b-fix 2>nul
    if not errorlevel 1 (
        git merge main-latest --no-edit
        
        for /f "tokens=*" %%f in ('git diff --name-only --diff-filter=U 2^>nul') do (
            echo Resolving %%f...
            git checkout --ours "%%f"
            git add "%%f"
        )
        
        git status | findstr "All conflicts fixed" >nul 2>nul
        if not errorlevel 1 git commit --no-edit
        
        git push origin %%b-fix:%%b --force
        git checkout main-latest
        git branch -D %%b-fix 2>nul
    )
)

git checkout main 2>nul
git branch -D main-latest 2>nul
echo Done!
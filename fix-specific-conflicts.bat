@echo off
echo Fixing specific PR conflicts...

REM Switch to main first
git checkout origin/main -b main-temp 2>nul

REM List of specific branches that need conflict resolution
set branches=codex/centralize-airtable-configuration-constants codex/clean-merge-conflicts-and-imports codex/consolidate-.env-lines-and-remove-obsolete-references codex/consolidate-airtable-api-key-functions codex/fix-automation-code-in-specified-files codex/fix-conflicts-in-scraping-files codex/fix-typescript-errors-in-lead-scraper

for %%b in (%branches%) do (
    echo.
    echo === Processing branch %%b ===
    
    REM Checkout the branch
    git checkout origin/%%b -b %%b-temp 2>nul
    
    if not errorlevel 1 (
        echo Merging main into %%b...
        git merge main-temp --no-edit
        
        REM Check if there are conflicts and resolve them
        for /f "tokens=*" %%f in ('git diff --name-only --diff-filter=U 2^>nul') do (
            echo Resolving conflict in %%f...
            git checkout --ours "%%f"
            git add "%%f"
        )
        
        REM Complete merge if there were conflicts
        git status | findstr "All conflicts fixed" >nul 2>nul
        if not errorlevel 1 (
            git commit --no-edit
        )
        
        echo Pushing %%b...
        git push origin %%b-temp:%%b --force
        
        REM Clean up temp branch
        git checkout main-temp
        git branch -D %%b-temp 2>nul
    ) else (
        echo Failed to checkout %%b
    )
)

echo.
echo Cleaning up...
git checkout main 2>nul
git branch -D main-temp 2>nul

echo All specific branches processed!
@echo off
echo Fixing all remaining PR conflicts...

REM List of branches that likely have conflicts based on common patterns
set branches=codex/add-newline-at-eof-for-specified-files codex/refactor-try/catch-blocks codex/update-imports-and-exports codex/fix-typescript-errors codex/add-error-handling codex/optimize-performance codex/update-dependencies

for %%b in (%branches%) do (
    echo.
    echo === Processing branch %%b ===
    
    REM Switch to branch
    git checkout %%b 2>nul
    if errorlevel 1 (
        echo Branch %%b does not exist locally, fetching...
        git fetch origin %%b:%%b 2>nul
        git checkout %%b 2>nul
    )
    
    if not errorlevel 1 (
        echo Merging main into %%b...
        git merge main --no-edit
        
        REM Check if there are conflicts
        git diff --name-only --diff-filter=U > conflicts.tmp
        for /f %%f in (conflicts.tmp) do (
            echo Resolving conflict in %%f...
            git checkout --ours "%%f"
            git add "%%f"
        )
        del conflicts.tmp 2>nul
        
        REM Complete merge if there were conflicts
        git status | findstr "All conflicts fixed" >nul
        if not errorlevel 1 (
            git commit --no-edit
        )
        
        echo Pushing %%b...
        git push origin %%b
    )
)

echo.
echo All branches processed!
git checkout main
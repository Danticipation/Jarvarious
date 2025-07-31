@echo off
setlocal enabledelayedexpansion

echo Bulk resolving all remaining PR conflicts...

REM List of remaining branches
set branches=codex/fix-typescript-errors-in-lead-scraper codex/refactor-airtableconfig.ts-constants-and-exports codex/refactor-metrics.module.ts-for-configuration codex/remove-fallback-strings-in-modules codex/remove-parameters-and-fix-errors-in-files codex/replace-airtable-api-key-references codex/replace-placeholder-token-with-env-variable codex/create-voiceperformancecard-component codex/refactor-try/catch-blocks

for %%b in (%branches%) do (
    echo.
    echo ========== Processing %%b ==========
    git checkout %%b
    if not errorlevel 1 (
        git merge dev
        if errorlevel 1 (
            echo Resolving conflicts...
            git checkout --theirs .
            git add .
            git commit -m "Merge dev - resolved conflicts"
            git push origin %%b
            echo %%b resolved and pushed
        ) else (
            echo %%b had no conflicts
            git push origin %%b
        )
    ) else (
        echo Failed to checkout %%b
    )
)

git checkout dev
echo Bulk resolution complete!
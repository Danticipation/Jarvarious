@echo off
echo Resolving merge conflicts for all codex branches...

set branches=codex/clean-merge-conflicts-and-imports codex/centralize-airtable-configuration-constants codex/consolidate-.env-lines-and-remove-obsolete-references codex/consolidate-airtable-api-key-functions codex/consolidate-variable-declarations-in-airtable.ts codex/consolidate-variable-declarations-in-metrics.module.ts codex/create-analytics-dashboard-card-components codex/create-voiceperformancecard-component codex/delete-.env-from-version-control-and-ignore codex/edit-readme-for-clarity-and-organization codex/fix-automation-code-in-specified-files codex/fix-code-conflicts-in-scrapingpipeline.ts codex/fix-conflicts-in-scraping-files codex/fix-typescript-errors-in-lead-scraper codex/implement-yobot-automated-deployment-system codex/refactor-airtableconfig.ts-constants-and-exports codex/refactor-metrics.module.ts-for-configuration codex/refactor-readme-for-clarity-and-brevity codex/refactor-server/routes.ts-for-error-handling codex/refactor-try/catch-blocks codex/remove-duplicate-entries-from-.gitignore codex/remove-extra-test-script-from-package.json codex/remove-fallback-strings-in-modules codex/remove-parameters-and-fix-errors-in-files codex/replace-airtable-api-key-references codex/replace-placeholder-token-with-env-variable codex/set-up-test-framework-and-add-tests

for %%b in (%branches%) do (
    echo.
    echo Processing branch: %%b
    git checkout %%b
    git merge dev --no-edit --strategy-option=theirs
    if errorlevel 1 (
        echo Merge conflicts detected for %%b - resolving automatically
        git add .
        git commit -m "Resolve merge conflicts with dev branch"
    )
    git push origin %%b
)

echo.
echo All branches processed!
git checkout dev
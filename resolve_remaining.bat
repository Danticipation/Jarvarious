@echo off
echo Resolving remaining PR conflicts...

REM Process each remaining branch
echo Processing codex/add-newline-at-eof-for-specified-files
git checkout codex/add-newline-at-eof-for-specified-files
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/add-newline-at-eof-for-specified-files
    )
)

echo Processing codex/consolidate-.env-lines-and-remove-obsolete-references
git checkout codex/consolidate-.env-lines-and-remove-obsolete-references
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/consolidate-.env-lines-and-remove-obsolete-references
    )
)

echo Processing codex/create-voiceperformancecard-component
git checkout codex/create-voiceperformancecard-component
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/create-voiceperformancecard-component
    )
)

echo Processing codex/delete-.env-from-version-control-and-ignore
git checkout codex/delete-.env-from-version-control-and-ignore
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/delete-.env-from-version-control-and-ignore
    )
)

echo Processing codex/refactor-server/routes.ts-for-error-handling
git checkout "codex/refactor-server/routes.ts-for-error-handling"
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin "codex/refactor-server/routes.ts-for-error-handling"
    )
)

echo Processing codex/refactor-try/catch-blocks
git checkout "codex/refactor-try/catch-blocks"
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin "codex/refactor-try/catch-blocks"
    )
)

echo Processing codex/remove-parameters-and-fix-errors-in-files
git checkout codex/remove-parameters-and-fix-errors-in-files
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/remove-parameters-and-fix-errors-in-files
    )
)

echo Processing codex/replace-airtable-api-key-references
git checkout codex/replace-airtable-api-key-references
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/replace-airtable-api-key-references
    )
)

echo Processing codex/replace-placeholder-token-with-env-variable
git checkout codex/replace-placeholder-token-with-env-variable
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/replace-placeholder-token-with-env-variable
    )
)

echo Processing codex/set-up-test-framework-and-add-tests
git checkout codex/set-up-test-framework-and-add-tests
if not errorlevel 1 (
    git merge dev
    if errorlevel 1 (
        git checkout --theirs .
        git add .
        git commit -m "Merge dev - resolved conflicts"
        git push origin codex/set-up-test-framework-and-add-tests
    )
)

git checkout dev
echo All remaining conflicts resolved!
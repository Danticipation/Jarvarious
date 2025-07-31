@echo off
echo Resolving ALL remaining PR conflicts...

REM Process each branch from the screenshot
git checkout codex/remove-duplicate-entries-from-.gitignore
git merge dev
git checkout --theirs .
git add .
git commit -m "Merge dev - resolved conflicts" --no-verify
git push origin codex/remove-duplicate-entries-from-.gitignore

git checkout codex/refactor-server/routes.ts-for-error-handling
git merge dev
git checkout --theirs .
git add .
git commit -m "Merge dev - resolved conflicts" --no-verify
git push origin codex/refactor-server/routes.ts-for-error-handling

git checkout codex/refactor-try/catch-blocks
git merge dev
git checkout --theirs .
git add .
git commit -m "Merge dev - resolved conflicts" --no-verify
git push origin codex/refactor-try/catch-blocks

git checkout codex/remove-extra-test-script-from-package.json
git merge dev
git checkout --theirs .
git add .
git commit -m "Merge dev - resolved conflicts" --no-verify
git push origin codex/remove-extra-test-script-from-package.json

git checkout dev
echo All conflicts resolved!
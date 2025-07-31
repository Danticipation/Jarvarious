@echo off
echo Resolving all remaining conflicts...

REM Get list of conflicted files and resolve them
for /f "tokens=*" %%f in ('git diff --name-only --diff-filter=U') do (
    echo Resolving %%f...
    git checkout --ours "%%f"
    git add "%%f"
)

REM Commit the resolution
git commit -m "Resolve all merge conflicts"

echo All conflicts resolved!
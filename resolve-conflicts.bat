@echo off
echo Resolving all Git merge conflicts...

REM Check Git status
git status

REM Add resolved package.json
git add package.json

REM Check for any remaining conflicted files
echo.
echo Checking for remaining conflicts...
git diff --name-only --diff-filter=U

REM Auto-resolve conflicts by accepting current branch (HEAD) for most files
echo.
echo Auto-resolving remaining conflicts...
for /f %%i in ('git diff --name-only --diff-filter=U') do (
    echo Resolving %%i...
    git checkout --ours "%%i"
    git add "%%i"
)

REM Final status check
echo.
echo Final status:
git status

echo.
echo Conflicts resolved! You can now commit the changes.
echo Run: git commit -m "Resolve merge conflicts"
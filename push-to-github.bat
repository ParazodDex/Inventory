@echo off
echo Removing old git history...
rmdir /s /q .git 2>nul

echo Initializing fresh git repository...
git init

echo Adding all files...
git add .

echo Creating initial commit...
git commit -m "Initial commit: SanBriIMS - Inventory Management System"

echo Renaming branch to main...
git branch -M main

echo Adding remote origin...
git remote add origin https://github.com/ParazodDex/Inventory.git

echo Pushing to GitHub...
git push -u origin main --force

echo.
echo Done! Your code has been pushed to GitHub without credentials!
pause

# Script to push clean code to GitHub
Write-Host "Removing old git history..." -ForegroundColor Yellow
Remove-Item -Recurse -Force .git -ErrorAction SilentlyContinue

Write-Host "Initializing fresh git repository..." -ForegroundColor Yellow
git init

Write-Host "Adding all files..." -ForegroundColor Yellow
git add .

Write-Host "Creating initial commit..." -ForegroundColor Yellow
git commit -m "Initial commit: SanBriIMS - Inventory Management System"

Write-Host "Renaming branch to main..." -ForegroundColor Yellow
git branch -M main

Write-Host "Adding remote origin..." -ForegroundColor Yellow
git remote add origin https://github.com/ParazodDex/Inventory.git

Write-Host "Pushing to GitHub..." -ForegroundColor Green
git push -u origin main --force

Write-Host "`n✅ Done! Your code has been pushed to GitHub without credentials!" -ForegroundColor Green

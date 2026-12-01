@echo off
REM ============================================================
REM  Builds UA Volunteer System as a Windows .exe (installer + portable)
REM  Run from the project root: ua-volunteer-system\
REM  Requires: Node.js 22.13+ and internet access
REM ============================================================
setlocal
cd /d "%~dp0"

echo [1/5] Installing backend dependencies...
call npm install || goto :fail

echo [2/5] Building frontend...
cd frontend
call npm install || goto :fail
call npm run build || goto :fail
cd ..

echo [3/5] Installing Electron tooling...
call npm install --save-dev electron@35 electron-builder@25 || goto :fail

echo [4/5] Patching package.json for Electron...
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json'));p.main='main.js';p.scripts=p.scripts||{};p.scripts['dist']='electron-builder --win';p.build={appId:'ph.edu.ua.volunteer',productName:'UA Volunteer System',icon:'backend/assets/ua-logo.ico',asar:false,files:['main.js','backend/**/*','frontend/dist/**/*','package.json','node_modules/**/*','!**/*.db','!**/*.db-*'],win:{icon:'backend/assets/ua-logo.ico',target:['nsis','portable']},nsis:{oneClick:false,allowToChangeInstallationDirectory:true}};fs.writeFileSync('package.json',JSON.stringify(p,null,2));" || goto :fail

echo [5/5] Packaging .exe...
call npm run dist || goto :fail

echo.
echo DONE. Your .exe files are in the "dist" folder.
pause
exit /b 0

:fail
echo.
echo BUILD FAILED. Scroll up to see the error.
pause
exit /b 1

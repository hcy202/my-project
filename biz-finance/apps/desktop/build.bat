@echo off
cd /d "%~dp0"
echo Building 财务管理系统...

echo.
echo Step 1: Building React app...
call npx vite build
if errorlevel 1 (
    echo Failed to build React app
    pause
    exit /b 1
)

echo.
echo Step 2: Building Electron app...
call npx vite build --config vite.config.ts
if errorlevel 1 (
    echo Failed to build Electron app
    pause
    exit /b 1
)

echo.
echo Step 3: Creating portable app...
if not exist "release\财务管理系统" mkdir "release\财务管理系统"
xcopy /E /I /Y "dist" "release\财务管理系统\dist"
xcopy /E /I /Y "dist-electron" "release\财务管理系统\dist-electron"
copy /Y "package.json" "release\财务管理系统\"

echo @echo off > "release\财务管理系统\start.bat"
echo cd /d "%%~dp0" >> "release\财务管理系统\start.bat"
echo set NODE_ENV=production >> "release\财务管理系统\start.bat"
echo npx electron dist-electron/main.js >> "release\财务管理系统\start.bat"
echo pause >> "release\财务管理系统\start.bat"

echo.
echo Build complete!
echo App location: release\财务管理系统\start.bat
echo.
pause

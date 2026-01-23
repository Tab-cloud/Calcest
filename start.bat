@echo off
chcp 65001 >nul
setlocal

set "ROOT_DIR=%~dp0"

echo ============================================
echo Calcest - Starting Services
echo ============================================
echo.

echo Checking dependencies...
if not exist "%ROOT_DIR%node_modules" (
    echo [ERROR] Dependencies not installed! Please run install.bat first
    pause
    exit /b 1
)

echo.
echo Initializing database...
cd /d "%ROOT_DIR%apps\api"
call bun run db:push
cd /d "%ROOT_DIR%"

echo.
echo Creating admin user (admin@calcest.com / admin123)...
cd /d "%ROOT_DIR%apps\api"
call bun run create-admin.ts 2>nul
cd /d "%ROOT_DIR%"

echo.
echo ============================================
echo Starting services...
echo ============================================
echo.
echo API Server:   http://localhost:7002
echo Admin Panel:  http://localhost:7000
echo.
echo Press Ctrl+C to stop services
echo.

start "Calcest API" cmd /k "chcp 65001 >nul && cd /d "%ROOT_DIR%apps\api" && bun run dev"
timeout /t 3 >nul
start "Calcest Admin" cmd /k "chcp 65001 >nul && cd /d "%ROOT_DIR%apps\admin" && bun run dev"

echo.
echo ============================================
echo Services started!
echo ============================================
echo.
echo Login credentials:
echo   Email:    admin@calcest.com
echo   Password: admin123
echo.
echo You can close this window now.
echo.
pause

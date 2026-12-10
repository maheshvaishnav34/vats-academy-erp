@echo off
title Vats Academy ERP - Full Stack Launcher
color 0A
echo ===================================================
echo     VATS ACADEMY ERP - FULL STACK LAUNCHER
echo ===================================================
echo.

echo [1/3] Starting MySQL Database (port 3306)...
start "MySQL Database" /min "D:\xampp\mysql\bin\mysqld.exe" --defaults-file="D:\xampp\mysql\bin\my.ini" --console
timeout /t 3 /nobreak > nul

echo [2/3] Starting Backend API Server (port 5000)...
start "Vats Academy - Backend API" cmd /k "cd /d D:\Academy\vats-academy-backend\backend && npm run dev"
timeout /t 4 /nobreak > nul

echo [3/3] Starting Frontend Portal (port 3000)...
start "Vats Academy - Frontend" cmd /k "cd /d D:\Academy\Vats-Academy-frontend && npm run dev"
timeout /t 3 /nobreak > nul

echo.
echo ===================================================
echo   All services launched!
echo   Frontend : http://localhost:3000
echo   Backend  : http://localhost:5000/api/v1
echo   Login    : admin@vatsacademy.com / Admin@123!
echo ===================================================
echo.
pause

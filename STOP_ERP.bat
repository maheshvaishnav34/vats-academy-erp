@echo off
title Stop Vats Academy ERP
echo Stopping Vats Academy ERP services...
taskkill /f /im node.exe > nul 2>&1
taskkill /f /im mysqld.exe > nul 2>&1
echo Done! All services stopped.
pause

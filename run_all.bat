@echo off
title TRANSOFT INFOTECH AI Workspace Launcher
echo ===================================================================
echo   TRANSOFT INFOTECH ^| AI Document Workspace ^& ERP Workflow
echo ===================================================================
echo   Starting both services in parallel command windows...
echo.

:: Launch backend API
echo   [+] Launching FastAPI Backend on http://localhost:8000
start "TRANSOFT - FastAPI Backend" cmd /k "cd /d %~dp0backend && .\venv\Scripts\python run.py"

:: Launch frontend SPA
echo   [+] Launching Vite React Frontend on http://localhost:5173
start "TRANSOFT - React Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo   =================================================================
echo   System is now online!
echo   - Backend Server:  http://localhost:8000
echo   - Frontend Client:  http://localhost:5173
echo   - Default Login:   admin / admin123
echo   =================================================================
echo.
echo   Press any key to close this launcher shell (services keep running)...
pause > null
del null

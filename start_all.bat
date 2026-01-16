@echo off
setlocal

echo ====================================================
echo 🔷 IRIS Recognition System - Startup Script (Windows)
echo ====================================================
echo.

:: 1. Start Flask Backend in a new window
echo 📡 Starting Backend (Port 5000)...
start "IRIS Backend" cmd /k "python app_flask.py"

:: Wait for backend to initialize
echo ⏳ Waiting for backend to initialize...
timeout /t 5 /nobreak > nul

:: 2. Start React Frontend in a new window
echo 🎨 Starting Frontend (Port 5173)...
start "IRIS Frontend" cmd /k "npm run dev"

echo.
echo ✨ All systems starting in separate windows!
echo ----------------------------------------------------
echo 🌐 Frontend: http://localhost:5173
echo 📡 Backend:  http://localhost:5000
echo ----------------------------------------------------
echo 💡 Close the separate windows to stop the services.
echo.

pause

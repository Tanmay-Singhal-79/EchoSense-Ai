@echo off
echo ====================================================
echo Starting EchoSense AI React Frontend...
echo ====================================================

cd /d "%~dp0frontend"

if not exist "node_modules" (
    echo Installing npm dependencies...
    call npm install
)

echo Starting Vite development server on http://localhost:5173...
call npm run dev
pause

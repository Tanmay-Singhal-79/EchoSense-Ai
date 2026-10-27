@echo off
echo ====================================================
echo Starting EchoSense AI FastAPI Backend...
echo ====================================================

cd /d "%~dp0backend"

if exist ".venv\Scripts\activate.bat" (
    call .venv\Scripts\activate.bat
)

echo Starting Uvicorn on http://127.0.0.1:8001...
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8001
pause

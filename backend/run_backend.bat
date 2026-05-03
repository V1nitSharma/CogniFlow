@echo off
cd /d %~dp0..
echo Starting CogniFlow Backend from Root...
.\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
pause

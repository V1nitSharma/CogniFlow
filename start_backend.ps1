# start_backend.ps1
$env:PYTHONPATH = "."
.\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8001 --reload

@echo off
setlocal enabledelayedexpansion

set ROOT_DIR=%~dp0
set BACKEND_DIR=%ROOT_DIR%backend
set FRONTEND_DIR=%ROOT_DIR%frontend

echo Starting ReviewLens...

if not exist "%BACKEND_DIR%\.venv" (
    echo Creating Python virtual environment...
    python -m venv "%BACKEND_DIR%\.venv"
    "%BACKEND_DIR%\.venv\Scripts\pip.exe" install --upgrade pip
    "%BACKEND_DIR%\.venv\Scripts\pip.exe" install -r "%BACKEND_DIR%\requirements.txt"
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo Installing frontend dependencies...
    pushd "%FRONTEND_DIR%"
    call npm install
    popd
)

echo Starting FastAPI backend on http://localhost:8000 ...
start "ReviewLens Backend" cmd /k "cd /d %BACKEND_DIR% && .venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000"

echo Starting Vite frontend on http://localhost:5173 ...
start "ReviewLens Frontend" cmd /k "cd /d %FRONTEND_DIR% && npm run dev -- --host 0.0.0.0 --port 5173"

echo ReviewLens is starting:
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:8000/docs
pause

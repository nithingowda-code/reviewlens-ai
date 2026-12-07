#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

echo "Starting ReviewLens..."

cleanup() {
  echo ""
  echo "Shutting down servers..."
  if [[ -n "${BACK_PID:-}" ]]; then kill "$BACK_PID" 2>/dev/null || true; fi
  if [[ -n "${FRONT_PID:-}" ]]; then kill "$FRONT_PID" 2>/dev/null || true; fi
}
trap cleanup EXIT INT TERM

# Backend setup
if [[ ! -d "$BACKEND_DIR/.venv" ]]; then
  echo "Creating Python virtual environment..."
  python3 -m venv "$BACKEND_DIR/.venv"
  "$BACKEND_DIR/.venv/bin/pip" install --upgrade pip
  "$BACKEND_DIR/.venv/bin/pip" install -r "$BACKEND_DIR/requirements.txt"
fi

# Frontend setup
if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
  echo "Installing frontend dependencies..."
  (cd "$FRONTEND_DIR" && npm install)
fi

# Start backend
echo "Starting FastAPI backend on http://localhost:8000 ..."
(cd "$BACKEND_DIR" && "$BACKEND_DIR/.venv/bin/python3" -m uvicorn app.main:app --host 0.0.0.0 --port 8000) &
BACK_PID=$!

# Start frontend
echo "Starting Vite frontend on http://localhost:5173 ..."
(cd "$FRONTEND_DIR" && npm run dev -- --host 0.0.0.0 --port 5173) &
FRONT_PID=$!

echo "ReviewLens is running:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:8000/docs"
wait

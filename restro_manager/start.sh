#!/bin/bash
# ── RestroManager Start Script ──────────────────────────────────
# Starts both backend and frontend in one command.
# Usage: bash start.sh

set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}"
echo "  ██████╗ ███████╗███████╗████████╗██████╗  ██████╗ "
echo "  ██╔══██╗██╔════╝██╔════╝╚══██╔══╝██╔══██╗██╔═══██╗"
echo "  ██████╔╝█████╗  ███████╗   ██║   ██████╔╝██║   ██║"
echo "  ██╔══██╗██╔══╝  ╚════██║   ██║   ██╔══██╗██║   ██║"
echo "  ██║  ██║███████╗███████║   ██║   ██║  ██║╚██████╔╝"
echo "  ╚═╝  ╚═╝╚══════╝╚══════╝   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ "
echo -e "${NC}"
echo -e "${GREEN}  Hotel Management System — Full Stack${NC}"
echo "  ─────────────────────────────────────"
echo ""

# Check Python (prefer 3.11 for best compatibility)
PYTHON_BIN=""
if command -v python3.11 &> /dev/null; then
    PYTHON_BIN="python3.11"
elif command -v python3.12 &> /dev/null; then
    PYTHON_BIN="python3.12"
fi

if [ -z "$PYTHON_BIN" ]; then
    echo -e "${RED}✗ Python 3.11/3.12 not found. Please install Python 3.11+${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Python $($PYTHON_BIN --version | cut -d' ' -f2)${NC}"

# Check Node
if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js not found. Please install Node.js 18+${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $(node --version)${NC}"

echo ""
echo -e "${YELLOW}► Starting Backend (FastAPI)...${NC}"
cd backend

# Create venv if not exists
if [ ! -d "venv" ]; then
    echo "  Creating virtual environment..."
    $PYTHON_BIN -m venv venv
fi

# Activate venv
source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null

# Install dependencies
echo "  Installing dependencies..."
python -m pip install -U pip setuptools wheel
python -m pip install -U -r requirements.txt

# Sanity check imports (detect broken wheels like pydantic-core)
python -c "import fastapi, sqlalchemy, pydantic, pydantic_core" >/dev/null 2>&1 || {
  echo -e "${RED}✗ Backend dependencies installed but failed to import.${NC}"
  echo "  Fix: delete backend/venv and re-run after ensuring pip can reach PyPI (firewall/proxy/VPN)."
  exit 1
}

# Seed database (safe to run multiple times)
echo "  Seeding demo data (if needed)..."
python seed.py >/dev/null 2>&1 || {
  echo -e "${YELLOW}  [WARN] Full seed failed (deps missing). Using offline seed...${NC}"
  $PYTHON_BIN seed_sqlite.py
}

# Start backend in background
python -m uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
echo -e "${GREEN}✓ Backend running at http://localhost:8000${NC}"
echo -e "  📖 API docs at http://localhost:8000/docs"

cd ..

echo ""
echo -e "${YELLOW}► Starting Frontend (React + Vite)...${NC}"
cd frontend

# Install npm packages
if [ ! -d "node_modules" ]; then
    echo "  Installing npm packages..."
    npm install --silent
fi

# Start frontend
npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}✓ Frontend running at http://localhost:5173${NC}"

cd ..

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  ✓ RestroManager is running!${NC}"
echo ""
echo "  Frontend:  http://localhost:5173"
echo "  Backend:   http://localhost:8000"
echo "  API Docs:  http://localhost:8000/docs"
echo ""
echo "  Demo Credentials:"
echo "    Admin   → (open /?admin=1)  muthuselvik234@gmail.com / admin123"
echo "    Waiter  → waiter1 / w123"
echo "    Chef    → chef1   / c123"
echo "    Cashier → cash1   / ca123"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "  Press Ctrl+C to stop all services"
echo ""

# Wait and cleanup on exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping services...${NC}"
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo -e "${GREEN}✓ All services stopped${NC}"
    exit 0
}

trap cleanup SIGINT SIGTERM
wait

@echo off
title RestroManager - Hotel Management System

echo.
echo  ==========================================
echo    RestroManager - Hotel Management System
echo  ==========================================
echo.

:: Check Python
set "PY_CMD="
py -3.11 --version >nul 2>&1
if %errorlevel% equ 0 (
    set "PY_CMD=py -3.11"
) else (
    py -3.12 --version >nul 2>&1
    if %errorlevel% equ 0 (
        set "PY_CMD=py -3.12"
    )
)
if "%PY_CMD%"=="" (
    echo [ERROR] Python 3.11 or 3.12 not found.
    echo Install Python 3.11+ from python.org and make sure the Python Launcher ^(py^) is available.
    pause
    exit /b 1
)
echo [OK] Python found: %PY_CMD%

:: Check Node
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Install Node.js 18+ from nodejs.org
    pause
    exit /b 1    
)    
echo [OK] Node.js found

echo.
echo Starting Backend...
cd backend

:: Create venv
if not exist "venv" (
    echo Creating virtual environment...
    %PY_CMD% -m venv venv
)

:: Install deps
call venv\Scripts\activate
venv\Scripts\python.exe -m pip install -U pip setuptools wheel
venv\Scripts\python.exe -m pip install -U -r requirements.txt

:: Sanity check imports (detect broken wheels like pydantic-core)
venv\Scripts\python.exe -c "import fastapi, sqlalchemy, pydantic, pydantic_core" >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Backend dependencies are installed but failed to import.
    echo This usually happens if pip could not download the correct wheels (firewall/proxy) or a mixed Python version install occurred.
    echo Fix: delete backend\\venv and re-run start.bat after ensuring internet access for pip.
    echo.
    pause
    exit /b 1
)

:: Seed DB (safe to run multiple times)
echo Seeding demo data (if needed)...
venv\Scripts\python.exe seed.py >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARN] Full seed failed (deps missing). Using offline seed...
    %PY_CMD% seed_sqlite.py
)

:: Start backend
start "RestroManager Backend" cmd /k "venv\Scripts\activate && venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"
echo [OK] Backend starting at http://localhost:8000

cd ..

echo.
echo Starting Frontend...
cd frontend

:: Install npm deps
if not exist "node_modules" (
    echo Installing npm packages...
    npm install
)

:: Start frontend
start "RestroManager Frontend" cmd /k "npm run dev"
echo [OK] Frontend starting at http://localhost:5173

cd ..

echo.
echo  ==========================================
echo    RestroManager is starting!
echo.
echo    Frontend:  http://localhost:5173
echo    Backend:   http://localhost:8000
echo    API Docs:  http://localhost:8000/docs
echo.
echo    Demo Credentials:
echo      Admin   ^> (open /?admin=1)  muthuselvik234@gmail.com / admin123
echo      Waiter  ^> waiter1 / w123
echo      Chef    ^> chef1   / c123
echo      Cashier ^> cash1   / ca123
echo  ==========================================
echo.
echo Two terminal windows opened. Close them to stop.
pause

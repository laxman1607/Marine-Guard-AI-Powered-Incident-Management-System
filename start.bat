@echo off
REM Ocean Incident Management System - Windows Startup Script

echo 🌊 Starting Ocean Incident Management System...

REM Start Backend
echo 📡 Starting FastAPI Backend...
cd backend

REM Check if virtual environment exists
if not exist "venv" (
    echo 📦 Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Install dependencies
echo 📥 Installing Python dependencies...
pip install -r requirements.txt

REM Check if models exist, train if not
if not exist "models\threat_model.pkl" (
    echo 🤖 Training ML models...
    python train_models.py
) else (
    echo ✅ ML models found
)

REM Start backend server
echo 🚀 Starting backend server on port 8000...
start "Backend Server" cmd /k "uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

REM Wait for backend to start
timeout /t 3 >nul

REM Start Frontend
echo 🎨 Starting React Frontend...
cd ..\frontend

REM Install dependencies
echo 📥 Installing Node.js dependencies...
call npm install

REM Start frontend server
echo 🚀 Starting frontend development server...
start "Frontend Server" cmd /k "npm run dev"

echo.
echo 🎉 Ocean Incident Management System is ready!
echo 📊 Backend API: http://localhost:8000
echo 🌐 Frontend App: http://localhost:3000  
echo 📖 API Docs: http://localhost:8000/docs
echo.
echo Press any key to continue...
pause >nul
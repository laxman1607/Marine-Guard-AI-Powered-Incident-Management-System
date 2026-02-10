#!/bin/bash

# Ocean Incident Management System - Startup Script
echo "🌊 Starting Ocean Incident Management System..."

# Function to check if a port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        echo "⚠️  Port $1 is already in use"
        return 1
    else
        return 0
    fi
}

# Start Backend
echo "📡 Starting FastAPI Backend..."
cd backend

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python -m venv venv
fi

# Activate virtual environment (Linux/Mac)
if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
# Windows
elif [ -f "venv/Scripts/activate" ]; then
    source venv/Scripts/activate
fi

# Install dependencies
echo "📥 Installing Python dependencies..."
pip install -r requirements.txt

# Check if models exist, train if not
if [ ! -f "models/threat_model.pkl" ] || [ ! -f "models/severity_model.pkl" ]; then
    echo "🤖 Training ML models..."
    python train_models.py
else
    echo "✅ ML models found"
fi

# Start backend server
echo "🚀 Starting backend server on port 8000..."
if check_port 8000; then
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
    BACKEND_PID=$!
    echo "✅ Backend started (PID: $BACKEND_PID)"
else
    echo "❌ Cannot start backend - port 8000 in use"
    exit 1
fi

# Wait for backend to start
sleep 3

# Start Frontend
echo "🎨 Starting React Frontend..."
cd ../frontend

# Install dependencies
echo "📥 Installing Node.js dependencies..."
npm install

# Start frontend server
echo "🚀 Starting frontend development server..."
if check_port 3000; then
    npm run dev &
    FRONTEND_PID=$!
    echo "✅ Frontend started (PID: $FRONTEND_PID)"
else
    echo "❌ Cannot start frontend - port 3000 in use"
fi

echo ""
echo "🎉 Ocean Incident Management System is ready!"
echo "📊 Backend API: http://localhost:8000"
echo "🌐 Frontend App: http://localhost:3000"
echo "📖 API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all servers"

# Wait for interrupt
trap 'echo "🛑 Stopping servers..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0' INT
wait
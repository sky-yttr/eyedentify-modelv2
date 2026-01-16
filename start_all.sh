#!/bin/bash

# Configuration
BACKEND_CMD="python3 app_flask.py"
FRONTEND_CMD="npm run dev"

echo "===================================================="
echo "🔷 IRIS Recognition System - Startup Script (Linux/Mac)"
echo "===================================================="
echo ""

# Function to clean up on exit
cleanup() {
    echo ""
    echo "🛑 Stopping services..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    echo "✅ Services stopped."
    exit
}

# Trap Ctrl+C (SIGINT)
trap cleanup INT

# 1. Start Flask Backend
echo "📡 Starting Backend (Port 5000)..."
$BACKEND_CMD &
BACKEND_PID=$!

# Wait for backend to initialize
echo "⏳ Waiting for backend to initialize..."
sleep 5

# 2. Start React Frontend
echo "🎨 Starting Frontend (Port 5173)..."
$FRONTEND_CMD &
FRONTEND_PID=$!

echo ""
echo "✨ All systems running!"
echo "----------------------------------------------------"
echo "🌐 Frontend: http://localhost:5173"
echo "📡 Backend:  http://localhost:5000"
echo "----------------------------------------------------"
echo "💡 Press Ctrl+C to stop all services."
echo ""

# Wait for background processes
wait

# 🚀 How to Run the IRIS Recognition System

## ⚡ Two Servers Required

This system uses **two separate servers** that work together:

```
┌─────────────────────────────────────────────┐
│  React Frontend (Vite)                      │
│  Port: 5173                                 │
│  http://localhost:5173                      │
│  - User Interface (UI)                      │
│  - Login page, enrollment pages, etc.       │
└─────────────────────────────────────────────┘
                    ↕ (API calls)
┌─────────────────────────────────────────────┐
│  Python Flask Backend                       │
│  Port: 5000                                 │
│  http://localhost:5000                      │
│  - IRIS scanning (MobileNetV2)              │
│  - Database (SQLite)                        │
│  - Admin authentication                     │
│  - Photo upload                             │
└─────────────────────────────────────────────┘
```

**Both must run at the same time!**

---

## 📋 Quick Start (First Time Setup)

### Terminal 1: Backend Setup

```bash
# Install Python dependencies (ONCE)
pip install -r requirements.txt

# Create admin user (ONCE)
python setup_admin.py
# Default: admin / admin123

# Start Flask backend
python app_flask.py
```

**Keep this terminal open!** Backend runs on **port 5000**

---

### Terminal 2: Frontend Setup

Open a **new terminal** (keep Terminal 1 running):

```bash
# Install Node.js dependencies (ONCE)
npm install

# Start React/Vite frontend
npm run dev
```

**Keep this terminal open too!** Frontend runs on **port 5173**

---

## 🌐 Access the System

Once both servers are running:

1. **Open browser:** `http://localhost:5173`
2. **Login with:** `admin` / `admin123`
3. **Start using the system!**

---

## 🔧 Development Workflow

### Typical Daily Startup

**Terminal 1 (Backend):**
```bash
cd /path/to/website
python app_flask.py
```

**Terminal 2 (Frontend):**
```bash
cd /path/to/website
npm run dev
```

**Browser:**
- Open `http://localhost:5173`

---

## ✅ Verify Both Servers

### Check Backend (Port 5000)
```bash
curl http://localhost:5000/api/citizens
```
Expected: `{"success":true,"citizens":[]}`

### Check Frontend (Port 5173)
Open browser to `http://localhost:5173`
- Should see React app
- Should see login page

---

## 🛑 How to Stop

**Stop Backend:**
- Press `Ctrl+C` in Terminal 1

**Stop Frontend:**
- Press `Ctrl+C` in Terminal 2

---

## 🐛 Troubleshooting

### "Backend not responding"

**Check if Flask is running:**
```bash
# Should show process on port 5000
netstat -ano | findstr :5000   # Windows
lsof -i :5000                   # Linux/Mac
```

**Solution:** Start Flask in Terminal 1

---

### "Frontend not loading"

**Check if Vite is running:**
```bash
# Should show process on port 5173
netstat -ano | findstr :5173   # Windows
lsof -i :5173                   # Linux/Mac
```

**Solution:** Run `npm run dev` in Terminal 2

---

### "Cannot connect to backend"

**Frontend shows errors like:**
- "Failed to fetch"
- "Network error"
- "CORS error"

**Solution:**
1. Verify Flask is running on port 5000
2. Check `vite.config.ts` has proxy configured
3. Restart both servers

---

## 📦 One-Command Startup (Advanced)

### Option 1: Use `concurrently` (npm package)

**Install:**
```bash
npm install -D concurrently
```

**Add to `package.json`:**
```json
{
  "scripts": {
    "dev": "vite",
    "dev:backend": "python app_flask.py",
    "dev:all": "concurrently \"npm run dev\" \"npm run dev:backend\""
  }
}
```

**Run both:**
```bash
npm run dev:all
```

---

### Option 2: Batch Script (Windows)

Create `start_all.bat`:
```batch
@echo off
echo Starting IRIS Recognition System...
echo.

start "Flask Backend" cmd /k python app_flask.py
timeout /t 3
start "React Frontend" cmd /k npm run dev

echo.
echo Both servers starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:5173
echo.
echo Press Ctrl+C in each window to stop.
```

**Run:**
```bash
./start_all.bat
```

---

### Option 3: Shell Script (Linux/Mac)

Create `start_all.sh`:
```bash
#!/bin/bash

echo "Starting IRIS Recognition System..."
echo ""

# Start backend in background
python app_flask.py &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start frontend in background
npm run dev &
FRONTEND_PID=$!

echo ""
echo "Both servers running!"
echo "Backend: http://localhost:5000 (PID: $BACKEND_PID)"
echo "Frontend: http://localhost:5173 (PID: $FRONTEND_PID)"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
```

**Make executable and run:**
```bash
chmod +x start_all.sh
./start_all.sh
```

---

## 🔍 What Each Server Does

### Backend (Flask - Port 5000)

**Responsibilities:**
- IRIS scanning with camera
- MobileNetV2 AI processing
- Database operations (SQLite)
- Admin authentication
- Photo storage
- WebSocket for real-time scanning

**You'll see in terminal:**
```
✅ Citizens database initialized (iris_app.db)
✅ Admin database initialized (admin_app.db)
🔷 IRIS Recognition System - Flask Server
📡 WebSocket: Enabled (auto-scanning)
🌐 Server: http://0.0.0.0:5000
```

---

### Frontend (Vite - Port 5173)

**Responsibilities:**
- User interface (React components)
- Login page
- Enrollment wizard
- Citizens list
- Identification page
- Communicates with Flask via API

**You'll see in terminal:**
```
VITE v4.5.0  ready in 2000 ms

➜  Local:   http://localhost:5173/
➜  Network: http://192.168.1.x:5173/
```

---

## 📊 Architecture Diagram

```
┌────────────────────────────────────────────────────────┐
│                      USER                              │
│                  (Web Browser)                         │
│              http://localhost:5173                     │
└────────────────────────────────────────────────────────┘
                        │
                        │ Views pages, submits forms
                        ▼
┌────────────────────────────────────────────────────────┐
│              React Frontend (Vite)                     │
│                  Port: 5173                            │
│  ┌──────────────────────────────────────────────────┐ │
│  │  Login Page          Enrollment Pages            │ │
│  │  Citizens List       Identification Page         │ │
│  │  Dashboard           Settings                     │ │
│  └──────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
                        │
                        │ HTTP/WebSocket API calls
                        ▼
┌────────────────────────────────────────────────────────┐
│              Flask Backend (Python)                    │
│                  Port: 5000                            │
│  ┌──────────────────────────────────────────────────┐ │
│  │  Admin Auth      Photo Upload    IRIS Scanning   │ │
│  │  Database CRUD   MobileNetV2     WebSocket       │ │
│  └──────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
                        │
                        ▼
              ┌─────────────────┐
              │  iris_app.db    │  (Citizens)
              │  admin_app.db   │  (Admins)
              │  uploads/       │  (Photos)
              └─────────────────┘
```

---

## ⚙️ Summary

**Before (Old Setup):**
- Only `npm run dev` (Supabase cloud backend)

**Now (Current Setup):**
- **Terminal 1:** `python app_flask.py` (local backend)
- **Terminal 2:** `npm run dev` (frontend)
- **Both required!**

**Why two servers?**
- Separation of concerns (frontend UI vs backend logic)
- Easier development (change frontend without restarting backend)
- Production flexibility (can deploy separately)
- Security (backend can be on different server)

---

## 🎯 Quick Reference

| What | Command | Port | URL |
|------|---------|------|-----|
| Backend | `python app_flask.py` | 5000 | http://localhost:5000 |
| Frontend | `npm run dev` | 5173 | http://localhost:5173 |
| Use System | Open browser | - | http://localhost:5173 |

**Remember: Run BOTH servers simultaneously!**

---

*Last Updated: 2025-12-23*

# ⚡ Quick Start Guide - IRIS Recognition System

## 🚀 Get Started in 5 Minutes

This guide will help you set up and run the IRIS recognition system on your Jetson Nano.

---

## 📋 Prerequisites

- ✅ **Jetson Nano** with JetPack installed
- ✅ **Intel RealSense D435i camera** (or compatible webcam)
- ✅ **Python 3.8+** installed
- ✅ **Node.js 18+** installed (for frontend)
- ✅ Internet connection (for installing dependencies)

---

## 🔧 Backend Setup (Python Flask)

### Step 1: Install Python Dependencies

```bash
cd /path/to/website
pip install -r requirements.txt
```

**Note:** If `pyrealsense2` fails on Jetson, you may need to build from source or skip if using regular webcam.

### Step 2: Create Admin User

```bash
python setup_admin.py
```

**Default credentials created:**
- Username: `admin`
- Password: `admin123`
- **⚠️ CHANGE THIS PASSWORD IMMEDIATELY!**

### Step 3: Start Flask Server

```bash
python app_flask.py
```

**Expected output:**
```
✅ Citizens database initialized (iris_app.db)
✅ Admin database initialized (admin_app.db)
🔷 IRIS Recognition System - Flask Server
📡 WebSocket: Enabled (auto-scanning)
🌐 Server: http://0.0.0.0:5000
```

**Test backend:** Open browser to `http://localhost:5000/video_feed` (should show camera feed)

---

## 🎨 Frontend Setup (React Vite)

### Step 4: Install Node Dependencies

```bash
npm install
```

**Note:** This will take a few minutes on Jetson Nano.

### Step 5: Start Development Server

```bash
npm run dev
```

**Expected output:**
```
VITE v4.5.0  ready in 2000 ms
➜  Local:   http://localhost:5173/
➜  Network: http://192.168.1.x:5173/
```

**Test frontend:** Open browser to `http://localhost:5173`

---

## ✅ Verify Installation

### Check Backend
```bash
curl http://localhost:5000/api/citizens
```
Expected: `{"success":true,"citizens":[]}`

### Check Frontend
Open browser to `http://localhost:5173`
- Should see login page
- Use: `admin` / `admin123`

---

## 🔑 First-Time Login

1. Open frontend: `http://localhost:5173`
2. Click "Login" or navigate to login page
3. Enter credentials:
   - **Username:** `admin`
   - **Password:** `admin123`
4. 🎉 You're in!

---

## 📸 Enroll Your First Citizen

### Step-by-Step:

1. **Dashboard** → Click "Enroller un citoyen"

2. **Step 1: ID Photo**
   - Allow webcam access
   - Position face in frame
   - Click "Capture" button
   - Verify photo looks good
   - Click "Continuer"

3. **Step 2: IRIS Scan (Left Eye)**
   - Position left eye close to camera
   - **Just blink** - no button needed!
   - System auto-detects blink
   - Wait for "✅ Left eye captured"

4. **Step 3: IRIS Scan (Right Eye)**
   - Position right eye close to camera
   - **Just blink** again
   - Wait for "✅ Right eye captured"

5. **Step 4: Personal Information**
   - Fill in:
     - Prénoms (First names)
     - Nom (Last name)
     - Other optional fields
   - Click "Enrôler"

6. **Success!** 🎊
   - Citizen enrolled
   - CNI number generated
   - Ready for identification

---

## 🔍 Test Identification

1. **Dashboard** → Click "Identifier un citoyen"

2. **Position face** in front of camera

3. **Automatic scanning** - Detects either eye

4. **Match found!** → Shows citizen info

---

## ⚙️ Configuration

### Camera Settings

Edit `vision_utils.py` if camera not detected:
```python
# Line ~20: Change camera source
self.cap = cv2.VideoCapture(0)  # Change 0 to 1, 2, etc.
```

### Server Port

Edit `app_flask.py` to change port:
```python
# Line ~199
socketio.run(app, host='0.0.0.0', port=5000)  # Change 5000
```

### Frontend API URL

Edit `.env` in frontend (create if doesn't exist):
```env
VITE_API_URL=http://localhost:5000
VITE_WS_URL=http://localhost:5000
```

---

## 🐛 Troubleshooting

### Backend Issues

**Camera not working:**
```bash
# Test camera manually
python -c "import cv2; print(cv2.VideoCapture(0).isOpened())"
```

**Port already in use:**
```bash
# Kill process on port 5000
sudo lsof -t -i:5000 | xargs kill -9
```

**Database error:**
```bash
# Reset databases
rm iris_app.db admin_app.db
python setup_admin.py
```

### Frontend Issues

**npm install fails:**
```bash
# Clear cache and retry
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

**Cannot connect to backend:**
- Check Flask server is running: `curl http://localhost:5000/api/citizens`
- Check CORS is enabled in `app_flask.py` (it is by default)
- Verify proxy in `vite.config.ts`

**Supabase errors:**
- Remove Supabase imports from `src/services/`
- Remove `@supabase/supabase-js` from `package.json`

---

## 📚 Next Steps

### Security Hardening

1. **Change admin password:**
   ```python
   from database import *
   init_db()
   add_admin('newadmin', 'strong_password_here', 'admin@example.com')
   ```

2. **Update Flask secret key** in `app_flask.py`:
   ```python
   app.config['SECRET_KEY'] = 'CHANGE-THIS-TO-RANDOM-STRING'
   ```

3. **Enable HTTPS** for production deployment

### Deployment

**Option 1: Systemd Service (recommended)**
```bash
sudo nano /etc/systemd/system/iris-backend.service
# Add:
# [Service]
# ExecStart=/usr/bin/python3 /path/to/app_flask.py
# ...

sudo systemctl enable iris-backend
sudo systemctl start iris-backend
```

**Option 2: Docker**
```bash
docker build -t iris-system .
docker run -p 5000:5000 --device=/dev/video0 iris-system
```

**Option 3: Gunicorn**
```bash
gunicorn -c gunicorn_config.py wsgi:app
```

---

## 📞 Support

If you encounter issues:
1. Check `CLEANUP_SUMMARY.md` for architecture details
2. Review `FILES_TO_DELETE.md` for cleanup info
3. Check Flask server logs for errors
4. Verify camera permissions

---

## 🎯 Features Checklist

After setup, you should have:

- ✅ Admin authentication system
- ✅ Photo-based citizen enrollment
- ✅ Dual-eye IRIS scanning (auto blink detection)
- ✅ Real-time identification (1:N matching)
- ✅ Citizen database management
- ✅ WebSocket real-time feedback
- ✅ Camera video feed
- ✅ RESTful API for all operations

---

**🎉 Congratulations! Your IRIS Recognition System is ready!**

---

*Last Updated: 2025-12-23*
*Version: 1.0.0*

# Files to Delete - IRIS Recognition Project Cleanup

This document lists all unnecessary files to be deleted during the cleanup process.

## ⚠️ BACKUP REMINDER
Before deleting, ensure you have a backup of the entire project!

## Files to DELETE

### 1. Old HTML/JS Frontend (Superseded by React)

**Templates folder** - `templates/`:
- ❌ `templates/base.html`
- ❌ `templates/enroll.html`
- ❌ `templates/identify.html`  
- ❌ `templates/index.html`

**Static JavaScript** - `static/js/`:
- ❌ `static/js/enroll.js`
- ❌ `static/js/identify.js`
- ❌ `static/js/main.js`

**Static CSS** (if exists) - `static/css/`:
- ❌ `static/css/*` (entire folder if exists)

**Root HTML** - Conflicts with Vite:
- ❌ `index.html` (root level - Vite uses `public/index.html`)

### 2. Redundant Python Server Files

These appear to be duplicate/redundant implementations:

- ❌ `iris_server.py` - Separate RealSense server (functionality in app_flask.py)
- ❌ `realsense_server.py` - Duplicate RealSense handling
- ❌ `run.py` - Launcher script (redundant)
- ❌ `enroll_main.py` - Standalone enrollment CLI
- ❌ `main.py` - Standalone main CLI

**Check before deleting:** Verify these don't have unique functionality used elsewhere.

### 3. Modular Utility Files (If Integrated)

**Only delete if already integrated into `vision_utils.py`:**

- ⚠️ `enrollment.py` - Check if used
- ⚠️ `feature_extraction.py` - Check if used
- ⚠️ `matching.py` - Check if used
- ⚠️ `normalization.py` - Check if used
- ⚠️ `segmentation.py` - Check if used

**Action:** First grep these imports in `vision_utils.py`, `app_flask.py` to confirm they're not imported.

### 4. Documentation/Debug Files

- ❌ `readme (2).md` - Duplicate README
- ⚠️ `understanding.md` - Development notes (optional delete, might be useful)
- ⚠️ `visualize_iris_code.py` - Debug tool (optional delete)

### 5. Node.js (Already Deleted)

✅ `node_modules/` - Already deleted (good!)

## Files to KEEP

### Backend (Python)
- ✅ `app_flask.py` - **UPDATED** Main Flask server
- ✅ `database.py` - **UPDATED** Dual-database system
- ✅ `vision_utils.py` - Vision engine
- ✅ `setup_admin.py` - **NEW** Admin setup script
- ✅ `iris_app.db` - Citizens database
- ✅ `admin_app.db` - **NEW** Admin database (created on init)
- ✅ `mobilenetv2.onnx` - AI model
- ✅ `iris_semseg_upp_scse_mobilenetv2.onnx` - Segmentation model
- ✅ `haarcascade_eye.xml` - Eye detection
- ✅ `requirements.txt` - **UPDATED** Python dependencies
- ✅ `gunicorn_config.py` - Production config
- ✅ `wsgi.py` - WSGI entry point
- ✅ `setup.bat` - Windows setup

### Frontend (Vite + React + TypeScript)
- ✅ `src/` - **NEEDS UPDATE** React source code
- ✅ `public/` - Public assets
- ✅ `package.json` - **NEEDS UPDATE** Remove Supabase
- ✅ `package-lock.json` - Lock file
- ✅ `vite.config.ts` - **NEEDS UPDATE** Add proxy
- ✅ `tailwind.config.js` - Tailwind config
- ✅ `postcss.config.js` - PostCSS config
- ✅ `tsconfig.json` - TypeScript config
- ✅ `tsconfig.node.json` - TypeScript node config

### Documentation/Config
- ✅ `README.md` - **NEEDS UPDATE** Update architecture docs
- ✅ `.gitattributes` - Git config

## Deletion Strategy

### Phase 1: Safe Deletes (100% Certain)
1. `templates/` folder
2. `static/js/` folder
3. `static/css/` folder (if exists)
4. Root `index.html`
5. `readme (2).md`

### Phase 2: Check Imports (Verify First)
1. Grep/search for imports of utility files
2. Delete only if not imported anywhere

### Phase 3: Test & Verify
1. Delete redundant server files after testing
2. Keep debug tools until final verification

## Cleanup Commands

### Windows PowerShell:
```powershell
# Phase 1: Safe deletes
Remove-Item -Recurse -Force templates
Remove-Item -Recurse -Force static\js
Remove-Item -Force index.html
Remove-Item -Force "readme (2).md"

# Check if CSS exists
if (Test-Path static\css) { Remove-Item -Recurse -Force static\css }

# Phase 2: After verification
Remove-Item -Force iris_server.py
Remove-Item -Force realsense_server.py
Remove-Item -Force run.py
Remove-Item -Force enroll_main.py
Remove-Item -Force main.py
```

### Linux/Mac:
```bash
# Phase 1
rm -rf templates/
rm -rf static/js/
rm -f index.html
rm -f "readme (2).md"

# Optional
rm -rf static/css/

# Phase 2
rm -f iris_server.py realsense_server.py run.py enroll_main.py main.py
```

## Post-Cleanup Checklist

- [ ] Verify Flask server starts: `python app_flask.py`
- [ ] Verify admin creation: `python setup_admin.py`
- [ ] Verify React builds: `npm install && npm run dev`
- [ ] Test enrollment workflow end-to-end
- [ ] Test identification workflow
- [ ] Commit cleaned codebase to git

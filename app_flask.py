"""
Enhanced Flask server for IRIS Recognition System
- Admin authentication
- Photo upload support
- RESTful API for React frontend
- Auto-scanning via blink detection (WebSocket)
"""

from flask import Flask, render_template, request, jsonify, Response, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import cv2
import numpy as np
import threading
import pickle
import base64
import time
import atexit
import os
import uuid
from werkzeug.utils import secure_filename

from vision_utils import VisionEngine
from database import (
    init_db, 
    # Citizens functions
    add_citizen, get_all_citizens, get_citizen_by_id, get_citizen_by_cni,
    get_all_iris_codes, update_citizen_last_seen, delete_citizen,
    log_operation, get_operations, get_operation_stats,
    # Admin functions  
    add_admin, authenticate_admin, get_admin_by_token, logout_admin,
    # Legacy compatibility
    add_user, get_all_users, update_last_seen, delete_user
)

app = Flask(__name__)
app.config['SECRET_KEY'] = 'high-security-iris-2025-change-in-production'
app.config['UPLOAD_FOLDER'] = 'uploads/photos'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

CORS(app, supports_credentials=True)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Ensure upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Initialize databases
init_db()

# Global state
vision_engine = None
engine_lock = threading.Lock()
enrollment_sessions = {}  # Store temp enrollment data: {session_id: {photo_path, left_vec, right_vec, ...}}
scan_active = False
scan_thread = None
scan_lock = threading.Lock()
latest_tracking = {"left": None, "right": None, "found": False}
verification_buffer = []

def get_engine():
    """Lazy-load vision engine"""
    global vision_engine
    with engine_lock:
        if vision_engine is None:
            vision_engine = VisionEngine(enable_camera=True)
        return vision_engine

@atexit.register
def cleanup():
    """Cleanup vision engine on shutdown"""
    global vision_engine
    if vision_engine:
        vision_engine.cleanup()

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# ================= API STATUS / REDIRECT =================

@app.route('/')
def index():
    return jsonify({
        'status': 'online',
        'message': 'IRIS Backend API is running. Please access the frontend at http://localhost:3000',
        'endpoints': {
            'citizens': '/api/citizens',
            'auth': '/api/auth/login',
            'video': '/video_feed'
        }
    })

# ================= ADMIN AUTHENTICATION API =================

@app.route('/api/auth/login', methods=['POST'])
def admin_login():
    """Admin login endpoint"""
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'error': 'Username and password required'}), 400
    
    admin_data = authenticate_admin(username, password)
    
    if not admin_data:
        return jsonify({'success': False, 'error': 'Invalid credentials'}), 401
    
    return jsonify({
        'success': True,
        'user': {
            'id': admin_data['id'],
            'username': admin_data['username'],
            'email': admin_data['email'],
            'fullName': admin_data['full_name'],
            'role': admin_data['role']
        },
        'token': admin_data['session_token']
    })

@app.route('/api/auth/logout', methods=['POST'])
def admin_logout():
    """Admin logout endpoint"""
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    if token:
        logout_admin(token)
    return jsonify({'success': True})

@app.route('/api/auth/me', methods=['GET'])
def get_current_admin():
    """Get current admin from token"""
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    
    if not token:
        return jsonify({'success': False, 'error': 'No token provided'}), 401
    
    admin_data = get_admin_by_token(token)
    
    if not admin_data:
        return jsonify({'success': False, 'error': 'Invalid or expired token'}), 401
    
    return jsonify({
        'success': True,
        'user': {
            'id': admin_data['id'],
            'username': admin_data['username'],
            'email': admin_data['email'],
            'fullName': admin_data['full_name'],
            'role': admin_data['role']
        }
    })

# ================= VIDEO FEED =================

def generate_frames(stream_type='ir'):
    """Generate video frames from camera"""
    global latest_tracking
    engine = get_engine()
    frame_count = 0
    try:
        while True:
            frame = engine.get_frame(stream_type)
            if frame is None:
                time.sleep(0.1)
                continue

            # Skip AI for color/photo mode as requested by user
            if stream_type == 'color':
                disp = frame
            else:
                # Iris mode: Tracking + Enhancement
                l, r, found = engine.track_eyes(frame)
                latest_tracking = {"left": l, "right": r, "found": found}

                disp = engine.enhance_image(frame)
                if len(disp.shape) == 2:
                    disp = cv2.cvtColor(disp, cv2.COLOR_GRAY2BGR)

                if found:
                    for eye in [l, r]:
                        if eye:
                            color = (0, 255, 0) if eye[3] > 0.18 else (255, 255, 0)
                            cv2.circle(disp, (eye[0], eye[1]), eye[2], color, 2)

            # Encode and yield
            try:
                ret, buffer = cv2.imencode('.jpg', disp, [cv2.IMWRITE_JPEG_QUALITY, 80])
                if not ret:
                    continue
                frame_bytes = buffer.tobytes()
                
                # Small delay for the first frame to avoid AssertionError on some WSGI servers
                if frame_count == 0:
                    time.sleep(0.2)
                
                frame_count += 1
                    
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            except Exception as e:
                print(f"❌ Frame encoding error: {e}")
                continue

            time.sleep(0.06) # Slightly slower for network stability
    except GeneratorExit:
        print("💡 GeneratorExit: Video stream closed by client")
    except Exception as e:
        print(f"❌ generate_frames error: {e}")
        # Yield an error frame or just exit
        pass

@app.route('/video_feed')
def video_feed():
    """Video stream route with optional mode parameter"""
    stream_type = request.args.get('stream', 'ir')
    return Response(generate_frames(stream_type), 
                    mimetype='multipart/x-mixed-replace; boundary=frame')

# ================= PHOTO UPLOAD API =================

@app.route('/api/enroll/photo', methods=['POST'])
def upload_photo():
    """Upload ID photo for enrollment"""
    if 'photo' not in request.files:
        return jsonify({'success': False, 'error': 'No photo file provided'}), 400
    
    file = request.files['photo']
    session_id = request.form.get('session_id')
    
    if not session_id:
        session_id = str(uuid.uuid4())
    
    if file.filename == '':
        return jsonify({'success': False, 'error': 'Empty filename'}), 400
    
    if file and allowed_file(file.filename):
        # Generate unique filename
        ext = file.filename.rsplit('.', 1)[1].lower()
        filename = f"{session_id}_{int(time.time())}.{ext}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        
        file.save(filepath)
        
        # Store photo path in session
        if session_id not in enrollment_sessions:
            enrollment_sessions[session_id] = {}
        enrollment_sessions[session_id]['photo_path'] = filepath
        
        return jsonify({
            'success': True,
            'session_id': session_id,
            'photo_path': filepath,
            'photo_url': f'/api/photos/{filename}'
        })
    
    return jsonify({'success': False, 'error': 'Invalid file type'}), 400

@app.route('/api/photos/<filename>')
def serve_photo(filename):
    """Serve uploaded photos"""
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# ================= IRIS SCANNING (WebSocket Auto-Scan) =================

def background_scanner(session_id, eye_side, mode='enroll'):
    """
    Background thread for auto IRIS scanning with blink detection
    No manual "Start Scan" button - auto-detects blink
    """
    global scan_active, verification_buffer
    engine = get_engine()
    blink_ready = False
    verification_buffer = []
    
    # Pre-cache DB vectors for identification
    cached_db = get_all_iris_codes() if mode == 'identify' else []

    print(f"📡 Auto-Scanner Active: {mode}, eye: {eye_side}")
    
    while scan_active:
        time.sleep(0.08)  # ~12 FPS for Jetson Nano
        raw = engine.get_frame()
        if raw is None:
            continue
        
        track = engine.track_eyes(raw)
        if not track[2]:  # No face detected
            verification_buffer = []
            socketio.emit('scan_status', {'val': 0, 'msg': 'Position your face'})
            continue

        # ===== IDENTIFICATION MODE (Check any visible eye) =====
        if mode == 'identify':
            visible_eyes = []
            if track[0]: visible_eyes.append(('left', track[0]))
            if track[1]: visible_eyes.append(('right', track[1]))
            
            if not visible_eyes:
                socketio.emit('scan_status', {'val': 10, 'msg': 'Show your eyes'})
                continue
            
            best_frame_score = 0
            best_frame_citizen = None
            best_eye_side = None

            for eye_name, eye_data in visible_eyes:
                cx, cy, r, ear = eye_data
                pad = int(r * 4.5)
                crop = raw[max(0,cy-pad):min(raw.shape[0],cy+pad), 
                          max(0,cx-pad):min(raw.shape[1],cx+pad)]
                vector = engine.extract_eye_vector(crop)
                
                if vector is not None:
                    for citizen in cached_db:
                        for db_vec in citizen['vectors']:
                            score = engine.compare_eyes(vector, db_vec)
                            if score > best_frame_score:
                                best_frame_score = score
                                best_frame_citizen = citizen
                                best_eye_side = eye_name

            # Matching threshold: 0.89 (balanced for accuracy)
            if best_frame_score > 0.89:
                verification_buffer.append(best_frame_citizen['id'])
            else:
                verification_buffer.append(None)

            # Require 2 out of last 3 frames to match
            if len(verification_buffer) >= 3:
                recent = verification_buffer[-3:]
                matches = [x for x in recent if x is not None]
                
                if len(matches) >= 2 and all(x == matches[0] for x in matches):
                    # IDENTIFICATION SUCCESS
                    citizen_id = matches[0]
                    update_citizen_last_seen(citizen_id)
                    
                    citizen_detail = get_citizen_by_id(citizen_id)
                    
                    socketio.emit('identify_result', {
                        'success': True,
                        'matched': True,
                        'citizen': {
                            'id': citizen_id,
                            'name': best_frame_citizen['name'],
                            'cedeaonumber': best_frame_citizen.get('cedeaonumber'),
                            'prenoms': citizen_detail.get('prenoms'),
                            'nom': citizen_detail.get('nom'),
                            'photo_path': citizen_detail.get('photo_path')
                        },
                        'confidence': round(best_frame_score * 100, 1),
                        'eye_used': best_eye_side
                    })
                    
                    # LOG IDENTIFICATION
                    log_operation('Identification', 'Automated Iris Scanner', 'succès', 
                                  best_frame_citizen.get('cedeaonumber'), 2.5, 
                                  {'confidence': best_frame_score, 'eye': best_eye_side})
                    
                    scan_active = False
                    break
            
            # Keep buffer manageable
            if len(verification_buffer) > 5:
                verification_buffer = verification_buffer[-3:]
            
            socketio.emit('scan_status', {
                'val': min(50, int(best_frame_score * 100)), 
                'msg': f'Scanning... (conf: {best_frame_score*100:.1f}%)'
            })
            continue

        # ===== ENROLLMENT MODE (Blink Detection) =====
        if mode == 'enroll':
            eye = track[0] if eye_side == 'left' else track[1]
            if not eye:
                socketio.emit('scan_status', {
                    'val': 5, 
                    'msg': f'Show your {eye_side} eye'
                })
                continue
            
            # Blink detection logic
            ear = eye[3]  # Eye aspect ratio
            if ear < 0.16:
                blink_ready = True
                socketio.emit('scan_status', {'val': 30, 'msg': 'Blink detected, keep eyes open...'})
            
            if blink_ready and ear > 0.22:
                # Capture iris after blink
                cx, cy, r, _ = eye
                pad = int(r * 4.5)
                crop = raw[max(0,cy-pad):min(raw.shape[0],cy+pad), 
                          max(0,cx-pad):min(raw.shape[1],cx+pad)]
                vector = engine.extract_eye_vector(crop)
                
                if vector is not None:
                    if session_id not in enrollment_sessions:
                        enrollment_sessions[session_id] = {}
                    enrollment_sessions[session_id][f'{eye_side}_vec'] = vector
                    
                    socketio.emit('iris_result', {
                        'success': True,
                        'eye_side': eye_side,
                        'message': f'{eye_side.capitalize()} eye iris captured!'
                    })
                    scan_active = False
                    break
                else:
                    blink_ready = False
                    socketio.emit('scan_status', {'val': 20, 'msg': 'Capture failed, try again'})
            else:
                if not blink_ready:
                    socketio.emit('scan_status', {'val': 15, 'msg': 'Blink to capture iris'})

@socketio.on('start_auto_scan')
def handle_start_auto_scan(data):
    """Start automatic iris scanning (triggered from frontend)"""
    global scan_active, scan_thread
    with scan_lock:
        scan_active = False
        if scan_thread and scan_thread.is_alive():
            scan_thread.join(0.5)
        scan_active = True
        scan_thread = threading.Thread(
            target=background_scanner,
            args=(data['session_id'], data['eye_side'], data.get('mode', 'enroll'))
        )
        scan_thread.start()

@socketio.on('stop_scan')
def handle_stop_scan():
    """Stop scanning"""
    global scan_active
    scan_active = False

# ================= ENROLLMENT API (Complete) =================

@app.route('/api/enroll/complete', methods=['POST'])
def complete_enrollment():
    """
    Complete citizen enrollment with photo + iris data
    Expects: session_id, prenoms, nom, and other citizen fields
    """
    try:
        data = request.json
        session_id = data.get('session_id')
        
        if not session_id or session_id not in enrollment_sessions:
            return jsonify({'success': False, 'error': 'Invalid session or no iris data'}), 400
        
        session_data = enrollment_sessions[session_id]
        
        if not session_data or 'left_vec' not in session_data:
            return jsonify({'success': False, 'error': 'Session non trouvée ou données iris manquantes'}), 400
            
        # Get enrolled_by from auth token
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        enrolled_by = None
        if token:
            admin_data = get_admin_by_token(token)
            if admin_data:
                enrolled_by = admin_data['id']

        # Handle missing CNI (for children/citizens without ID)
        cedeaonumber = data.get('cedeaonumber')
        if not cedeaonumber or cedeaonumber.strip() == '':
            # Auto-generate if missing
            year = datetime.now().year
            ts = int(time.time() * 1000)
            cedeaonumber = f"SN-{year}-{str(ts)[-6:]}"
            print(f"ℹ️ Auto-generating CNI for citizen: {cedeaonumber}")
        
        # Add citizen to database
        citizen_id = add_citizen(
            prenoms=data.get('prenoms', ''),
            nom=data.get('nom', ''),
            date_naissance=data.get('date_naissance'),
            lieu_naissance=data.get('lieu_naissance'),
            sexe=data.get('sexe'),
            age=data.get('age'),
            telephone=data.get('telephone'),
            email=data.get('email'),
            adresse=data.get('adresse'),
            profession=data.get('profession'),
            cedeaonumber=cedeaonumber,
            taille_cm=data.get('taille_cm'),
            photo_path=session_data.get('photo_path'),
            iris_code_left=session_data.get('left_vec'),
            iris_code_right=session_data.get('right_vec'),
            iris_quality_left=data.get('iris_quality_left', 0.95),
            iris_quality_right=data.get('iris_quality_right', 0.95),
            enrolled_by=enrolled_by
        )
        
        # LOG ENROLLMENT
        log_operation('Enrôlement', f'Admin {enrolled_by or "System"}', 'succès', 
                      data.get('cedeaonumber'), 45, {'mode': 'full'})
        
        # Clean up session
        del enrollment_sessions[session_id]
        
        return jsonify({
            'success': True,
            'citizen_id': citizen_id,
            'message': 'Citizen enrolled successfully'
        })
    
    except Exception as e:
        print(f"❌ Enrollment error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

# ================= CITIZENS API =================

@app.route('/api/citizens', methods=['GET'])
def get_citizens_list():
    """Get all citizens (without iris vectors)"""
    try:
        citizens = get_all_citizens()
        return jsonify({'success': True, 'citizens': citizens})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/citizens/<int:citizen_id>', methods=['GET'])
def get_citizen_details(citizen_id):
    """Get single citizen details (including iris data)"""
    try:
        citizen = get_citizen_by_id(citizen_id)
        if not citizen:
            return jsonify({'success': False, 'error': 'Citizen not found'}), 404
        
        # Don't send raw iris vectors to frontend
        citizen_safe = {k: v for k, v in citizen.items() if k not in ['iris_code_left', 'iris_code_right']}
        
        return jsonify({'success': True, 'citizen': citizen_safe})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/citizens/cni/<string:cni>', methods=['GET'])
def get_citizen_by_cni_api(cni):
    """Get single citizen details by CNI"""
    try:
        citizen = get_citizen_by_cni(cni)
        if not citizen:
            return jsonify({'success': False, 'error': 'Citizen not found'}), 404
        
        citizen_safe = {k: v for k, v in citizen.items() if k not in ['iris_code_left', 'iris_code_right']}
        return jsonify({'success': True, 'citizen': citizen_safe})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/citizens/<int:citizen_id>', methods=['DELETE'])
def delete_citizen_api(citizen_id):
    """Delete a citizen"""
    try:
        delete_citizen(citizen_id)
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ================= AUDIT & STATS API =================

@app.route('/api/stats', methods=['GET'])
def get_stats_api():
    """Get system statistics"""
    try:
        stats = get_operation_stats()
        return jsonify({'success': True, 'stats': stats})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/history', methods=['GET'])
def get_history_api():
    """Get operation history"""
    try:
        history = get_operations()
        return jsonify({'success': True, 'history': history})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/log_test', methods=['POST'])
def log_test_api():
    """Log an operation from frontend (manual)"""
    data = request.json
    log_operation(
        data.get('type'), data.get('agent'), data.get('result'),
        data.get('citizenCni'), data.get('duration'), data.get('details')
    )
    return jsonify({'success': True})

# ================= LEGACY API (for backward compatibility) =================

@app.route('/api/enroll', methods=['POST'])
def api_enroll_legacy():
    """Legacy enrollment endpoint"""
    try:
        d = request.json
        s = enrollment_sessions.get(d['session_id'])
        if not s:
            return jsonify({'success': False, 'error': 'No scan data'}), 400
        
        uid = add_user(
            d['name'], d.get('email','N/A'), d.get('role','Visitor'), 
            d.get('access_level','Low'), d.get('age',0), d.get('gender','O'), 
            d.get('address',''), s.get('left_vec'), s.get('right_vec')
        )
        
        del enrollment_sessions[d['session_id']]
        return jsonify({'success': True, 'user_id': uid})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/users', methods=['GET'])
def api_get_users_legacy():
    """Legacy users endpoint"""
    users = get_all_users()
    data = [{
        'id': u[0], 'name': u[1], 'email': u[2], 'role': u[3], 
        'access_level': u[4], 'last_seen': u[5], 'created_at': u[6], 
        'age': u[7], 'gender': u[8]
    } for u in users]
    return jsonify({'success': True, 'users': data})

@app.route('/api/users/<int:uid>', methods=['DELETE'])
def api_del_legacy(uid):
    """Legacy delete user endpoint"""
    delete_user(uid)
    return jsonify({'success': True})

# ================= SERVER START =================

if __name__ == '__main__':
    print("\n" + "="*50)
    print("🔷 IRIS Recognition System - Flask Server")
    print("="*50)
    print(f"📊 Databases: iris_app.db (citizens), admin_app.db (admins)")
    print(f"📡 WebSocket: Enabled (auto-scanning)")
    print(f"📁 Photo uploads: {app.config['UPLOAD_FOLDER']}")
    print(f"🌐 Server: http://0.0.0.0:5000")
    print("="*50 + "\n")
    
    socketio.run(
        app, 
        host='0.0.0.0', 
        port=5000, 
        debug=False, # Disable debug for cleaner network production streaming
        allow_unsafe_werkzeug=True, 
        use_reloader=False
    )
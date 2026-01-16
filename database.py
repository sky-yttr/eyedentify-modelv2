"""
Database module for IRIS Recognition System
Two-database architecture:
1. iris_app.db - Citizens/enrollment database (hybrid schema with biometrics)
2. admin_app.db - Admin authentication database
"""

import sqlite3
import pickle
import base64
import numpy as np
import bcrypt
import secrets
from datetime import datetime
from typing import Optional, Dict, List, Tuple

# Database file paths
CITIZENS_DB = "iris_app.db"
ADMIN_DB = "admin_app.db"

# ================= DATABASE INITIALIZATION =================

def init_db():
    """Initialize both databases with proper schemas"""
    
    # Initialize Citizens Database
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS citizens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            
            -- Personal Information
            prenoms TEXT NOT NULL,
            nom TEXT NOT NULL,
            date_naissance DATE,
            lieu_naissance TEXT,
            sexe CHAR(1),
            age INTEGER,
            
            -- Contact & Address
            telephone TEXT,
            email TEXT,
            adresse TEXT,
            
            -- Professional/Identity
            profession TEXT,
            cedeaonumber TEXT UNIQUE,
            taille_cm INTEGER,
            
            -- Biometric Data
            photo_path TEXT,
            iris_code_left BLOB,
            iris_code_right BLOB,
            iris_quality_left REAL DEFAULT 0.0,
            iris_quality_right REAL DEFAULT 0.0,
            
            -- Metadata
            enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            enrolled_by INTEGER,
            
            -- Legacy fields (for compatibility)
            role TEXT DEFAULT 'Citizen',
            access_level TEXT DEFAULT 'Standard'
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS operations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL, -- 'Enrôlement' or 'Identification'
            agent TEXT,
            result TEXT, -- 'succès' or 'échec'
            citizen_cni TEXT,
            duration REAL,
            details TEXT, -- JSON details
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()
    print("✅ Citizens database initialized (iris_app.db)")
    
    # Initialize Admin Database
    conn = sqlite3.connect(ADMIN_DB)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            full_name TEXT,
            role TEXT DEFAULT 'operator',
            active BOOLEAN DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP,
            session_token TEXT
        )
    ''')
    conn.commit()
    conn.close()
    print("✅ Admin database initialized (admin_app.db)")

# ================= CITIZENS DATABASE FUNCTIONS =================

def _serialize_vector(vector):
    """Convert numpy array to base64-encoded pickle for storage"""
    if vector is None:
        return None
    return base64.b64encode(pickle.dumps(np.array(vector, dtype=np.float32))).decode('utf-8')

def _deserialize_vector(blob):
    """Convert base64-encoded pickle back to numpy array"""
    if not blob:
        return None
    try:
        return np.array(pickle.loads(base64.b64decode(blob)), dtype=np.float32)
    except Exception as e:
        print(f"⚠️ Vector deserialization error: {e}")
        return None

def add_citizen(
    prenoms: str,
    nom: str,
    date_naissance: str = None,
    lieu_naissance: str = None,
    sexe: str = None,
    age: int = None,
    telephone: str = None,
    email: str = None,
    adresse: str = None,
    profession: str = None,
    cedeaonumber: str = None,
    taille_cm: int = None,
    photo_path: str = None,
    iris_code_left = None,
    iris_code_right = None,
    iris_quality_left: float = 0.0,
    iris_quality_right: float = 0.0,
    enrolled_by: int = None
) -> int:
    """
    Add a new citizen with full hybrid schema
    Returns the citizen ID
    """
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    
    # Serialize iris vectors
    left_blob = _serialize_vector(iris_code_left)
    right_blob = _serialize_vector(iris_code_right)
    
    cursor.execute('''
        INSERT INTO citizens (
            prenoms, nom, date_naissance, lieu_naissance, sexe, age,
            telephone, email, adresse, profession, cedeaonumber, taille_cm,
            photo_path, iris_code_left, iris_code_right, 
            iris_quality_left, iris_quality_right, enrolled_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        prenoms, nom, date_naissance, lieu_naissance, sexe, age,
        telephone, email, adresse, profession, cedeaonumber, taille_cm,
        photo_path, left_blob, right_blob,
        iris_quality_left, iris_quality_right, enrolled_by
    ))
    
    citizen_id = cursor.lastrowid
    conn.commit()
    conn.close()
    
    print(f"✅ Citizen enrolled: {prenoms} {nom} (ID: {citizen_id})")
    return citizen_id

def get_all_citizens() -> List[Dict]:
    """Retrieve all citizens with basic info (no iris vectors)"""
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, prenoms, nom, date_naissance, lieu_naissance, sexe, age,
               telephone, email, adresse, profession, cedeaonumber, taille_cm,
               photo_path, iris_quality_left, iris_quality_right,
               enrolled_at, last_seen, enrolled_by
        FROM citizens
        ORDER BY enrolled_at DESC
    ''')
    
    citizens = []
    for row in cursor.fetchall():
        citizens.append({
            'id': row[0],
            'prenoms': row[1],
            'nom': row[2],
            'date_naissance': row[3],
            'lieu_naissance': row[4],
            'sexe': row[5],
            'age': row[6],
            'telephone': row[7],
            'email': row[8],
            'adresse': row[9],
            'profession': row[10],
            'cedeaonumber': row[11],
            'taille_cm': row[12],
            'photo_path': row[13],
            'iris_quality_left': row[14],
            'iris_quality_right': row[15],
            'enrolled_at': row[16],
            'last_seen': row[17],
            'enrolled_by': row[18]
        })
    
    conn.close()
    return citizens

def get_citizen_by_id(citizen_id: int) -> Optional[Dict]:
    """Get full citizen details including iris vectors"""
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM citizens WHERE id = ?', (citizen_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    
    return _row_to_citizen_dict(row)

def get_citizen_by_cni(cni: str) -> Optional[Dict]:
    """Get full citizen details by Cedeao Number (CNI)"""
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM citizens WHERE cedeaonumber = ?', (cni,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    
    return _row_to_citizen_dict(row)

def _row_to_citizen_dict(row) -> Dict:
    return {
        'id': row[0],
        'prenoms': row[1],
        'nom': row[2],
        'date_naissance': row[3],
        'lieu_naissance': row[4],
        'sexe': row[5],
        'age': row[6],
        'telephone': row[7],
        'email': row[8],
        'adresse': row[9],
        'profession': row[10],
        'cedeaonumber': row[11],
        'taille_cm': row[12],
        'photo_path': row[13],
        'iris_code_left': _deserialize_vector(row[14]),
        'iris_code_right': _deserialize_vector(row[15]),
        'iris_quality_left': row[16],
        'iris_quality_right': row[17],
        'enrolled_at': row[18],
        'last_seen': row[19],
        'enrolled_by': row[20],
        'role': row[21],
        'access_level': row[22]
    }

def get_all_iris_codes() -> List[Dict]:
    """
    Get all citizens with iris vectors for identification matching
    Returns list with id, name, and iris vectors only
    """
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, prenoms, nom, cedeaonumber, iris_code_left, iris_code_right
        FROM citizens
        WHERE iris_code_left IS NOT NULL OR iris_code_right IS NOT NULL
    ''')
    
    results = []
    for row in cursor.fetchall():
        citizen_id, prenoms, nom, cni, left_blob, right_blob = row
        
        vectors = []
        if left_blob:
            vec = _deserialize_vector(left_blob)
            if vec is not None:
                vectors.append(vec)
        
        if right_blob:
            vec = _deserialize_vector(right_blob)
            if vec is not None:
                vectors.append(vec)
        
        if vectors:  # Only add if has at least one valid vector
            results.append({
                'id': citizen_id,
                'name': f"{prenoms} {nom}",
                'cedeaonumber': cni,
                'vectors': vectors
            })
    
    conn.close()
    return results

def update_citizen_last_seen(citizen_id: int):
    """Update last_seen timestamp for identification tracking"""
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    cursor.execute(
        'UPDATE citizens SET last_seen = CURRENT_TIMESTAMP WHERE id = ?',
        (citizen_id,)
    )
    conn.commit()
    conn.close()

def delete_citizen(citizen_id: int):
    """Delete a citizen record"""
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    cursor.execute('DELETE FROM citizens WHERE id = ?', (citizen_id,))
    conn.commit()
    conn.close()
    print(f"🗑️ Citizen deleted (ID: {citizen_id})")

# ================= OPERATIONS / AUDIT FUNCTIONS =================

def log_operation(op_type, agent, result, citizen_cni=None, duration=0, details=None):
    """Log an system operation for audit trailing"""
    import json
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO operations (type, agent, result, citizen_cni, duration, details)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (op_type, agent, result, citizen_cni, duration, json.dumps(details) if details else None))
    conn.commit()
    conn.close()

def get_operations(limit=100) -> List[Dict]:
    """Retrieve recent operations"""
    import json
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM operations ORDER BY timestamp DESC LIMIT ?', (limit,))
    rows = cursor.fetchall()
    conn.close()
    
    return [{
        'id': r[0], 'type': r[1], 'agent': r[2], 'result': r[3],
        'citizen_cni': r[4], 'duration': r[5], 'details': json.loads(r[6]) if r[6] else {},
        'timestamp': r[7]
    } for r in rows]

def get_operation_stats() -> Dict:
    """Get dynamic statistics for the dashboard"""
    conn = sqlite3.connect(CITIZENS_DB)
    cursor = conn.cursor()
    
    # Total citizens
    cursor.execute('SELECT COUNT(*) FROM citizens')
    total_citizens = cursor.fetchone()[0]
    
    # Today's operations
    today = datetime.now().strftime('%Y-%m-%d')
    cursor.execute("SELECT type, COUNT(*) FROM operations WHERE date(timestamp) = ? GROUP BY type", (today,))
    today_counts = {r[0]: r[1] for r in cursor.fetchall()}
    
    # Overall split
    cursor.execute("SELECT type, COUNT(*) FROM operations GROUP BY type")
    total_split = {r[0]: r[1] for r in cursor.fetchall()}
    
    # Success rate
    cursor.execute("SELECT COUNT(*) FROM operations WHERE result = 'succès'")
    successes = cursor.fetchone()[0]
    cursor.execute("SELECT COUNT(*) FROM operations")
    total_ops = cursor.fetchone()[0]
    success_rate = (successes / total_ops * 100) if total_ops > 0 else 0
    
    conn.close()
    
    return {
        'total_citizens': total_citizens,
        'today_enrollments': today_counts.get('Enrôlement', 0),
        'today_identifications': today_counts.get('Identification', 0),
        'total_enrollments': total_split.get('Enrôlement', 0),
        'total_identifications': total_split.get('Identification', 0),
        'success_rate': round(success_rate, 1)
    }

# ================= ADMIN DATABASE FUNCTIONS =================

def add_admin(username: str, password: str, email: str, full_name: str = None, role: str = 'operator') -> int:
    """
    Create a new admin user with hashed password
    Returns admin ID
    """
    conn = sqlite3.connect(ADMIN_DB)
    cursor = conn.cursor()
    
    # Hash password with bcrypt
    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    try:
        cursor.execute('''
            INSERT INTO admins (username, password_hash, email, full_name, role)
            VALUES (?, ?, ?, ?, ?)
        ''', (username, password_hash, email, full_name, role))
        
        admin_id = cursor.lastrowid
        conn.commit()
        print(f"✅ Admin created: {username} (ID: {admin_id})")
        return admin_id
    
    except sqlite3.IntegrityError as e:
        print(f"❌ Admin creation failed: {e}")
        return None
    finally:
        conn.close()

def authenticate_admin(username: str, password: str) -> Optional[Dict]:
    """
    Authenticate admin credentials
    Returns admin data with session token if successful, None otherwise
    """
    conn = sqlite3.connect(ADMIN_DB)
    cursor = conn.cursor()
    
    cursor.execute(
        'SELECT id, username, password_hash, email, full_name, role, active FROM admins WHERE username = ?',
        (username,)
    )
    row = cursor.fetchone()
    
    if not row:
        conn.close()
        return None
    
    admin_id, username, password_hash, email, full_name, role, active = row
    
    # Check if account is active
    if not active:
        conn.close()
        return None
    
    # Verify password
    if not bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8')):
        conn.close()
        return None
    
    # Generate session token
    session_token = secrets.token_urlsafe(32)
    
    # Update last login and session token
    cursor.execute('''
        UPDATE admins 
        SET last_login = CURRENT_TIMESTAMP, session_token = ?
        WHERE id = ?
    ''', (session_token, admin_id))
    conn.commit()
    conn.close()
    
    print(f"✅ Admin authenticated: {username}")
    
    return {
        'id': admin_id,
        'username': username,
        'email': email,
        'full_name': full_name,
        'role': role,
        'session_token': session_token
    }

def get_admin_by_token(session_token: str) -> Optional[Dict]:
    """
    Validate session token and retrieve admin data
    Returns admin data if valid, None otherwise
    """
    conn = sqlite3.connect(ADMIN_DB)
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, username, email, full_name, role, active
        FROM admins
        WHERE session_token = ? AND active = 1
    ''', (session_token,))
    
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    
    return {
        'id': row[0],
        'username': row[1],
        'email': row[2],
        'full_name': row[3],
        'role': row[4]
    }

def logout_admin(session_token: str):
    """Invalidate admin session"""
    conn = sqlite3.connect(ADMIN_DB)
    cursor = conn.cursor()
    cursor.execute('UPDATE admins SET session_token = NULL WHERE session_token = ?', (session_token,))
    conn.commit()
    conn.close()

def get_all_admins() -> List[Dict]:
    """Get all admin users (for management)"""
    conn = sqlite3.connect(ADMIN_DB)
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, username, email, full_name, role, active, created_at, last_login
        FROM admins
        ORDER BY created_at DESC
    ''')
    
    admins = []
    for row in cursor.fetchall():
        admins.append({
            'id': row[0],
            'username': row[1],
            'email': row[2],
            'full_name': row[3],
            'role': row[4],
            'active': row[5],
            'created_at': row[6],
            'last_login': row[7]
        })
    
    conn.close()
    return admins

# ================= LEGACY COMPATIBILITY =================

def add_user(name, email, role, access_level, age, gender, address, iris_code_left, iris_code_right, quality_score=1.0):
    """
    Legacy function for backward compatibility with old app_flask.py
    Maps to new add_citizen function
    """
    # Split name into prenoms and nom (assume last word is last name)
    name_parts = name.strip().split()
    nom = name_parts[-1] if name_parts else ""
    prenoms = " ".join(name_parts[:-1]) if len(name_parts) > 1 else name
    
    return add_citizen(
        prenoms=prenoms,
        nom=nom,
        age=age,
        telephone=address,  # Map address to phone for now
        email=email,
        sexe=gender[0].upper() if gender else 'O',
        iris_code_left=iris_code_left,
        iris_code_right=iris_code_right,
        iris_quality_left=quality_score,
        iris_quality_right=quality_score
    )

def get_all_users():
    """Legacy function - maps to get_all_citizens"""
    citizens = get_all_citizens()
    # Convert to old format
    return [(
        c['id'], f"{c['prenoms']} {c['nom']}", c['email'], 'Citizen', 'Standard',
        c['last_seen'], c['enrolled_at'], c['age'], c['sexe'], c['telephone'], c['iris_quality_left']
    ) for c in citizens]

def update_last_seen(citizen_id):
    """Legacy function - maps to update_citizen_last_seen"""
    update_citizen_last_seen(citizen_id)

def delete_user(citizen_id):
    """Legacy function - maps to delete_citizen"""
    delete_citizen(citizen_id)

# ================= INITIALIZATION =================

if __name__ == "__main__":
    init_db()
    print("\n📊 Database System Ready")
    print(f"  - Citizens DB: {CITIZENS_DB}")
    print(f"  - Admin DB: {ADMIN_DB}")
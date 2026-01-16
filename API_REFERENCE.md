# 📋 API Quick Reference - IRIS Recognition System

Quick reference for all Flask backend API endpoints.

---

## 🔐 Authentication Endpoints

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

Response:
{
  "success": true,
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@iris-system.local",
    "fullName": "System Administrator",
    "role": "superadmin"
  },
  "token": "eyJhbGc..."
}
```

### Logout
```http
POST /api/auth/logout
Authorization: Bearer {token}

Response:
{
  "success": true
}
```

### Get Current Admin
```http
GET /api/auth/me
Authorization: Bearer {token}

Response:
{
  "success": true,
  "user": {...}
}
```

---

## 📸 Enrollment Endpoints

### Step 1: Upload Photo
```http
POST /api/enroll/photo
Content-Type: multipart/form-data

photo: (file)
session_id: (optional)

Response:
{
  "success": true,
  "session_id": "abc-123-def",
  "photo_path": "/path/to/photo.jpg",
  "photo_url": "/api/photos/abc-123-def_1234567890.jpg"
}
```

### Step 2: IRIS Scan (WebSocket)
```javascript
socket.emit('start_auto_scan', {
  session_id: "abc-123-def",
  eye_side: "left",  // or "right"
  mode: "enroll"
});

// Listen for status updates
socket.on('scan_status', (data) => {
  console.log(data.msg);  // "Blink to capture iris"
  console.log(data.val);  // 0-100 progress
});

// Listen for success
socket.on('iris_result', (data) => {
  console.log(data.success);   // true
  console.log(data.eye_side);  // "left"
  console.log(data.message);   // "Left eye iris captured!"
});
```

### Step 3: Complete Enrollment
```http
POST /api/enroll/complete
Authorization: Bearer {token}
Content-Type: application/json

{
  "session_id": "abc-123-def",
  "prenoms": "Jean Pierre",
  "nom": "Dupont",
  "date_naissance": "1990-05-15",
  "lieu_naissance": "Dakar",
  "sexe": "M",
  "age": 33,
  "telephone": "+221 77 123 45 67",
  "email": "jean@example.com",
  "adresse": "123 Rue de la Paix, Dakar",
  "profession": "Ingénieur",
  "cedeaonumber": "SN-2025-001234",
  "taille_cm": 175,
  "iris_quality_left": 0.95,
  "iris_quality_right": 0.92
}

Response:
{
  "success": true,
  "citizen_id": 42,
  "message": "Citizen enrolled successfully"
}
```

---

## 👥 Citizens Management

### List All Citizens
```http
GET /api/citizens
Authorization: Bearer {token}

Response:
{
  "success": true,
  "citizens": [
    {
      "id": 1,
      "prenoms": "Jean Pierre",
      "nom": "Dupont",
      "date_naissance": "1990-05-15",
      "lieu_naissance": "Dakar",
      "sexe": "M",
      "age": 33,
      "telephone": "+221 77 123 45 67",
      "email": "jean@example.com",
      "adresse": "123 Rue de la Paix, Dakar",
      "profession": "Ingénieur",
      "cedeaonumber": "SN-2025-001234",
      "taille_cm": 175,
      "photo_path": "/path/to/photo.jpg",
      "iris_quality_left": 0.95,
      "iris_quality_right": 0.92,
      "enrolled_at": "2025-12-23T02:00:00Z",
      "last_seen": "2025-12-23T02:00:00Z",
      "enrolled_by": 1
    }
  ]
}
```

### Get Citizen Details
```http
GET /api/citizens/42
Authorization: Bearer {token}

Response:
{
  "success": true,
  "citizen": {
    "id": 42,
    "prenoms": "Jean Pierre",
    "nom": "Dupont",
    // ... all fields except iris_code_left, iris_code_right
  }
}
```

### Delete Citizen
```http
DELETE /api/citizens/42
Authorization: Bearer {token}

Response:
{
  "success": true
}
```

---

## 🔍 Identification Endpoint

### IRIS Identification (WebSocket)
```javascript
socket.emit('start_auto_scan', {
  session_id: "identify-session",
  eye_side: "left",  // ignored in identify mode (scans both)
  mode: "identify"
});

// Listen for status
socket.on('scan_status', (data) => {
  console.log(data.msg);  // "Scanning... (conf: 85.3%)"
  console.log(data.val);  // 0-100
});

// Listen for match
socket.on('identify_result', (data) => {
  console.log(data.success);    // true
  console.log(data.matched);    // true
  console.log(data.citizen);    // { id, name, cedeaonumber, ... }
  console.log(data.confidence); // 98.5
  console.log(data.eye_used);   // "left" or "right"
});

// Stop scanning manually
socket.emit('stop_scan');
```

---

## 📷 Video Feed

### Get Camera Stream
```http
GET /video_feed

Response:
Content-Type: multipart/x-mixed-replace; boundary=frame

(MJPEG stream of camera with eye tracking overlay)
```

---

## 🗃️ Legacy Endpoints (Backward Compatibility)

### Legacy Enrollment
```http
POST /api/enroll
Content-Type: application/json

{
  "session_id": "abc-123",
  "name": "Jean Pierre Dupont",
  "email": "jean@example.com",
  "role": "Visitor",
  "access_level": "Low",
  "age": 33,
  "gender": "M",
  "address": "+221 77 123 45 67"
}

Response:
{
  "success": true,
  "user_id": 42
}
```

### Legacy Users List
```http
GET /api/users

Response:
{
  "success": true,
  "users": [
    {
      "id": 1,
      "name": "Jean Pierre Dupont",
      "email": "jean@example.com",
      "role": "Citizen",
      "access_level": "Standard",
      "last_seen": "2025-12-23T02:00:00Z",
      "created_at": "2025-12-23T01:00:00Z",
      "age": 33,
      "gender": "M"
    }
  ]
}
```

### Legacy Delete User
```http
DELETE /api/users/42

Response:
{
  "success": true
}
```

---

## 📦 Photo Access

### Serve Uploaded Photo
```http
GET /api/photos/{filename}

Example:
GET /api/photos/abc-123-def_1703294400.jpg

Response:
Content-Type: image/jpeg
(image binary data)
```

---

## 🔌 WebSocket Events

### Client → Server

**Start Auto-Scan:**
```javascript
socket.emit('start_auto_scan', {
  session_id: string,
  eye_side: "left" | "right",
  mode: "enroll" | "identify"
});
```

**Stop Scan:**
```javascript
socket.emit('stop_scan');
```

### Server → Client

**Scan Status:**
```javascript
socket.on('scan_status', (data) => {
  // data.val: 0-100
  // data.msg: "Blink to capture iris"
});
```

**IRIS Capture Result (Enrollment):**
```javascript
socket.on('iris_result', (data) => {
  // data.success: true/false
  // data.eye_side: "left" or "right"
  // data.message: "Left eye iris captured!"
});
```

**Identification Result:**
```javascript
socket.on('identify_result', (data) => {
  // data.success: true
  // data.matched: true/false
  // data.citizen: { id, name, cedeaonumber, ... }
  // data.confidence: 98.5
  // data.eye_used: "left" or "right"
});
```

---

## 🚨 Error Responses

All endpoints return errors in this format:

```json
{
  "success": false,
  "error": "Error message description"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `400` - Bad Request (missing parameters, invalid data)
- `401` - Unauthorized (invalid/missing token)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

---

## 🔗 Connection Info

**Base URL:** `http://localhost:5000`
**WebSocket URL:** `http://localhost:5000` (Socket.IO)

**Example Connection (JavaScript):**
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000', {
  transports: ['websocket', 'polling']
});

socket.on('connect', () => {
  console.log('Connected to IRIS backend');
});
```

---

## 🔐 Authentication Header Format

For all protected endpoints:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 🧪 Testing with curl

### Test Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Test Citizens List
```bash
TOKEN="your-token-here"
curl -X GET http://localhost:5000/api/citizens \
  -H "Authorization: Bearer $TOKEN"
```

### Test Photo Upload
```bash
curl -X POST http://localhost:5000/api/enroll/photo \
  -F "photo=@/path/to/photo.jpg"
```

---

*Last Updated: 2025-12-23*
*API Version: 1.0.0*

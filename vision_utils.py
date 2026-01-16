import cv2
import numpy as np
import time
import threading
import mediapipe as mp
import os
import urllib.request

class IrisTracker:
    """Uses MediaPipe FaceMesh with Thread-Safety to prevent timestamp mismatch."""
    def __init__(self):
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            max_num_faces=1, refine_landmarks=True,
            min_detection_confidence=0.5, min_tracking_confidence=0.5
        )
        self.lock = threading.Lock()
        
        # Landmark Indices
        self.LEFT_IRIS = [474, 475, 476, 477]
        self.RIGHT_IRIS = [469, 470, 471, 472]
        self.L_EYE_TB = [159, 145]
        self.L_EYE_LR = [33, 133]
        self.R_EYE_TB = [386, 374]
        self.R_EYE_LR = [362, 263]

    def process(self, frame):
        """Thread-safe processing of face landmarks and blink detection."""
        with self.lock:
            h, w = frame.shape[:2]
            img_rgb = cv2.cvtColor(frame, cv2.COLOR_GRAY2RGB) if len(frame.shape) == 2 else cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            results = self.face_mesh.process(img_rgb)
            if not results.multi_face_landmarks:
                return None, None, False
                
            mesh = np.array([np.multiply([p.x, p.y], [w, h]).astype(int) for p in results.multi_face_landmarks[0].landmark])
            
            def calc_ear(tb, lr):
                v = np.linalg.norm(mesh[tb[0]] - mesh[tb[1]])
                h = np.linalg.norm(mesh[lr[0]] - mesh[lr[1]])
                return v / h if h > 0 else 0

            l_ear, r_ear = calc_ear(self.L_EYE_TB, self.L_EYE_LR), calc_ear(self.R_EYE_TB, self.R_EYE_LR)
            (l_cx, l_cy), l_r = cv2.minEnclosingCircle(mesh[self.LEFT_IRIS])
            (r_cx, r_cy), r_r = cv2.minEnclosingCircle(mesh[self.RIGHT_IRIS])
            
            return (int(l_cx), int(l_cy), int(l_r), l_ear), (int(r_cx), int(r_cy), int(r_r), r_ear), True

class VisionEngine:
    def __init__(self, enable_camera=False):
        self.latest_color = None
        self.latest_ir = None
        self.frame_lock = threading.Lock()
        self.camera_enabled = False
        self.stop_signal = False
        
        # Load AI Model
        self.model_path = "mobilenetv2.onnx"
        self._ensure_model_exists()
        self.net = cv2.dnn.readNetFromONNX(self.model_path)
        self.net.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
        self.net.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)
        
        self.tracker = IrisTracker()
        if enable_camera: self.start_camera()

    def _ensure_model_exists(self):
        if not os.path.exists(self.model_path):
            print("📥 Downloading AI Fingerprint Model...")
            url = "https://github.com/onnx/models/raw/main/validated/vision/classification/mobilenet/model/mobilenetv2-7.onnx"
            urllib.request.urlretrieve(url, self.model_path)

    def start_camera(self):
        try:
            import pyrealsense2 as rs
            self.pipeline = rs.pipeline()
            cfg = rs.config()
            # Try to enable streams with lower FPS for stability on Jetson/USB 2.0
            print("🔍 Configuring RealSense streams (15 FPS)...")
            cfg.enable_stream(rs.stream.color, 640, 480, rs.format.bgr8, 15)
            
            # Try to enable IR stream (try index 1 then fallback)
            try:
                cfg.enable_stream(rs.stream.infrared, 1, 640, 480, rs.format.y8, 15)
                print("✅ Infrared stream 1 enabled.")
            except:
                try:
                    cfg.enable_stream(rs.stream.infrared, 640, 480, rs.format.y8, 15)
                    print("✅ Infrared stream (default) enabled.")
                except Exception as ir_e:
                    print(f"⚠️ Could not enable Infrared stream: {ir_e}")
            
            self.pipeline.start(cfg)
            print("✅ RealSense pipeline started.")
            self.realsense = True
        except Exception as e:
            print(f"⚠️ RealSense not found: {e}. Falling back to standard webcam.")
            self.cap = cv2.VideoCapture(0)
            self.realsense = False
        self.camera_enabled = True
        threading.Thread(target=self._capture_loop, daemon=True).start()

    def _capture_loop(self):
        consecutive_failures = 0
        while not self.stop_signal:
            try:
                if self.realsense:
                    try:
                        # Increased timeout for first frames
                        timeout_ms = 2000 if consecutive_failures > 0 else 5000
                        frames = self.pipeline.wait_for_frames(timeout_ms)
                        ir_frame = frames.get_infrared_frame(1)
                        color_frame = frames.get_color_frame()
                        
                        with self.frame_lock:
                            if ir_frame:
                                self.latest_ir = np.asanyarray(ir_frame.get_data()).copy()
                            if color_frame:
                                self.latest_color = np.asanyarray(color_frame.get_data()).copy()
                        
                        consecutive_failures = 0 # Reset on success
                    except Exception as e:
                        consecutive_failures += 1
                        if consecutive_failures % 10 == 0: # Only print every 10th failure to avoid spam
                             print(f"⚠️ RealSense timeout ({consecutive_failures}x): {e}")
                             
                        if consecutive_failures >= 30: # After ~30 seconds of failure
                            print("🔄 Attempting RealSense Pipeline Reset...")
                            try:
                                self.pipeline.stop()
                                time.sleep(1)
                                self.start_camera() # This will start a new thread, so we MUST exit this one
                                return 
                            except:
                                pass
                else:
                    ret, raw = self.cap.read()
                    if ret: 
                        with self.frame_lock:
                            self.latest_color = raw.copy()
                            self.latest_ir = cv2.cvtColor(raw, cv2.COLOR_BGR2GRAY)
                        consecutive_failures = 0
                    else:
                        consecutive_failures += 1
                        time.sleep(0.5)

            except Exception as e:
                if "Frame didn't arrive" not in str(e):
                    print(f"Unexpected capture error: {e}")
            time.sleep(0.01)

    def get_frame(self, stream_type='ir'):
        """Retrieves either 'ir' or 'color' frame."""
        with self.frame_lock:
            if stream_type == 'color':
                return self.latest_color.copy() if self.latest_color is not None else None
            return self.latest_ir.copy() if self.latest_ir is not None else None

    def track_eyes(self, frame): return self.tracker.process(frame)

    def enhance_image(self, img):
        """High-Security Enhancement: Gamma + CLAHE + Unsharp Mask."""
        if img is None: return None
            
        # 1. Soften Glare (Bilateral filter removes noise but keeps edges)
        img = cv2.bilateralFilter(img, 5, 75, 75)
        
        # 2. Brightness (Gamma)
        gamma = 1.4
        table = np.array([((i / 255.0) ** (1.0/gamma)) * 255 for i in np.arange(0, 256)]).astype("uint8")
        bright = cv2.LUT(img, table)
        
        # 3. Dynamic CLAHE (Lower clip limit to avoid over-exposing glasses reflections)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        contrast = clahe.apply(bright)
        
        # 4. Sharpening
        gaussian = cv2.GaussianBlur(contrast, (0, 0), 1.5)
        return cv2.addWeighted(contrast, 1.4, gaussian, -0.4, 0)

    def extract_eye_vector(self, eye_img):
        """Converts an eye crop into a normalized float32 vector."""
        if eye_img is None: return None
        try:
            color = cv2.cvtColor(eye_img, cv2.COLOR_GRAY2BGR) if len(eye_img.shape)==2 else eye_img
            blob = cv2.dnn.blobFromImage(color, 1.0/255, (224,224), (0.485, 0.456, 0.406), True)
            self.net.setInput(blob)
            vec = self.net.forward().flatten().astype(np.float32)
            norm = np.linalg.norm(vec)
            return vec / norm if norm > 0 else vec
        except: return None

    def compare_eyes(self, vec1, vec2):
        """Math-safe Dot Product Comparison."""
        if vec1 is None or vec2 is None: return 0.0
        v1, v2 = np.asarray(vec1, dtype=np.float32), np.asarray(vec2, dtype=np.float32)
        return float(np.dot(v1, v2))

    def cleanup(self):
        self.stop_signal = True
        if self.realsense and hasattr(self, 'pipeline'): self.pipeline.stop()
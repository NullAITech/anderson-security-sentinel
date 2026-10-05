import os
import cv2
import time
import threading
from datetime import datetime
from pathlib import Path

from .config import (
    load_settings, save_settings, INTRUDERS_DIR
)
from .detector import FaceSecurityEngine
from .camera_stream import CameraStream
from .voice_synth import VoiceSynthesizer

class AndersonSentinel:
    def __init__(self):
        self.settings = load_settings()
        self.detector = FaceSecurityEngine(
            score_threshold=0.6,
            nms_threshold=0.3
        )
        self.camera = CameraStream(
            camera_index=self.settings.get("camera_index", 0)
        )
        self.synth = VoiceSynthesizer()

        self.running = False
        self.loop_thread = None
        self.lock = threading.Lock()

        # State
        self.last_welcome_time = 0
        self.last_intruder_alert_time = 0
        self.last_processed_frame = None
        self.last_hud_frame = None
        self.current_targets = []
        self.security_status = "ARMED" if self.settings.get("armed", True) else "DISARMED"

        # Event log
        self.events = []
        self.listeners = [] # websocket callbacks

    def start(self):
        if self.running:
            return
        self.running = True
        self.camera.start()
        self.loop_thread = threading.Thread(target=self._sentinel_loop, daemon=True)
        self.loop_thread.start()
        self._log_event("SYSTEM", "Anderson Sentinel Daemon Online.")

    def stop(self):
        self.running = False
        if self.loop_thread:
            self.loop_thread.join(timeout=1.0)
            self.loop_thread = None
        self.camera.stop()
        self._log_event("SYSTEM", "Anderson Sentinel Daemon Offline.")

    def add_listener(self, callback):
        self.listeners.append(callback)

    def remove_listener(self, callback):
        if callback in self.listeners:
            self.listeners.remove(callback)

    def _broadcast(self, event_type, data):
        for cb in list(self.listeners):
            try:
                cb(event_type, data)
            except Exception as e:
                pass

    def _log_event(self, category, message, details=None):
        evt = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "category": category, # SYSTEM, AUTHORIZED, BREACH, ENROLL
            "message": message,
            "details": details or {}
        }
        self.events.insert(0, evt)
        if len(self.events) > 100:
            self.events.pop()
        self._broadcast("log", evt)
        print(f"[{evt['timestamp']}] [{category}] {message}")

    def arm(self):
        self.settings["armed"] = True
        self.security_status = "ARMED"
        save_settings(self.settings)
        self._log_event("SYSTEM", "Perimeter Armed. Sentinel actively monitoring camera stream.")
        self._broadcast("status", {"armed": True, "status": "ARMED"})

    def disarm(self):
        self.settings["armed"] = False
        self.security_status = "DISARMED"
        save_settings(self.settings)
        self._log_event("SYSTEM", "Perimeter Disarmed. Standby mode active.")
        self._broadcast("status", {"armed": False, "status": "DISARMED"})

    def update_settings(self, new_settings):
        self.settings.update(new_settings)
        save_settings(self.settings)
        self.synth.update_settings(self.settings)
        self._log_event("SYSTEM", "Configuration settings updated.")
        self._broadcast("settings", self.settings)

    def enroll_current_face(self):
        """Enroll the currently visible face as Mr. Anderson."""
        raw_frame = self.camera.get_frame()
        if raw_frame is None:
            return False, "Camera stream not available. Cannot enroll."

        success, msg = self.detector.enroll_face_from_frame(raw_frame)
        if success:
            self._log_event("ENROLL", f"Mr. Anderson facial vector registered. {msg}")
            self.synth.speak("Mr. Anderson biometric profile registered and armed.", alert_type="custom")
        return success, msg

    def clear_enrolled_faces(self):
        res, msg = self.detector.clear_enrolled_faces()
        self._log_event("ENROLL", "All enrolled face vectors purged.")
        return res, msg

    def test_voice(self, alert_type="welcome"):
        if alert_type == "welcome":
            phrase = self.settings.get("welcome_phrase", "Welcome back, Mr. Anderson.")
            self.synth.speak(phrase, alert_type="welcome")
            self._log_event("TEST", f"Testing Welcome Voice: '{phrase}'")
        elif alert_type == "intruder":
            phrase = self.settings.get("intruder_phrase", "I would back the fuck away from my laptop lol.")
            self.synth.speak(phrase, alert_type="intruder")
            self._log_event("TEST", f"Testing Intruder Warning Voice: '{phrase}'")

    def _save_intruder_snapshot(self, frame, sim):
        try:
            timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"intruder_{timestamp_str}_{int(sim*100)}pct.jpg"
            filepath = INTRUDERS_DIR / filename
            cv2.imwrite(str(filepath), frame)
            return filename
        except Exception as e:
            print(f"[Sentinel] Error saving intruder photo: {e}")
            return None

    def _send_desktop_notification(self, title, message, urgency="normal"):
        if not self.settings.get("desktop_notifications", True):
            return
        try:
            subprocess.Popen(
                ["/usr/bin/notify-send", "-u", urgency, "-a", "Anderson Sentinel", title, message],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        except Exception:
            pass

    def _lock_system_screen(self):
        try:
            subprocess.Popen(["/usr/bin/loginctl", "lock-session"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            try:
                subprocess.Popen(["/usr/bin/xdg-screensaver", "lock"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except Exception:
                pass

    def _sentinel_loop(self):
        while self.running:
            raw_frame = self.camera.get_frame()
            if raw_frame is None:
                time.sleep(0.03)
                continue

            threshold = float(self.settings.get("similarity_threshold", 0.363))
            welcome_cd = float(self.settings.get("welcome_cooldown_sec", 18.0))
            intruder_cd = float(self.settings.get("intruder_cooldown_sec", 7.0))
            armed = bool(self.settings.get("armed", True))

            # Run detection & recognition
            results = self.detector.detect_and_recognize(raw_frame, threshold=threshold)
            now = time.time()

            hud_frame = self.detector.draw_hud(raw_frame, results, armed=armed)

            with self.lock:
                self.last_processed_frame = raw_frame
                self.last_hud_frame = hud_frame
                self.current_targets = results

            # Security logic only executes when armed
            if armed and results:
                # Check for Mr. Anderson
                anderson_found = any(r["is_anderson"] for r in results)
                # Check for strangers (faces detected, enrolled templates exist, but not Anderson)
                strangers = [r for r in results if r["has_templates"] and not r["is_anderson"]]

                if anderson_found:
                    if (now - self.last_welcome_time) > welcome_cd:
                        self.last_welcome_time = now
                        welcome_text = self.settings.get("welcome_phrase", "Welcome back, Mr. Anderson.")
                        self._log_event("AUTHORIZED", "Mr. Anderson recognized! Dispatching welcome greeting.")
                        self.synth.speak(welcome_text, alert_type="welcome")
                        self._send_desktop_notification("Anderson Sentinel // Authorized", "Welcome back, Mr. Anderson.", urgency="normal")
                        self._broadcast("alert", {"type": "welcome", "message": welcome_text})

                elif strangers:
                    if (now - self.last_intruder_alert_time) > intruder_cd:
                        self.last_intruder_alert_time = now
                        intruder_text = self.settings.get("intruder_phrase", "I would back the fuck away from my laptop lol.")
                        max_sim = max([s["similarity"] for s in strangers])
                        
                        snap_name = None
                        if self.settings.get("save_intruder_snapshots", True):
                            snap_name = self._save_intruder_snapshot(raw_frame, max_sim)

                        self._log_event(
                            "BREACH",
                            "SECURITY ALERT: Unauthorized target detected! Warning triggered.",
                            {"similarity": f"{max_sim:.2f}", "snapshot": snap_name}
                        )
                        self.synth.speak(intruder_text, alert_type="intruder")
                        self._send_desktop_notification(
                            "SECURITY BREACH // INTRUDER DETECTED",
                            "Unauthorized target spotted at console. Defenses active.",
                            urgency="critical"
                        )
                        
                        if self.settings.get("auto_lockdown_on_breach", False):
                            self._lock_system_screen()
                            self._log_event("SYSTEM", "Auto-Lockdown executed: session locked.")

                        self._broadcast("alert", {
                            "type": "intruder",
                            "message": intruder_text,
                            "snapshot": snap_name
                        })

            time.sleep(0.03) # ~30 FPS loop rate

    def get_latest_jpeg(self, use_hud=True):
        with self.lock:
            frame = self.last_hud_frame if (use_hud and self.last_hud_frame is not None) else self.last_processed_frame

        if frame is None:
            # Return standby dark frame
            blank = np.zeros((480, 640, 3), dtype=np.uint8)
            cv2.putText(blank, "ANDERSON SENTINEL // WAITING FOR CAMERA...", (40, 240),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 100), 2)
            ret, jpeg = cv2.imencode(".jpg", blank, [cv2.IMWRITE_JPEG_QUALITY, 70])
            return jpeg.tobytes()

        ret, jpeg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
        return jpeg.tobytes()

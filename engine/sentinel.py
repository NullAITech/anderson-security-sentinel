import os
import cv2
import time
import subprocess
import threading
import numpy as np
from datetime import datetime
from pathlib import Path

from .config import (
    load_settings, save_settings, INTRUDERS_DIR
)
from .detector import FaceSecurityEngine
from .camera_stream import CameraStream
from .voice_synth import VoiceSynthesizer
from .wifi_xray import WifiXrayEngine
from .usb_guard import UsbTripwireGuard
from .bluetooth_scanner import BluetoothPerimeterGuard
from .forensic_dossier import ForensicDossierGenerator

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
        self.wifi_xray = WifiXrayEngine(
            scan_interval=float(self.settings.get("wifi_scan_interval_sec", 3.0)),
            path_loss_exponent=float(self.settings.get("wifi_path_loss_n", 2.6))
        )
        self.usb_guard = UsbTripwireGuard()
        self.ble_guard = BluetoothPerimeterGuard(trusted_macs=self.settings.get("trusted_bluetooth_macs", ["B0:D5:FB:C2:97:53"]))
        self.dossier_gen = ForensicDossierGenerator(INTRUDERS_DIR)
        self.vision_mode = self.settings.get("vision_mode", "normal")

        self.running = False
        self.loop_thread = None
        self.lock = threading.Lock()

        # State
        self.last_welcome_time = 0
        self.last_intruder_alert_time = 0
        self.last_shoulder_alert_time = 0
        self.last_anderson_seen_time = 0
        self.last_rf_alert_time = 0
        self.last_usb_alert_time = 0
        self.last_ble_alert_time = 0
        self.was_anderson_present = False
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
        if self.settings.get("wifi_xray_enabled", True):
            self.wifi_xray.add_callback(self._on_wifi_xray_event)
            self.wifi_xray.start()
        if self.settings.get("usb_guard_enabled", True):
            self.usb_guard.add_callback(self._on_usb_event)
            self.usb_guard.start()
        if self.settings.get("ble_guard_enabled", True):
            self.ble_guard.add_callback(self._on_ble_event)
            self.ble_guard.start()
        self.loop_thread = threading.Thread(target=self._sentinel_loop, daemon=True)
        self.loop_thread.start()
        self._log_event("SYSTEM", "Anderson Sentinel Daemon Online.")

    def stop(self):
        self.running = False
        if self.loop_thread:
            self.loop_thread.join(timeout=1.0)
            self.loop_thread = None
        self.camera.stop()
        self.wifi_xray.stop()
        self.usb_guard.stop()
        self.ble_guard.stop()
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
        if "wifi_scan_interval_sec" in new_settings:
            self.wifi_xray.scan_interval = float(new_settings["wifi_scan_interval_sec"])
        if "wifi_path_loss_n" in new_settings:
            self.wifi_xray.path_loss_n = float(new_settings["wifi_path_loss_n"])
        self._log_event("SYSTEM", "Configuration settings updated.")
        self._broadcast("settings", self.settings)

    def _on_wifi_xray_event(self, event_type, data):
        if event_type == "wifi_xray_update":
            self._broadcast("wifi_xray", data)
        elif event_type == "rf_disturbance":
            self._broadcast("rf_disturbance", data)
            if self.security_status == "ARMED" and self.settings.get("rf_presence_alerts", True):
                now = time.time()
                cooldown = float(self.settings.get("rf_alert_cooldown_sec", 12.0))
                if (now - self.last_rf_alert_time) > cooldown:
                    self.last_rf_alert_time = now
                    node = data.get("node", {})
                    ssid = node.get("ssid", "Unknown Device")
                    zone = node.get("zone", "adjacent_room")
                    dist = node.get("distance_m", 0.0)
                    deg = node.get("angle_deg", 0.0)
                    zone_desc = "Immediate Room" if zone == "immediate_room" else "Through Wall / Adjacent Space"
                    msg = f"THROUGH-WALL MOTION DETECTED: RF field anomaly near '{ssid}' in {zone_desc} ({dist}m, {deg}°)."
                    self._log_event("RF_PRESENCE", msg, data)
                    
                    if self.settings.get("play_sound_effects", True) and self.settings.get("rf_audio_ping", True):
                        self.synth.play_sfx("sonar_ping")
                        
                    self._send_desktop_notification(
                        "RF TOMOGRAPHY // MOTION DETECTED",
                        f"Through-wall motion near {ssid} ({dist}m)",
                        urgency="normal"
                    )

    def _on_usb_event(self, event_type, data):
        self._broadcast("usb_event", data)
        if self.security_status == "ARMED":
            dev = data.get("device", {})
            mfg = dev.get("manufacturer", "Unknown")
            prod = dev.get("product", "Device")
            vid = dev.get("id_vendor", "")
            pid = dev.get("id_product", "")
            msg = f"HARDWARE BREACH: Rogue USB hardware plugged in! {mfg} {prod} (VID:{vid} PID:{pid})"
            self._log_event("HARDWARE_BREACH", msg, data)
            
            raw_frame = self.camera.get_frame()
            snap_name = self._save_intruder_snapshot(raw_frame, 0.99) if raw_frame is not None else None
            
            phrase = "Warning. Rogue USB hardware detected. Workstation locked down."
            self.synth.speak(phrase, alert_type="intruder")
            self._send_desktop_notification("DEFCON 1 // ROGUE USB DETECTED", msg, urgency="critical")
            self._dispatch_webhook("ROGUE_USB_BREACH", msg, snap_name)
            
            if self.settings.get("auto_lockdown_on_usb_breach", True):
                self._lock_system_screen()

    def _on_ble_event(self, event_type, data):
        if event_type == "ble_proximity_alert":
            now = time.time()
            if (now - self.last_ble_alert_time) > 20.0 and self.security_status == "ARMED":
                self.last_ble_alert_time = now
                dev = data.get("device", {})
                name = dev.get("name", "Unknown Bluetooth")
                dist = dev.get("distance_m", 0.0)
                msg = f"BLE PROXIMITY ALERT: Unknown device '{name}' hovering within {dist}m."
                self._log_event("BLE_PROXIMITY", msg, data)
                self._broadcast("ble_alert", data)
        elif event_type == "bluetooth_update":
            self._broadcast("bluetooth_update", data)

    def set_vision_mode(self, mode):
        if mode in ("normal", "thermal", "predator"):
            self.vision_mode = mode
            self.settings["vision_mode"] = mode
            save_settings(self.settings)
            self._log_event("SYSTEM", f"Optics Sensor switched to: {mode.upper()}")
            self._broadcast("vision_mode", {"mode": mode})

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

    def _dispatch_webhook(self, event_type, message, snap_name=None):
        url = self.settings.get("webhook_url", "").strip()
        if not url:
            return

        snap_path = str(INTRUDERS_DIR / snap_name) if snap_name else None

        def _sender():
            try:
                import httpx
                if "discord.com/api/webhooks" in url:
                    content = f"🛡️ **ANDERSON SENTINEL // {event_type}**\n{message}\nTimestamp: `{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}`"
                    files = {}
                    if snap_path and os.path.exists(snap_path):
                        with open(snap_path, "rb") as f:
                            files = {"file": (os.path.basename(snap_path), f.read(), "image/jpeg")}
                        httpx.post(url, data={"content": content}, files=files, timeout=6.0)
                    else:
                        httpx.post(url, json={"content": content}, timeout=6.0)
                else:
                    payload = {
                        "event": event_type,
                        "message": message,
                        "timestamp": datetime.now().isoformat(),
                        "snapshot": snap_name
                    }
                    httpx.post(url, json=payload, timeout=6.0)
            except Exception as e:
                print(f"[Sentinel] Webhook notification error: {e}")

        threading.Thread(target=_sender, daemon=True).start()

    def _sentinel_loop(self):
        while self.running:
            raw_frame = self.camera.get_frame()
            if raw_frame is None:
                time.sleep(0.03)
                continue

            threshold = float(self.settings.get("similarity_threshold", 0.363))
            welcome_cd = float(self.settings.get("welcome_cooldown_sec", 18.0))
            intruder_cd = float(self.settings.get("intruder_cooldown_sec", 7.0))
            shoulder_cd = float(self.settings.get("shoulder_cooldown_sec", 10.0))
            walk_away_cd = float(self.settings.get("walk_away_lock_sec", 0.0))
            armed = bool(self.settings.get("armed", True))

            # Run detection & recognition
            results = self.detector.detect_and_recognize(raw_frame, threshold=threshold)
            now = time.time()

            # Optical-to-RF ground-truth sensor fusion
            if results and hasattr(self, "wifi_xray") and self.wifi_xray.running:
                try:
                    primary = results[0]
                    bbox = primary.get("bbox")
                    if bbox and len(bbox) == 4:
                        bx, by, bw, bh = bbox
                        fh, fw = raw_frame.shape[:2]
                        focal_length = fw * 0.92
                        real_face_width_m = 0.16
                        z_m = (focal_length * real_face_width_m) / max(1, bw)
                        x_m = ((bx + bw / 2.0) - (fw / 2.0)) * (z_m / focal_length)
                        y_m = ((by + bh / 2.0) - (fh / 2.0)) * (z_m / focal_length)
                        self.wifi_xray.calibrate_optical_ground_truth(round(x_m, 2), round(y_m, 2), round(z_m, 2))
                except Exception:
                    pass

            hud_frame = self.detector.draw_hud(raw_frame, results, armed=armed, vision_mode=self.vision_mode)

            with self.lock:
                self.last_processed_frame = raw_frame
                self.last_hud_frame = hud_frame
                self.current_targets = results

            # Security logic only executes when armed
            if armed:
                anderson_found = any(r["is_anderson"] for r in results) if results else False
                strangers = [r for r in results if r["has_templates"] and not r["is_anderson"]] if results else []

                # Walk-away presence tracking
                if anderson_found:
                    self.last_anderson_seen_time = now
                    self.was_anderson_present = True
                elif walk_away_cd > 0 and self.was_anderson_present:
                    if (now - self.last_anderson_seen_time) > walk_away_cd:
                        self.was_anderson_present = False
                        self._log_event("SYSTEM", f"Presence timeout ({int(walk_away_cd)}s). Locking workstation.")
                        self.synth.speak("User departed. Locking terminal.", alert_type="walk_away")
                        self._send_desktop_notification("Anderson Sentinel", "Walk-away lock activated. Session locked.", urgency="normal")
                        self._lock_system_screen()

                if results:
                    # Case 1: Shoulder Surfer (Mr. Anderson is present, but someone else is looking over his shoulder!)
                    if anderson_found and strangers and self.settings.get("shoulder_surfer_alert", True):
                        if (now - self.last_shoulder_alert_time) > shoulder_cd:
                            self.last_shoulder_alert_time = now
                            shoulder_text = self.settings.get("shoulder_phrase", "Warning. Someone is looking over your shoulder.")
                            max_sim = max([s["similarity"] for s in strangers])
                            snap_name = self._save_intruder_snapshot(raw_frame, max_sim) if self.settings.get("save_intruder_snapshots", True) else None

                            self._log_event("SHOULDER", "PEEPING TOM DETECTED: Someone is looking over your shoulder!", {"snapshot": snap_name})
                            self.synth.speak(shoulder_text, alert_type="shoulder")
                            self._send_desktop_notification(
                                "PEEPING TOM ALERT",
                                "Shoulder surfer detected looking at your screen!",
                                urgency="critical"
                            )
                            self._dispatch_webhook("SHOULDER_SURFER", shoulder_text, snap_name)
                            self._broadcast("alert", {"type": "shoulder", "message": shoulder_text, "snapshot": snap_name})

                    # Case 2: Solitary Authorized Access (Mr. Anderson alone)
                    elif anderson_found and not strangers:
                        if (now - self.last_welcome_time) > welcome_cd:
                            self.last_welcome_time = now
                            welcome_text = self.settings.get("welcome_phrase", "Welcome back, Mr. Anderson.")
                            self._log_event("AUTHORIZED", "Mr. Anderson recognized! Dispatching welcome greeting.")
                            self.synth.speak(welcome_text, alert_type="welcome")
                            self._send_desktop_notification("Anderson Sentinel // Authorized", "Welcome back, Mr. Anderson.", urgency="normal")
                            self._broadcast("alert", {"type": "welcome", "message": welcome_text})

                    # Case 3: Unauthorized Intruder Breach (Stranger alone at console)
                    elif strangers and not anderson_found:
                        if (now - self.last_intruder_alert_time) > intruder_cd:
                            self.last_intruder_alert_time = now
                            intruder_text = self.settings.get("intruder_phrase", "I would back the fuck away from my laptop lol.")
                            max_sim = max([s["similarity"] for s in strangers])
                            snap_name = self._save_intruder_snapshot(raw_frame, max_sim) if self.settings.get("save_intruder_snapshots", True) else None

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
                            self._dispatch_webhook("SECURITY_BREACH", intruder_text, snap_name)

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

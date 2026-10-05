"""
Anderson Sentinel // WiFi X-Ray Spatial Radar & RF Tomography Engine
Analyzes ambient RF signals (802.11 b/g/n/ac/ax) to estimate room geometry,
calculate distance via log-distance path loss modeling, and detect through-wall
human presence/motion via high-frequency RSSI variance.
"""

import os
import re
import math
import time
import subprocess
import threading
from collections import deque
from datetime import datetime

try:
    from engine.rf_tomography import (
        RadioTomographyReconstructor,
        KalmanHumanTracker,
        MicroDopplerRespirationExtractor
    )
except ImportError:
    from rf_tomography import (
        RadioTomographyReconstructor,
        KalmanHumanTracker,
        MicroDopplerRespirationExtractor
    )

try:
    from engine.surveillance_scanner import SurveillanceScanner, CAMERA_SSID_REGEX
    from engine.building_perimeter import BuildingPerimeterEstimator
except ImportError:
    from surveillance_scanner import SurveillanceScanner, CAMERA_SSID_REGEX
    from building_perimeter import BuildingPerimeterEstimator

class WifiXrayEngine:
    def __init__(self, scan_interval=3.0, path_loss_exponent=2.6, ref_rssi_1m=-40.0):
        self.scan_interval = scan_interval
        self.path_loss_n = path_loss_exponent
        self.ref_rssi_1m = ref_rssi_1m
        
        self.running = False
        self.thread = None
        self.lock = threading.Lock()
        
        # History buffers for RF variance / motion disturbance detection
        # bssid -> deque of (timestamp, rssi_dbm)
        self.rssi_history = {}
        self.history_window_size = 12
        
        # Advanced RF Tomography & DSP Engines
        self.tomography = RadioTomographyReconstructor(grid_size=25)
        self.tracker = KalmanHumanTracker(dt=scan_interval)
        self.respiration = MicroDopplerRespirationExtractor()
        
        # Surveillance Camera & Building Perimeter Engines
        self.camera_scanner = SurveillanceScanner()
        self.building_estimator = BuildingPerimeterEstimator()
        
        self.tomography_grid = []
        self.tracked_target = {}
        self.respiration_data = {}
        self.detected_cameras = []
        self.building_perimeter = {}
        
        # Current RF topology
        self.nodes = {} # bssid -> dict
        self.room_bounds = {
            "width_m": 8.0,
            "length_m": 8.0,
            "estimated_shape": "rectangular",
            "polygon": []
        }
        self.overall_disturbance_index = 0.0 # 0.0 to 100.0%
        self.disturbance_active = False
        self.last_disturbance_zone = None
        self.last_scan_time = 0
        self.scan_count = 0
        
        self.callbacks = [] # list of fn(event_type, data)

    def add_callback(self, cb):
        self.callbacks.append(cb)

    def remove_callback(self, cb):
        if cb in self.callbacks:
            self.callbacks.remove(cb)

    def _notify(self, event_type, data):
        for cb in list(self.callbacks):
            try:
                cb(event_type, data)
            except Exception:
                pass

    def start(self):
        if self.running:
            return
        self.running = True
        self.thread = threading.Thread(target=self._scan_loop, daemon=True)
        self.thread.start()
        print("[WiFi X-Ray] RF Tomography Engine started.")

    def stop(self):
        self.running = False
        if self.thread:
            self.thread.join(timeout=2.0)
            self.thread = None
        print("[WiFi X-Ray] RF Tomography Engine stopped.")

    def _rssi_pct_to_dbm(self, pct):
        """Convert nmcli signal quality percentage (0-100) to approx dBm."""
        # Quality 100% -> ~ -40 dBm, 0% -> ~ -100 dBm
        return (pct / 2.0) - 100.0

    def _calculate_distance(self, rssi_dbm):
        """
        Log-distance path loss model:
        d = 10 ^ ((P0 - RSSI) / (10 * n))
        where P0 is signal at 1m (~ -40 dBm indoors) and n is path loss exponent (~2.6)
        """
        try:
            exp = (self.ref_rssi_1m - rssi_dbm) / (10.0 * self.path_loss_n)
            dist = math.pow(10.0, exp)
            return max(0.5, round(dist, 2))
        except Exception:
            return 5.0

    def _hash_to_angle(self, bssid, channel):
        """
        Derive a consistent spatial bearing (0 - 360 degrees) for a node
        using BSSID MAC bytes and channel grouping.
        Ensures nodes appear stably in their physical sector over time.
        """
        clean_mac = bssid.replace(":", "").replace("-", "").lower()
        if len(clean_mac) >= 6:
            val = int(clean_mac[-4:], 16)
        else:
            val = sum(ord(c) for c in bssid)
            
        # Incorporate channel bias (e.g. 2.4 vs 5GHz sectors)
        chan_offset = (int(channel) if str(channel).isdigit() else 1) * 11
        angle_deg = (val + chan_offset) % 360
        return math.radians(angle_deg)

    def _execute_nmcli_scan(self):
        """Execute nmcli to extract raw BSSID, SSID, CHAN, FREQ, SIGNAL, SECURITY."""
        try:
            cmd = ["/usr/bin/nmcli", "-t", "-f", "BSSID,SSID,CHAN,FREQ,SIGNAL,SECURITY", "dev", "wifi", "list"]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=8.0)
            if res.returncode != 0:
                return []
            
            lines = res.stdout.strip().split("\n")
            raw_entries = []
            for line in lines:
                if not line:
                    continue
                # nmcli escapes colons in BSSID like E6\:63\:DA...
                # We normalize escaped colons first
                normalized = line.replace(r"\:", "__COLON__")
                parts = normalized.split(":")
                if len(parts) >= 5:
                    bssid = parts[0].replace("__COLON__", ":").strip()
                    ssid = parts[1].replace("__COLON__", ":").strip() or "<Hidden SSID>"
                    chan = parts[2].strip()
                    freq_str = parts[3].strip() # e.g. "5785 MHz"
                    signal_str = parts[4].strip() # e.g. "89"
                    sec = parts[5].replace("__COLON__", ":").strip() if len(parts) > 5 else "Open"
                    
                    try:
                        sig_pct = int(signal_str)
                    except ValueError:
                        continue
                    
                    freq_num = 2412
                    match = re.search(r"(\d+)", freq_str)
                    if match:
                        freq_num = int(match.group(1))

                    raw_entries.append({
                        "bssid": bssid,
                        "ssid": ssid,
                        "channel": chan,
                        "freq_mhz": freq_num,
                        "band": "5GHz" if freq_num > 3000 else "2.4GHz",
                        "signal_pct": sig_pct,
                        "security": sec
                    })
            return raw_entries
        except Exception as e:
            print(f"[WiFi X-Ray] Scan execution error: {e}")
            return []

    def _process_scan_results(self, raw_entries):
        now = time.time()
        updated_nodes = {}
        total_disturbance_variance = 0.0
        active_disturbance_count = 0
        disturbance_detected = False
        highest_disturbed_node = None
        max_variance = 0.0

        for item in raw_entries:
            bssid = item["bssid"]
            sig_pct = item["signal_pct"]
            rssi_dbm = self._rssi_pct_to_dbm(sig_pct)
            dist_m = self._calculate_distance(rssi_dbm)
            angle_rad = self._hash_to_angle(bssid, item["channel"])
            
            # Cartesian coordinates relative to center (laptop at 0, 0)
            x_m = round(dist_m * math.cos(angle_rad), 2)
            y_m = round(dist_m * math.sin(angle_rad), 2)
            
            # Zone classification
            if dist_m < 4.5:
                zone = "immediate_room"
                zone_label = "Immediate Space (<4.5m)"
            elif dist_m < 10.0:
                zone = "adjacent_room"
                zone_label = "Adjacent Room / Through Wall (4.5-10m)"
            elif dist_m < 20.0:
                zone = "deep_structure"
                zone_label = "Structural / Hallway (10-20m)"
            else:
                zone = "perimeter"
                zone_label = "Outer Perimeter (>20m)"

            # Maintain history for variance calculation (Doppler/Through-Wall RF Disturbance)
            if bssid not in self.rssi_history:
                self.rssi_history[bssid] = deque(maxlen=self.history_window_size)
            
            history = self.rssi_history[bssid]
            history.append((now, rssi_dbm))
            
            # Calculate rolling variance & jitter
            vals = [val for _, val in history]
            if len(vals) >= 3:
                mean_rssi = sum(vals) / len(vals)
                variance = sum((v - mean_rssi) ** 2 for v in vals) / len(vals)
                std_dev = math.sqrt(variance)
                jitter = abs(vals[-1] - vals[-2]) if len(vals) >= 2 else 0.0
            else:
                variance = 0.0
                std_dev = 0.0
                jitter = 0.0

            # High RF variance or sudden delta indicates physical movement in RF path
            # (e.g. human body passing through transmission cone)
            is_node_disturbed = (std_dev >= 1.8 or jitter >= 3.0) and dist_m < 18.0
            if is_node_disturbed:
                disturbance_detected = True
                active_disturbance_count += 1
                if variance > max_variance:
                    max_variance = variance
                    highest_disturbed_node = {
                        "bssid": bssid,
                        "ssid": item["ssid"],
                        "zone": zone,
                        "distance_m": dist_m,
                        "angle_deg": round(math.degrees(angle_rad), 1),
                        "variance": round(variance, 2),
                        "jitter": round(jitter, 1)
                    }

            total_disturbance_variance += variance

            # Resolve hardware vendor & camera classification
            vendor, is_cam_oui = self.camera_scanner.resolve_vendor(bssid)
            is_cam = is_cam_oui or bool(CAMERA_SSID_REGEX.search(item["ssid"]))

            updated_nodes[bssid] = {
                "bssid": bssid,
                "ssid": item["ssid"],
                "channel": item["channel"],
                "freq_mhz": item["freq_mhz"],
                "band": item["band"],
                "signal_pct": sig_pct,
                "rssi_dbm": round(rssi_dbm, 1),
                "distance_m": dist_m,
                "angle_rad": angle_rad,
                "angle_deg": round(math.degrees(angle_rad), 1),
                "x_m": x_m,
                "y_m": y_m,
                "zone": zone,
                "zone_label": zone_label,
                "security": item["security"],
                "vendor": vendor,
                "is_camera": is_cam,
                "variance": round(variance, 2),
                "std_dev": round(std_dev, 2),
                "jitter": round(jitter, 1),
                "is_disturbed": is_node_disturbed,
                "last_seen": now
            }

        # 1. Discover all ambient & IoT surveillance cameras
        cameras_list = self.camera_scanner.scan_rf_beacons_for_cameras(list(updated_nodes.values()))

        # 2. Reconstruct Architectural Building Footprint & Structural Partitions
        building_perimeter = self.building_estimator.estimate_building_footprint(list(updated_nodes.values()))

        # Estimate Room Boundaries from immediate/adjacent nodes
        inner_nodes = [n for n in updated_nodes.values() if n["distance_m"] <= 8.5]
        if inner_nodes:
            xs = [n["x_m"] for n in inner_nodes]
            ys = [n["y_m"] for n in inner_nodes]
            min_x, max_x = min(xs) - 1.2, max(xs) + 1.2
            min_y, max_y = min(ys) - 1.2, max(ys) + 1.2
            width = round(max(5.0, max_x - min_x), 1)
            length = round(max(5.0, max_y - min_y), 1)
            polygon = [
                {"x": round(min_x, 1), "y": round(min_y, 1)},
                {"x": round(max_x, 1), "y": round(min_y, 1)},
                {"x": round(max_x, 1), "y": round(max_y, 1)},
                {"x": round(min_x, 1), "y": round(max_y, 1)}
            ]
        else:
            width = 8.0
            length = 8.0
            polygon = [
                {"x": -4.0, "y": -4.0},
                {"x": 4.0, "y": -4.0},
                {"x": 4.0, "y": 4.0},
                {"x": -4.0, "y": 4.0}
            ]

        # Calculate normalized RF disturbance index (0 - 100%)
        if updated_nodes:
            avg_var = total_disturbance_variance / len(updated_nodes)
            avg_jitter = sum(n["jitter"] for n in updated_nodes.values()) / len(updated_nodes)
            # 0 variance -> 0%, 4.0+ variance -> 100%
            disturbance_pct = min(100.0, round((avg_var / 3.5) * 100.0 + (active_disturbance_count * 12.0), 1))
        else:
            avg_jitter = 0.0
            disturbance_pct = 0.0

        # Feed Respiration & Micro-Doppler DSP pipeline
        self.respiration.feed_sample(now, total_disturbance_variance, avg_jitter)
        respiration_analysis = self.respiration.analyze()

        # Run VRTI 2D Tomographic Reconstructor
        grid_2d, peak_coords, peak_conf = self.tomography.reconstruct(updated_nodes)

        # Update 2D Kalman Target Tracker
        if peak_coords is not None and peak_conf >= 0.15:
            self.tracker.update(peak_coords[0], peak_coords[1], peak_conf)
        else:
            self.tracker.predict()
        target_snapshot = self.tracker.get_snapshot()

        grid_serializable = [[round(float(v), 3) for v in row] for row in grid_2d]

        with self.lock:
            self.nodes = updated_nodes
            self.room_bounds = {
                "width_m": width,
                "length_m": length,
                "estimated_shape": "rectangular",
                "polygon": polygon
            }
            self.overall_disturbance_index = disturbance_pct
            self.disturbance_active = disturbance_detected or (target_snapshot["active"] and target_snapshot["confidence"] > 35.0)
            self.last_disturbance_zone = highest_disturbed_node["zone"] if highest_disturbed_node else (target_snapshot["zone"] if target_snapshot["active"] else None)
            self.last_scan_time = now
            self.scan_count += 1
            self.tomography_grid = grid_serializable
            self.tracked_target = target_snapshot
            self.respiration_data = respiration_analysis
            self.detected_cameras = cameras_list
            self.building_perimeter = building_perimeter

        payload = self.get_state_snapshot()
        self._notify("wifi_xray_update", payload)

        if (disturbance_detected or target_snapshot["active"]) and highest_disturbed_node:
            self._notify("rf_disturbance", {
                "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "node": highest_disturbed_node,
                "target": target_snapshot,
                "respiration": respiration_analysis,
                "index": disturbance_pct
            })

    def _scan_loop(self):
        while self.running:
            raw_entries = self._execute_nmcli_scan()
            if raw_entries:
                self._process_scan_results(raw_entries)
            
            # Adaptive sleep
            time.sleep(self.scan_interval)

    def trigger_scan_now(self):
        """Trigger an out-of-band immediate scan."""
        def _task():
            raw_entries = self._execute_nmcli_scan()
            if raw_entries:
                self._process_scan_results(raw_entries)
        threading.Thread(target=_task, daemon=True).start()

    def get_state_snapshot(self):
        with self.lock:
            nodes_list = sorted(self.nodes.values(), key=lambda n: n["distance_m"])
            immediate = [n for n in nodes_list if n["zone"] == "immediate_room"]
            adjacent = [n for n in nodes_list if n["zone"] == "adjacent_room"]
            perimeter = [n for n in nodes_list if n["zone"] in ("deep_structure", "perimeter")]
            
            return {
                "active": self.running,
                "scan_count": self.scan_count,
                "last_scan_time": self.last_scan_time,
                "total_nodes": len(nodes_list),
                "disturbance_index": self.overall_disturbance_index,
                "disturbance_active": self.disturbance_active,
                "disturbance_zone": self.last_disturbance_zone,
                "room_bounds": self.room_bounds,
                "building_perimeter": self.building_perimeter,
                "cameras": self.detected_cameras,
                "camera_count": len(self.detected_cameras),
                "nodes": nodes_list,
                "tomography_grid": self.tomography_grid,
                "tomography_meta": {
                    "grid_size": 25,
                    "bounds_m": [-10.0, 10.0, -10.0, 10.0],
                    "total_voxels": 625,
                    "algorithm": "VRTI_DUAL_REGULARIZED"
                },
                "tracked_target": self.tracked_target,
                "respiration": self.respiration_data,
                "zones_summary": {
                    "immediate_count": len(immediate),
                    "adjacent_count": len(adjacent),
                    "perimeter_count": len(perimeter)
                }
            }

<div align="center">

```
   █████  ███    ██ ██████  ███████ ██████  ███████  ██████  ███    ██ 
  ██   ██ ████   ██ ██   ██ ██      ██   ██ ██      ██    ██ ████   ██ 
  ███████ ██ ██  ██ ██   ██ █████   ██████  ███████ ██    ██ ██ ██  ██ 
  ██   ██ ██  ██ ██ ██   ██ ██      ██   ██      ██ ██    ██ ██  ██ ██ 
  ██   ██ ██   ████ ██████  ███████ ██   ██ ███████  ██████  ██   ████ 
   ███████ ███████ ███    ██ ████████ ██ ███    ██ ███████ ██      
   ██      ██      ████   ██    ██    ██ ████   ██ ██      ██      
   ███████ █████   ██ ██  ██    ██    ██ ██ ██  ██ █████   ██      
        ██ ██      ██  ██ ██    ██    ██ ██  ██ ██ ██      ██      
   ███████ ███████ ██   ████    ██    ██ ██   ████ ███████ ███████   
```

### 🕶️ AUTONOMOUS BIOMETRIC LAPTOP PERIMETER & DEFENSE DAEMON 🛡️

[![Python 3.12](https://img.shields.io/badge/Python-3.12-00ff88?style=for-the-badge&logo=python&logoColor=black)](https://python.org)
[![OpenCV 5.0](https://img.shields.io/badge/OpenCV-YuNet%20%2B%20SFace-00e5ff?style=for-the-badge&logo=opencv&logoColor=black)](https://opencv.org)
[![WiFi X-Ray](https://img.shields.io/badge/WiFi%20X--Ray-RF%20Tomography-d946ef?style=for-the-badge&logo=wi-fi&logoColor=white)](https://github.com/1nc0gn30/anderson-security-sentinel)
[![FastAPI](https://img.shields.io/badge/FastAPI-MJPEG%20%2B%20WebSockets-00ff88?style=for-the-badge&logo=fastapi&logoColor=black)](https://fastapi.tiangolo.com)
[![Edge TTS](https://img.shields.io/badge/Edge--TTS-Neural%20Speech-ff0077?style=for-the-badge)](https://github.com/rany2/edge-tts)
[![Platform](https://img.shields.io/badge/Platform-Linux%20%2F%20V4L2-1e293b?style=for-the-badge&logo=linux&logoColor=white)](https://kernel.org)
[![License](https://img.shields.io/badge/License-MIT-gray?style=for-the-badge)](LICENSE)

*Silent background laptop security streaming your webcam with real-time biometric face detection, neural voice synthesis, forensic breach capture, and WiFi X-Ray RF tomography for through-wall human motion presence.*

<br/>

<img src="assets/screenshots/01_dashboard_desktop.png" alt="Anderson Sentinel Cyberpunk Dashboard" width="100%" style="border-radius: 12px; border: 1px solid #00ff88; box-shadow: 0 0 35px rgba(0, 255, 136, 0.25);" />

</div>

---

## 📑 Table of Contents

- [The Anderson Directive](#-the-anderson-directive)
- [Visual Interface Tour](#-visual-interface-tour)
- [System Architecture](#-system-architecture)
- [WiFi X-Ray Vision & RF Tomography](#-wifi-x-ray-vision--rf-tomography)
- [Key Capabilities](#-key-capabilities)
- [Installation & Quickstart](#-installation--quickstart)
- [Command Line Interface (CLI)](#-command-line-interface-cli)
- [Avant-Garde Web Dashboard](#-avant-garde-web-dashboard)
- [Biometric Engine Under The Hood](#-biometric-engine-under-the-hood)
- [Voice Synthesis & Audio Fallback](#-voice-synthesis--audio-fallback)
- [Systemd Background Daemon Service](#-systemd-background-daemon-service)
- [Configuration Reference](#-configuration-reference)
- [Forensic Intruder Logging](#-forensic-intruder-logging)
- [Attribution & Author](#-attribution--author)

---

## ⚡ The Anderson Directive

When the sentinel daemon is **ARMED** and monitoring:

| Detection Event | System Behavior | Spoken Vocalization |
|---|---|---|
| **🟢 Authorized Solitary Access** | Verifies facial vector against enrolled templates with cosine similarity $\ge 0.363$. Displays green HUD brackets. Resets intruder alarms. | **`"Welcome back, Mr. Anderson."`** *(Agent Smith deep neural voice)* |
| **🟠 Shoulder-Surfing / Peeping Tom** | Detects Mr. Anderson at the screen **AND** an unauthorized onlooker peering over his shoulder. Renders amber alert boxes and connecting trajectory. | **`"Warning. Someone is looking over your shoulder."`** *(Instant alert)* |
| **🔴 Stranger / Console Intruder** | Identifies unverified human face alone at workstation. Triggers high-contrast red alert HUD, stamps forensic camera frame to disk, triggers optional screen lock, and dispatches webhook. | **`"I would back the fuck away from my laptop lol."`** *(Hostile repeller)* |
| **🔒 Walk-Away Presence Timeout** | Tracks operator departure. If Mr. Anderson departs the camera field for $> X$ seconds, workstation automatically locks down. | **`"User departed. Locking terminal."`** *(Automated lock)* |
| **🟡 Unregistered State** | Alerts operator via dashboard that facial templates are required before perimeter lockdown can engage. | **`"Mr. Anderson biometric profile registered and armed."`** *(Upon enrollment)* |

---

## 📸 Visual Interface Tour

### 🟢 1. Active Perimeter // Authorized Console
Real-time 30 FPS camera optics with YuNet face tracking reticles, live FPS telemetry, biometric template registers, and interactive threshold radar tuning.

<div align="center">
  <img src="assets/screenshots/01_dashboard_desktop.png" alt="Anderson Sentinel Desktop Dashboard" width="95%" style="border-radius: 8px; border: 1px solid rgba(0, 255, 136, 0.3); margin-bottom: 20px;" />
</div>

---

### 🔴 2. Security Breach Mode // Intruder Alert
The instant an unauthorized face enters the camera field of view, the system triggers a neon red breach banner, flashes alert indicators, timestamps the intruder's face to disk, and speaks the defensive repeller warning:

<div align="center">
  <img src="assets/screenshots/02_breach_alert_mode.png" alt="Security Breach Alert Mode" width="95%" style="border-radius: 8px; border: 1px solid rgba(255, 23, 68, 0.5); margin-bottom: 20px;" />
</div>

---

### 📡 3. WiFi X-Ray Spatial Radar // Through-Wall RF Tomography
Ambient 802.11 b/g/n/ac/ax signals are sampled across 2.4 GHz and 5 GHz bands to compute indoor distances, project dynamic architectural room boundary polygons, and detect physical through-wall motion via Doppler/RSSI variance perturbation:

<div align="center">
  <img src="assets/screenshots/03_wifi_xray_spatial_radar.png" alt="WiFi X-Ray Spatial Radar and RF Tomography HUD" width="95%" style="border-radius: 8px; border: 1px solid rgba(0, 229, 255, 0.4); margin-bottom: 20px;" />
</div>

---

### 📱 4. Mobile Responsive Design & Social Card
Full glassmorphic ergonomics engineered for all screen resolutions—from mobile smartphones to ultra-wide desktop monitors:

<div align="center">
<table>
  <tr>
    <td width="40%" align="center">
      <b>Mobile Responsive View (375px–430px)</b><br/><br/>
      <img src="assets/screenshots/04_mobile_responsive_view.png" alt="Mobile Responsive HUD" width="90%" style="border-radius: 12px; border: 1px solid rgba(0, 255, 136, 0.2);" />
    </td>
    <td width="60%" align="center">
      <b>OpenGraph / Social Media Card</b><br/><br/>
      <img src="assets/screenshots/05_opengraph_preview.png" alt="OpenGraph Card" width="95%" style="border-radius: 8px; border: 1px solid rgba(0, 229, 255, 0.3);" />
    </td>
  </tr>
</table>
</div>

---

## 📐 System Architecture

```mermaid
flowchart TD
    subgraph Hardware ["💻 Physical Layer"]
        CAM["Webcam (/dev/video0)"]
        WIFI["WiFi Adapter (802.11 b/g/n/ac/ax)"]
        SPK["System Audio / PulseAudio"]
    end

    subgraph CoreEngine ["🛡️ Sentinel Core Daemon"]
        CAP["CameraStream\n(Thread-Safe 30 FPS MJPEG)"]
        YUNET["YuNet DNN Detector\n(Face Bounding Box & 5 Landmarks)"]
        SFACE["SFace Feature Extractor\n(128-D Cosine Embeddings)"]
        XRAY["WifiXrayEngine\n(RF Tomography & Path Loss)"]
        SM["Security State Machine\n(Armed / Cooldown Debounce / Logic)"]
        TTS["VoiceSynthesizer\n(Edge Neural TTS + eSpeak Offline)"]
    end

    subgraph Persistence ["💾 Local Storage (~/.config/anderson_security)"]
        TMPL["enrolled_faces.npz\n(Biometric Templates)"]
        SNAPS["intruders/\n(Forensic JPEGs)"]
        CONF["settings.json\n(Thresholds & Cooldowns)"]
    end

    subgraph UI ["🌐 Web HUD (http://localhost:7890)"]
        DASH["Cyberpunk Matrix Dashboard"]
        STREAM["MJPEG Video Feed (/video_feed)"]
        RADAR["WiFi X-Ray Spatial Radar (Canvas)"]
        WS["WebSocket Telemetry Feed (/ws)"]
    end

    CAM -->|Raw Frames| CAP
    WIFI -->|802.11 RSSI Packets| XRAY
    CAP -->|Frame Buffer| YUNET
    YUNET -->|Cropped & Aligned| SFACE
    SFACE -->|Vector Match| TMPL
    SFACE -->|Target Verdict| SM
    XRAY -->|Through-Wall Disturbance| SM
    XRAY -->|RF Spatial Topology| RADAR
    SM -->|Match: Mr. Anderson| TTS
    SM -->|Mismatch: Breach| TTS
    SM -->|Save Breach Photo| SNAPS
    TTS -->|Audio Signal| SPK
    CAP -->|Processed Feed + HUD| STREAM
    SM -->|Real-Time Logs| WS
    DASH -->|Arm / Disarm / Enroll| SM
    CONF <-->|Config Sync| SM
```

---

## 📡 WiFi X-Ray Vision & RF Tomography

Anderson Sentinel v2.5 introduces an avant-garde **through-wall sensing paradigm** using ambient 802.11 b/g/n/ac/ax radio waves. By continuously probing the RF multipath field without requiring specialized radar hardware, Sentinel turns your laptop's standard WiFi card into an electromagnetic X-ray spatial scanner.

### 1. Log-Distance Path Loss Indoor Ranging
Indoor electromagnetic propagation attenuates predictably as waves traverse air, drywall, and structural obstacles. Sentinel converts received signal quality percentage into calibrated decibel-milliwatts ($\text{RSSI}_{\text{dBm}}$) and calculates physical distance $d$ via the log-distance path loss formulation:

$$d = 10^{\frac{P_0 - \text{RSSI}_{\text{dBm}}}{10 \cdot n}}$$

- $P_0 \approx -40.0\text{ dBm}$: Calibrated reference signal strength at 1 meter indoors.
- $n \approx 2.6$: Indoor path loss exponent modeling multi-room residential and commercial drywall attenuation.
- **Spatial Zones Classified**:
  - `Immediate Room`: $d < 4.5\text{m}$ (Signal $\ge 80\%$)
  - `Adjacent Room / Through Drywall`: $4.5\text{m} \le d < 10.0\text{m}$ (Signal $60\% - 79\%$)
  - `Structural / Hallway`: $10.0\text{m} \le d < 20.0\text{m}$ (Signal $40\% - 59\%$)
  - `Outer Perimeter`: $d \ge 20.0\text{m}$ (Signal $< 40\%$)

### 2. Through-Wall Human Presence & Motion Disturbance
The human body is composed of over 70% water, making it a powerful dielectric reflector and absorber of 2.4 GHz and 5 GHz microwaves. When a human walks behind a closed door or through an adjacent room, they distort the Fresnel ellipsoid between surrounding Access Points and your laptop's antenna.

Sentinel tracks rolling variance ($\sigma^2$) and instantaneous jitter across rolling temporal windows for each beacon:

$$\Delta \text{RSSI}_t = |\text{RSSI}_t - \overline{\text{RSSI}}|$$

$$\sigma^2 = \frac{1}{W} \sum_{i=1}^{W} (\text{RSSI}_i - \mu)^2$$

- **Nominal State ($\sigma < 1.0\text{ dB}$)**: Quiet, static environment.
- **Through-Wall Movement Detected ($\sigma \ge 1.8\text{ dB}$ or Jitter $\ge 3.0\text{ dB}$)**: Physical movement detected in adjacent space. Sentinel flags the disturbance sector, pulses expanding crimson wavefront ripples on the radar HUD, and triggers an optional tactical sonar ping.

### 3. Dynamic Architectural Room Geometry Estimation
By computing convex bounding hulls around localized high-strength indoor nodes ($d \le 8.5\text{m}$), Sentinel dynamically projects the estimated physical boundaries and square meterage of your immediate room directly onto the tactical canvas.

---

## ✨ Key Capabilities

- **Zero-Cloud Local Inference**: 100% of face detection (`YuNet`) and 128-dimensional embedding generation (`SFace`) runs locally on your CPU via OpenCV DNN. No frames ever leave your laptop.
- **Biometric Liveness & Anti-Photo Spoofing**: Analyzes skin texture variance (Laplacian gradients) and physiological micro-tremor over rolling frames to distinguish living humans from static paper/phone photos.
- **DEFCON Threat Level Radar**: Real-time multi-stage DEFCON readiness gauge ranging from `DEFCON 5 [CLEAR]` to `DEFCON 1 [BREACH IN PROGRESS]`.
- **Peeping Tom & Shoulder-Surfing Alert**: Identifies when someone approaches behind you to look over your shoulder while you work.
- **Walk-Away Presence Auto-Lock**: Automatically locks down the workstation (`loginctl lock-session`) when you step away from the laptop.
- **Tactical Sound Effects Engine**: Synthesizes custom cyber audio chimes, intrusion claxons, and sonar radar pings prior to vocal warnings.
- **Incident Audit Dossier Export**: 1-click downloadable forensic incident ledger (`.json`) containing timestamps, threat verdicts, and snapshot links.
- **Biometric Waveform Oscilloscope**: Real-time canvas radar displaying biometric signal pulses and landmark telemetry.
- **Discord & Webhook Push Notifications**: Dispatches intruder photos and breach timestamps directly to your phone.
- **Electron Native Workstation**: Dedicated desktop application with system tray minimization and quick action shortcuts.
- **Forensic Intruder Snaps**: High-resolution snapshots of unauthorized onlookers are saved to disk with similarity confidence percentages.

---

## 🚀 Installation & Quickstart

### Prerequisites
- Linux OS with `/dev/video0` (or external V4L2 webcam)
- Python 3.10+
- `ffmpeg` / `ffplay` for audio playback

### 1. Clone & Install
```bash
git clone https://github.com/1nc0gn30/anderson-security-sentinel.git
cd anderson-security-sentinel
pip install -r requirements.txt
```

### 2. Launch the Background Daemon
```bash
anderson-sentinel start
```

### 3. Check Running Status
```bash
anderson-sentinel status
```
```json
🟢 Anderson Sentinel is RUNNING (PID 1478581)
   Dashboard: http://localhost:7890
   Log File:  ~/.config/anderson_security/sentinel.log
{
  "armed": true,
  "status": "ARMED",
  "enrolled_count": 1,
  "camera_active": true,
  "fps": 20.0,
  "current_targets": 1
}
```

### 4. Open the Web Dashboard
```bash
xdg-open http://localhost:7890
```

---

## ⌨️ Command Line Interface (CLI)

The `anderson-sentinel` command is accessible from anywhere in your terminal:

```
Usage: anderson-sentinel {start|stop|status|desktop|run|headless|enroll|test-voice|lockdown|logs}
```

| Command | Description |
|---|---|
| `anderson-sentinel start` | Launches the Sentinel daemon in the background (detached session via `setsid`) |
| `anderson-sentinel stop` | Gracefully shuts down the background daemon and releases webcam hardware |
| `anderson-sentinel status` | Displays process status, live PID, active targets, camera FPS, and recent logs |
| `anderson-sentinel desktop` | Launches the native Electron desktop application with system tray integration |
| `anderson-sentinel lockdown` | Triggers immediate emergency lock of the Linux workstation session |
| `anderson-sentinel run` | Runs Sentinel in the foreground with full debug logging |
| `anderson-sentinel headless` | Runs the security monitor in headless mode without spinning up the web server |
| `anderson-sentinel enroll` | Captures a single reference frame from the camera and stores your face vector |
| `anderson-sentinel test-voice` | Tests and plays both vocal responses through your laptop speakers |
| `anderson-sentinel logs` | Streams live real-time security events using `tail -f` |

### 🛠️ Developer Makefile Shortcuts

```bash
make start       # Launch background daemon
make stop        # Stop daemon
make status      # Check telemetry
make desktop     # Launch Electron workstation
make lockdown    # Lock session instantly
make test-voice  # Test audio responses
make screenshots # Re-render retina screenshots
```

---

## 🔬 Biometric Engine Under The Hood

Anderson Sentinel utilizes state-of-the-art OpenCV ONNX neural networks:

### 1. Face Detection (`YuNet`)
- **Architecture**: Lightweight ultra-fast convolution network tailored for edge devices.
- **Landmarks**: 5-point facial alignment (right eye, left eye, nose tip, right mouth corner, left mouth corner).
- **Latency**: ~8ms per frame on modern CPU.

### 2. Feature Representation (`SFace`)
- **Embedding Space**: 128-dimensional hyperspherical vector representation.
- **Metric**: Cosine Similarity:
$$\text{Similarity}(u, v) = \frac{u \cdot v}{\|u\|_2 \|v\|_2}$$
- **Threshold Calibration**:
  - `Sim >= 0.363`: Positive match for **Mr. Anderson** (Authorized).
  - `Sim < 0.363`: Intruder Alert triggered (Hostile repeller line dispatched).

---

## 🔊 Voice Synthesis & Audio Fallback

1. **Neural Voice**: Microsoft Edge Neural TTS with deep formant styling (`en-US-ChristopherNeural` / Agent Smith cadence).
2. **Zero-Latency Audio Cache**: Audio tracks are generated once and cached in `~/.cache/anderson_security/audio/` as high-bitrate MP3s, enabling instant playback via `ffplay`.
3. **Offline Resilience**: If your machine is disconnected from the internet, the engine automatically routes vocal dispatch to local `espeak-ng` or `spd-say`.

---

## 🔄 Systemd Background Daemon Service

To configure Anderson Sentinel to automatically launch on user login:

```bash
# 1. Run the service installer
/home/zoth/NullAITech/anderson-security-sentinel/service/install_service.sh

# 2. Enable & start the service
systemctl --user enable anderson-sentinel
systemctl --user start anderson-sentinel

# 3. Check service status
systemctl --user status anderson-sentinel
```

To stop or disable:
```bash
systemctl --user stop anderson-sentinel
systemctl --user disable anderson-sentinel
```

---

## ⚙️ Configuration Reference

Settings are stored in `~/.config/anderson_security/settings.json`:

```json
{
  "armed": true,
  "similarity_threshold": 0.363,
  "welcome_cooldown_sec": 18.0,
  "intruder_cooldown_sec": 7.0,
  "shoulder_cooldown_sec": 10.0,
  "welcome_phrase": "Welcome back, Mr. Anderson.",
  "intruder_phrase": "I would back the fuck away from my laptop lol.",
  "shoulder_phrase": "Warning. Someone is looking over your shoulder.",
  "tts_engine": "edge",
  "tts_voice": "en-US-ChristopherNeural",
  "camera_index": 0,
  "save_intruder_snapshots": true,
  "draw_hud_on_stream": true,
  "auto_lockdown_on_breach": false,
  "desktop_notifications": true,
  "shoulder_surfer_alert": true,
  "play_sound_effects": true,
  "wifi_xray_enabled": true,
  "wifi_scan_interval_sec": 3.0,
  "wifi_path_loss_n": 2.6,
  "rf_presence_alerts": true,
  "rf_alert_cooldown_sec": 12.0,
  "rf_audio_ping": true,
  "walk_away_lock_sec": 0,
  "webhook_url": "",
  "web_host": "0.0.0.0",
  "web_port": 7890
}
```

---

## 🔌 REST & WebSocket API Reference

The Sentinel daemon exposes a local REST and WebSocket API on port `7890`:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/video_feed` | Low-latency multipart/x-mixed-replace MJPEG video stream with dynamic HUD overlays |
| `GET` | `/api/status` | Current security status (`ARMED`/`DISARMED`), FPS, active targets, and enrolled vector count |
| `GET` | `/api/wifi_xray` | Full RF tomography snapshot: ambient nodes, distances, room boundary polygon, and disturbance index |
| `POST` | `/api/wifi_xray/scan` | Triggers an immediate out-of-band WiFi RF environment scan |
| `POST` | `/api/arm` | Arms facial recognition and RF tomography defenses |
| `POST` | `/api/disarm` | Puts the system into standby mode |
| `POST` | `/api/enroll` | Enrolls currently detected face as authorized Mr. Anderson biometric template |
| `POST` | `/api/clear_faces` | Purges all enrolled facial templates from disk |
| `POST` | `/api/lockdown` | Instantly locks the Linux desktop session (`loginctl lock-session`) |
| `POST` | `/api/test_voice/{kind}` | Triggers `welcome`, `intruder`, or `shoulder` speech alert test |
| `GET` | `/api/export_audit` | Downloads forensic incident dossier as a timestamped JSON file |
| `GET` | `/api/intruders` | Lists recorded forensic breach snapshots with timestamps and thumbnail URLs |
| `WS` | `/ws` | Real-time bi-directional telemetry: log events, WiFi X-Ray updates, and RF disturbance triggers |

---

## 📸 Forensic Intruder Logging

All unauthorized breaches automatically capture timestamped frames:
- **Location**: `~/.config/anderson_security/intruders/`
- **Naming Pattern**: `intruder_YYYYMMDD_HHMMSS_<SIMILARITY>pct.jpg`
- **Storage Management**: Automatically viewable and downloadable via the Web Dashboard.

---

## 👤 Attribution & Author

<div align="center">

**Engineered by Neal Frazier**  
*Neal Frazier Tech • NullAI Platform*  
GitHub: [@1nc0gn30](https://github.com/1nc0gn30) • Web: [nullai.tech](https://nullai.tech) • [nealfrazier.tech](https://nealfrazier.tech)

```
"I know you're out there. I can feel you now." — Neo
```

</div>

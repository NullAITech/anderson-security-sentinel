<div align="center">
  <img src="assets/hero-banner.svg" alt="Anderson Security Sentinel — Architecture Banner" width="100%" />
</div>

<br />

<div align="center">
  <a href="https://zoth.nullai.tech/tools/anderson-security-sentinel"><img src="https://img.shields.io/badge/Zoth_Studio_v2-Dossier-D4AF37?style=for-the-badge" alt="Zoth Studio v2 Dossier" /></a>
  <a href="http://127.0.0.1:8103"><img src="https://img.shields.io/badge/Workstation-127.0.0.1:8103-00FF88?style=for-the-badge" alt="Loopback Port 8103" /></a>
  <a href="https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X"><img src="https://img.shields.io/badge/Support-Buy_Us_a_Coffee-FFDD00?style=for-the-badge" alt="Buy Us a Coffee" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge" alt="MIT License" /></a>
</div>

# Anderson Security Sentinel

Local biometric workstation perimeter daemon (`127.0.0.1:8103`) combining OpenCV `YuNet` + `SFace` facial recognition, shoulder-surfing detection, `sysfs` USB BadUSB/HID tripwire protection, BlueZ BLE proximity radar, 802.11 RSSI variance RF tomography (`WifiXrayEngine`), simulated thermal/night-vision optics shaders, and SHA-256 chain-of-custody incident dossiers.

<div align="center">
  <img src="assets/screenshots/01_dashboard_desktop.png" alt="Anderson Security Sentinel Desktop Dashboard" width="96%" />
</div>

## Overview

| Property | Specification |
| :--- | :--- |
| **Tool ID** | `anderson-security-sentinel` |
| **Category** | `Security & OpSec` |
| **Loopback Workstation** | `http://127.0.0.1:8103` (`python3 server.py --host 127.0.0.1 --port 8103`) |
| **Zoth Studio v2 Dossier** | [`https://zoth.nullai.tech/tools/anderson-security-sentinel`](https://zoth.nullai.tech/tools/anderson-security-sentinel) (`http://127.0.0.1:3000/tools/anderson-security-sentinel`) |
| **ZothOS v3.4.0 CLI** | `anderson-sentinel` (`bin/anderson-sentinel`) and `anderson-security-sentinel-tui` |
| **Biometric Pipeline** | OpenCV ONNX `YuNet` (5-point landmarks) + `SFace` (128-D cosine similarity `>= 0.363`) |
| **License** | MIT — 100% Free & Open-Source |

## Architecture

1. **Local Biometric & Liveness Engine (`engine/detector.py`, `engine/camera_stream.py`)**
   - Captures V4L2 webcam frames on CPU, detects faces with `YuNet`, computes 128-D `SFace` embeddings against `~/.config/anderson_security/enrolled_faces.npz`, and evaluates Laplacian skin-texture variance to reject static photo spoofs.
   - Distinguishes four perimeter states: authorized solitary operator, shoulder-surfing onlooker (authorized face + unknown face), console intruder (unknown face alone), and walk-away presence timeout.
2. **802.11 RF Tomography & Kalman Target Filter (`engine/wifi_xray.py`, `engine/rf_tomography.py`)**
   - Converts ambient 2.4/5 GHz RSSI measurements into log-distance indoor path-loss estimates ($d = 10^{(P_0 - \text{RSSI}) / (10n)}$, $P_0 = -40\text{ dBm}$, $n = 2.6$).
   - Reconstructs a $25 \times 25$ (625-voxel) link-variance grid via regularized dual-space inversion $\hat{x} = W^T(WW^T + \alpha I)^{-1}y$ ($\alpha = 0.22$) and tracks moving centroids with a 2D constant-velocity `KalmanHumanTracker`.
3. **Hardware Tripwire & BLE Counter-Surveillance (`engine/usb_guard.py`, `engine/bluetooth_guard.py`)**
   - Diffs `/sys/bus/usb/devices/` against `~/.config/anderson_security/usb_baseline.json` to trigger `loginctl lock-session` and a 3-frame forensic burst upon unauthorized USB insertion.
   - Monitors BlueZ `bluetoothctl` RSSI proximity and OUI camera vendor fingerprints.
4. **Tamper-Evident Incident Dossier (`engine/forensic_dossier.py`, `web/server.py`)**
   - Records SHA-256 digests of `~/.config/anderson_security/intruders/*.jpg` alongside USB/BLE/RF snapshots, exportable as JSON (`/api/export_dossier`) or printable HTML (`/api/export_dossier_html`).

## Quickstart

```bash
git clone https://github.com/1nc0gn30/anderson-security-sentinel.git
cd anderson-security-sentinel
python3 -m pip install -e .

# Start the FastAPI loopback workstation on 127.0.0.1:8103
python3 server.py --host 127.0.0.1 --port 8103

# Or manage the background daemon via the CLI controller
./bin/anderson-sentinel start
./bin/anderson-sentinel status
```

> **Note on Configuration Defaults**: `server.py` and `bin/anderson-sentinel` bind to `127.0.0.1:8103` to match the Zoth Studio v2 tool matrix. Direct invocation of `python3 run.py` without `--port` reads `web_port` from `~/.config/anderson_security/settings.json` (default `7890`, bound to `127.0.0.1`).

## CLI & MCP Usage

### ZothOS v3.4.0 CLI (`bin/anderson-sentinel`)

```bash
./bin/anderson-sentinel --help
./bin/anderson-sentinel --json
./bin/anderson-sentinel start
./bin/anderson-sentinel status
./bin/anderson-sentinel enroll
./bin/anderson-sentinel test-voice
./bin/anderson-sentinel lockdown
./bin/anderson-sentinel headless
./bin/anderson-sentinel stop
```

### REST & WebSocket Endpoints (`127.0.0.1:8103`)

| Method & Route | Description |
| :--- | :--- |
| `GET /video_feed` | Multipart MJPEG camera stream with biometric reticle and shader overlays |
| `GET /api/status` | Armed state, camera FPS, active target count, and enrolled template count |
| `GET\|POST /api/vision_mode` | Query or switch camera shader (`optical`, `thermal`, `predator`) |
| `GET /api/usb_status`, `POST /api/usb/baseline` | Inspect `/sys/bus/usb/devices/` inventory or re-approve attached USB peripherals |
| `GET /api/bluetooth_status` | Operator BLE proximity and nearby beacon telemetry |
| `GET /api/wifi_xray`, `POST /api/wifi_xray/scan` | 802.11 RF tomography grid, Kalman state, and on-demand scan trigger |
| `POST /api/arm`, `POST /api/disarm` | Arm or disarm biometric and RF perimeter monitoring |
| `POST /api/enroll`, `POST /api/clear_faces` | Enroll current webcam face vector or purge stored templates |
| `POST /api/lockdown` | Lock the active Linux desktop session (`loginctl lock-session`) |
| `GET /api/intruders` | List recorded forensic intruder snapshots |
| `GET /api/export_dossier`, `GET /api/export_dossier_html` | Export SHA-256 chain-of-custody dossier in JSON or printable HTML |
| `WS /ws` | Real-time telemetry stream for breach events, RF updates, and USB/BLE alerts |

## Testing & Verification

```bash
# Run offline unit tests (settings persistence, bind resolution, path-loss math, Kalman filter)
python3 -m pytest -q tests/

# Verify CLI help and JSON output
./bin/anderson-sentinel --help
./bin/anderson-sentinel --json
```

## Support

Anderson Security Sentinel is 100% free and open-access with zero paywalls or blur locks. Optional support:

- ☕ **Buy Us a Coffee (Stripe)**: [https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X](https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X)
- ◎ **Solana Tip Address**: `GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK` (`solana:GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK`)

## License

Released under the [MIT License](LICENSE). Engineered by **Neal Frazier Tech** (`@1nc0gn30`) • **NullAI Platform** ([https://nullai.tech](https://nullai.tech)).

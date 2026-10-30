import os
import time
import asyncio
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Response
from fastapi.responses import StreamingResponse, FileResponse, HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from engine.sentinel import AndersonSentinel
from engine.config import INTRUDERS_DIR

sentinel = AndersonSentinel()

app = FastAPI(title="Anderson Sentinel // Autonomous Security Daemon")

CURRENT_DIR = Path(__file__).resolve().parent
STATIC_DIR = CURRENT_DIR / "static"
TEMPLATES_DIR = CURRENT_DIR / "templates"
PUBLIC_DIR = CURRENT_DIR.parent / "public"

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
if PUBLIC_DIR.is_dir():
    app.mount("/public", StaticFiles(directory=str(PUBLIC_DIR)), name="public")

@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "anderson-security-sentinel",
        "port": 8103,
        "armed": sentinel.settings.get("armed", True),
        "security_status": sentinel.security_status,
        "enrolled_count": len(sentinel.detector.enrolled_embeddings),
        "camera_active": sentinel.camera.is_active(),
        "license": "100% Free & Open Access (Zero Paywalls)"
    }

active_websockets = set()

def websocket_broadcaster(event_type, data):
    msg = {"type": event_type, "data": data}
    for ws in list(active_websockets):
        try:
            asyncio.run_coroutine_threadsafe(ws.send_json(msg), app.state.loop)
        except Exception:
            pass

@app.on_event("startup")
async def startup_event():
    app.state.loop = asyncio.get_running_loop()
    sentinel.add_listener(websocket_broadcaster)
    sentinel.start()

@app.on_event("shutdown")
async def shutdown_event():
    sentinel.stop()

@app.get("/favicon.ico")
async def favicon():
    svg_icon = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#030712"/><path d="M16 4 L28 9 L28 17 C28 23 23 27 16 29 C9 27 4 23 4 17 L4 9 Z" fill="none" stroke="#00ff88" stroke-width="2.5"/><circle cx="16" cy="16" r="3" fill="#00ff88"/></svg>"""
    return Response(content=svg_icon, media_type="image/svg+xml")

@app.get("/", response_class=HTMLResponse)
async def get_index():
    index_file = TEMPLATES_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse("<h1>Anderson Sentinel Dashboard</h1>")
    with open(index_file, "r", encoding="utf-8") as f:
        return HTMLResponse(f.read())

def generate_mjpeg_stream():
    while True:
        frame_bytes = sentinel.get_latest_jpeg(use_hud=sentinel.settings.get("draw_hud_on_stream", True))
        yield (b"--frame\r\n"
               b"Content-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n")
        time.sleep(0.033) # ~30 FPS

@app.get("/video_feed")
async def video_feed():
    return StreamingResponse(
        generate_mjpeg_stream(),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/api/status")
async def get_status():
    return {
        "armed": sentinel.settings.get("armed", True),
        "status": sentinel.security_status,
        "enrolled_count": len(sentinel.detector.enrolled_embeddings),
        "camera_active": sentinel.camera.is_active(),
        "fps": round(sentinel.camera.fps_actual, 1),
        "recent_events": sentinel.events[:15],
        "current_targets": len(sentinel.current_targets)
    }

@app.post("/api/arm")
async def arm_perimeter():
    sentinel.arm()
    return {"success": True, "status": "ARMED"}

@app.post("/api/disarm")
async def disarm_perimeter():
    sentinel.disarm()
    return {"success": True, "status": "DISARMED"}

@app.post("/api/enroll")
async def enroll_face():
    success, message = sentinel.enroll_current_face()
    return {"success": success, "message": message, "enrolled_count": len(sentinel.detector.enrolled_embeddings)}

@app.post("/api/clear_faces")
async def clear_faces():
    success, message = sentinel.clear_enrolled_faces()
    return {"success": success, "message": message}

@app.post("/api/test_voice/{kind}")
async def test_voice(kind: str):
    if kind not in ["welcome", "intruder", "shoulder"]:
        raise HTTPException(status_code=400, detail="Invalid voice type")
    if kind == "shoulder":
        sentinel.synth.speak(sentinel.settings.get("shoulder_phrase", "Warning. Someone is looking over your shoulder."), alert_type="shoulder")
        sentinel._log_event("TEST", "Testing Shoulder Surfer Voice Alert.")
    else:
        sentinel.test_voice(kind)
    return {"success": True, "tested": kind}

class SettingsUpdate(BaseModel):
    similarity_threshold: float | None = None
    welcome_cooldown_sec: float | None = None
    intruder_cooldown_sec: float | None = None
    shoulder_cooldown_sec: float | None = None
    walk_away_lock_sec: float | None = None
    welcome_phrase: str | None = None
    intruder_phrase: str | None = None
    shoulder_phrase: str | None = None
    webhook_url: str | None = None
    tts_engine: str | None = None
    tts_voice: str | None = None
    save_intruder_snapshots: bool | None = None
    draw_hud_on_stream: bool | None = None
    auto_lockdown_on_breach: bool | None = None
    desktop_notifications: bool | None = None
    shoulder_surfer_alert: bool | None = None
    play_sound_effects: bool | None = None
    wifi_xray_enabled: bool | None = None
    wifi_scan_interval_sec: float | None = None
    wifi_path_loss_n: float | None = None
    rf_presence_alerts: bool | None = None
    rf_alert_cooldown_sec: float | None = None
    rf_audio_ping: bool | None = None
    vision_mode: str | None = None
    usb_guard_enabled: bool | None = None
    auto_lockdown_on_usb_breach: bool | None = None
    ble_guard_enabled: bool | None = None

class VisionModeUpdate(BaseModel):
    mode: str

@app.get("/api/vision_mode")
async def get_vision_mode():
    return {"mode": sentinel.vision_mode}

@app.post("/api/vision_mode")
async def update_vision_mode(update: VisionModeUpdate):
    sentinel.set_vision_mode(update.mode)
    return {"success": True, "mode": sentinel.vision_mode}

@app.get("/api/usb_status")
async def get_usb_status():
    return sentinel.usb_guard.get_status()

@app.post("/api/usb/baseline")
async def reset_usb_baseline():
    sentinel.usb_guard.reset_baseline()
    return {"success": True, "status": sentinel.usb_guard.get_status()}

@app.get("/api/bluetooth_status")
async def get_bluetooth_status():
    return sentinel.ble_guard.get_status()

@app.get("/api/wifi_xray")
async def get_wifi_xray():
    return sentinel.wifi_xray.get_state_snapshot()

@app.post("/api/wifi_xray/scan")
async def trigger_wifi_xray_scan():
    sentinel.wifi_xray.trigger_scan_now()
    return {"success": True, "message": "WiFi X-Ray scan initiated"}

@app.get("/api/cameras")
async def get_detected_cameras():
    return sentinel.wifi_xray.camera_scanner.get_summary()

@app.get("/api/building_perimeter")
async def get_building_perimeter():
    return sentinel.wifi_xray.building_perimeter

@app.post("/api/lockdown")
async def trigger_lockdown():
    sentinel._lock_system_screen()
    return {"success": True, "message": "Lockdown executed"}

@app.get("/api/export_dossier")
async def export_dossier_json():
    dossier = sentinel.dossier_gen.build_dossier(sentinel)
    return JSONResponse(
        content=dossier,
        headers={"Content-Disposition": f"attachment; filename={dossier['dossier_id']}.json"}
    )

@app.get("/api/export_dossier_html", response_class=HTMLResponse)
async def export_dossier_html():
    dossier = sentinel.dossier_gen.build_dossier(sentinel)
    html_content = sentinel.dossier_gen.generate_html_report(dossier)
    return HTMLResponse(content=html_content)

@app.get("/api/export_audit")
async def export_audit():
    dossier = sentinel.dossier_gen.build_dossier(sentinel)
    return JSONResponse(
        content=dossier,
        headers={"Content-Disposition": f"attachment; filename=sentinel_audit_{int(time.time())}.json"}
    )

@app.get("/api/settings")
async def get_settings():
    return sentinel.settings

@app.post("/api/settings")
async def update_settings(update: SettingsUpdate):
    data = {k: v for k, v in update.dict().items() if v is not None}
    sentinel.update_settings(data)
    return {"success": True, "settings": sentinel.settings}

@app.get("/api/intruders")
async def list_intruders():
    snaps = []
    if INTRUDERS_DIR.exists():
        files = sorted(INTRUDERS_DIR.glob("*.jpg"), key=os.path.getmtime, reverse=True)
        for f in files[:20]:
            snaps.append({
                "filename": f.name,
                "url": f"/api/intruders/{f.name}",
                "timestamp": time.ctime(f.stat().st_mtime),
                "size_kb": round(f.stat().st_size / 1024, 1)
            })
    return snaps

@app.get("/api/intruders/{filename}")
async def get_intruder_image(filename: str):
    filepath = INTRUDERS_DIR / filename
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="Snapshot not found")
    return FileResponse(str(filepath))

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_websockets.add(websocket)
    try:
        # Send initial status
        await websocket.send_json({
            "type": "init",
            "data": {
                "status": sentinel.security_status,
                "armed": sentinel.settings.get("armed", True),
                "enrolled_count": len(sentinel.detector.enrolled_embeddings),
                "events": sentinel.events[:15],
                "wifi_xray": sentinel.wifi_xray.get_state_snapshot(),
                "vision_mode": sentinel.vision_mode,
                "usb_status": sentinel.usb_guard.get_status(),
                "ble_status": sentinel.ble_guard.get_status()
            }
        })
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        active_websockets.remove(websocket)
    except Exception:
        if websocket in active_websockets:
            active_websockets.remove(websocket)

#!/opt/zothos-ai-env/bin/python3
import os
import sys
import argparse
import uvicorn
from pathlib import Path

# Ensure root directory is in sys.path
BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from engine.config import load_settings, save_settings

def main():
    parser = argparse.ArgumentParser(description="Anderson Sentinel // Autonomous Security & Face Recognition Daemon")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="Web dashboard host (default 0.0.0.0)")
    parser.add_argument("--port", type=int, default=7890, help="Web dashboard port (default 7890)")
    parser.add_argument("--headless", action="store_true", help="Run headless without web server")
    parser.add_argument("--camera", type=int, default=None, help="Camera device index (default 0)")
    parser.add_argument("--disarm", action="store_true", help="Start in disarmed state")

    args = parser.parse_args()

    settings = load_settings()
    if args.camera is not None:
        settings["camera_index"] = args.camera
    if args.disarm:
        settings["armed"] = False
    save_settings(settings)

    if args.headless:
        print("[Anderson Sentinel] Running in Headless Daemon Mode...")
        from engine.sentinel import AndersonSentinel
        sentinel = AndersonSentinel()
        sentinel.start()
        try:
            import time
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\nShutting down Sentinel...")
            sentinel.stop()
    else:
        print(f"[Anderson Sentinel] Starting Web Dashboard & Security Core on http://localhost:{args.port}...")
        uvicorn.run("web.server:app", host=args.host, port=args.port, log_level="info")

if __name__ == "__main__":
    main()

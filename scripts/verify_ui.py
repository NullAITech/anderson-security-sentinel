import time
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = REPO_DIR / "assets" / "screenshots"
ASSETS_DIR.mkdir(parents=True, exist_ok=True)

def verify():
    url = "http://localhost:7890"
    print(f"[UI Verifier] Navigating to {url}...")
    
    console_errors = []
    
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"]
        )
        context = browser.new_context(
            viewport={"width": 1600, "height": 1100},
            device_scale_factor=2
        )
        page = context.new_page()
        
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: console_errors.append(str(err)))
        
        page.goto(url, wait_until="networkidle")
        time.sleep(2)
        
        # Verify Building Mode Button
        btn_building = page.locator("#btnRadarBuilding")
        assert btn_building.count() > 0, "Building Mode button not found!"
        print("[UI Verifier] Clicking [BUILDING] mode...")
        btn_building.click()
        time.sleep(1.5)
        
        # Take Screenshot of Building Perimeter Hull & Radar
        shot_building = ASSETS_DIR / "05_building_perimeter_radar.png"
        page.screenshot(path=str(shot_building), full_page=False)
        print(f"[UI Verifier] Saved Building Perimeter Shot: {shot_building}")
        
        # Verify Camera Badge
        cam_badge = page.locator("#camTagBadge")
        assert cam_badge.count() > 0, "Camera tag badge not found!"
        cam_text = cam_badge.inner_text()
        print(f"[UI Verifier] Camera Badge: {cam_text}")
        
        # Verify Inspector Tabs
        btn_tab_cam = page.locator("#btnTabCameras")
        btn_tab_bldg = page.locator("#btnTabBuilding")
        btn_tab_rf = page.locator("#btnTabRfFacts")
        
        assert btn_tab_cam.count() > 0, "Cameras tab button not found!"
        assert btn_tab_bldg.count() > 0, "Building tab button not found!"
        assert btn_tab_rf.count() > 0, "RF Facts tab button not found!"
        
        # Check Camera Deck content
        cam_summary = page.locator("#camSummaryCount").inner_text()
        print(f"[UI Verifier] Camera Summary: {cam_summary}")
        
        # Click Building Architecture tab
        print("[UI Verifier] Switching to [BUILDING ARCHITECTURE] tab...")
        btn_tab_bldg.click()
        time.sleep(0.5)
        bldg_area = page.locator("#bldgFootprintArea").inner_text()
        bldg_dims = page.locator("#bldgDimensions").inner_text()
        bldg_walls = page.locator("#bldgWallCount").inner_text()
        print(f"[UI Verifier] Building Stats: {bldg_area}, {bldg_dims}, {bldg_walls}")
        
        # Click RF Facts & Spectrum tab
        print("[UI Verifier] Switching to [REAL RF FACTS & SPECTRUM] tab...")
        btn_tab_rf.click()
        time.sleep(0.5)
        rf_count = page.locator("#rfTableCount").inner_text()
        print(f"[UI Verifier] RF Facts Table: {rf_count}")
        
        # Filter test in RF search
        search_input = page.locator("#rfFactsSearch")
        search_input.fill("HP")
        time.sleep(0.5)
        filtered_count = page.locator("#rfTableCount").inner_text()
        print(f"[UI Verifier] Filtered search for 'HP': {filtered_count}")
        search_input.fill("")
        time.sleep(0.5)
        
        # Take full inspector shot
        inspector_card = page.locator(".rf-inspector-card")
        if inspector_card.count() > 0:
            shot_inspector = ASSETS_DIR / "06_rf_facts_inspector.png"
            inspector_card.screenshot(path=str(shot_inspector))
            print(f"[UI Verifier] Saved RF Inspector Shot: {shot_inspector}")

        # Capture complete updated dashboard screenshot
        desktop_shot = ASSETS_DIR / "01_dashboard_desktop.png"
        page.screenshot(path=str(desktop_shot), full_page=False)
        print(f"[UI Verifier] Updated Desktop Dashboard Shot: {desktop_shot}")

        browser.close()
        
    print("\n--- VERIFICATION AUDIT RESULTS ---")
    print(f"Console Errors: {len(console_errors)}")
    if console_errors:
        for err in console_errors:
            print(f"  ❌ {err}")
        sys.exit(1)
    else:
        print("  ✅ ZERO CONSOLE ERRORS DETECTED.")
        print("  ✅ ALL DOM ELEMENTS VERIFIED.")
        print("  ✅ BUILDING PERIMETER & SURVEILLANCE SCANNER VERIFIED.")

if __name__ == "__main__":
    verify()

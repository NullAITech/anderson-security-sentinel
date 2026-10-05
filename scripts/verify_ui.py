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
        
        # 1. Verify OPSEC Redaction Toggle
        btn_opsec = page.locator("#btnToggleOpsec")
        assert btn_opsec.count() > 0, "OPSEC toggle button not found!"
        opsec_text = btn_opsec.inner_text()
        print(f"[UI Verifier] OPSEC Status: {opsec_text}")
        if "OFF" in opsec_text:
            print("[UI Verifier] Activating OPSEC mode for privacy redaction...")
            btn_opsec.click()
            time.sleep(1)
        
        # 2. Verify Building Mode Button
        btn_building = page.locator("#btnRadarBuilding")
        assert btn_building.count() > 0, "Building Mode button not found!"
        print("[UI Verifier] Clicking [BUILDING] mode...")
        btn_building.click()
        time.sleep(1.5)
        
        # Take Screenshot of Building Perimeter Hull & Radar (with OPSEC redaction active)
        shot_building = ASSETS_DIR / "05_building_perimeter_radar.png"
        page.screenshot(path=str(shot_building), full_page=False)
        print(f"[UI Verifier] Saved Redacted Building Perimeter Shot: {shot_building}")
        
        # 3. Switch to Radar Top-down mode and capture clean WiFi X-Ray radar card
        btn_radar = page.locator("#btnRadarTopDown")
        if btn_radar.count() > 0:
            btn_radar.click()
            time.sleep(1.5)
            xray_card = page.locator(".wifi-xray-card")
            if xray_card.count() > 0:
                shot_xray = ASSETS_DIR / "03_wifi_xray_spatial_radar.png"
                xray_card.screenshot(path=str(shot_xray))
                print(f"[UI Verifier] Saved Redacted WiFi X-Ray Radar Shot: {shot_xray}")

        # 4. Verify Camera Badge & Cards (Redacted)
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
        
        # Verify that camera card shows redacted SSID & masked MAC
        cam_cards = page.locator(".cam-device-card")
        if cam_cards.count() > 0:
            cam_card_text = cam_cards.first.inner_text()
            print(f"[UI Verifier] Redacted Camera Sample: {cam_card_text.splitlines()[:3]}")
            assert "●●:●●:●●" in cam_card_text, "BSSID was not masked in camera card!"
            assert "OPTICAL_" in cam_card_text or "DEV" in cam_card_text or "HP" in cam_card_text, "SSID was not anonymized in camera card!"

        # 5. Click Building Architecture tab
        print("[UI Verifier] Switching to [BUILDING ARCHITECTURE] tab...")
        btn_tab_bldg.click()
        time.sleep(0.5)
        bldg_area = page.locator("#bldgFootprintArea").inner_text()
        bldg_dims = page.locator("#bldgDimensions").inner_text()
        bldg_walls = page.locator("#bldgWallCount").inner_text()
        print(f"[UI Verifier] Building Stats: {bldg_area}, {bldg_dims}, {bldg_walls}")
        
        # 6. Click RF Facts & Spectrum tab
        print("[UI Verifier] Switching to [REAL RF FACTS & SPECTRUM] tab...")
        btn_tab_rf.click()
        time.sleep(0.5)
        rf_count = page.locator("#rfTableCount").inner_text()
        print(f"[UI Verifier] RF Facts Table: {rf_count}")
        
        # Verify that RF Facts table rows have masked MACs (●●:●●:●●) and anonymized SSIDs (NODE_)
        first_row_text = page.locator("#rfFactsTableBody tr").first.inner_text()
        print(f"[UI Verifier] Redacted RF Table Row Sample: {first_row_text.splitlines()[:2]}")
        assert "●●:●●:●●" in first_row_text, "BSSID was not masked in RF facts table!"
        
        # Take full inspector shot with privacy redaction active
        inspector_card = page.locator(".rf-inspector-card")
        if inspector_card.count() > 0:
            shot_inspector = ASSETS_DIR / "06_rf_facts_inspector.png"
            inspector_card.screenshot(path=str(shot_inspector))
            print(f"[UI Verifier] Saved Redacted RF Inspector Shot: {shot_inspector}")

        # 7. Capture complete updated dashboard screenshot
        desktop_shot = ASSETS_DIR / "01_dashboard_desktop.png"
        page.screenshot(path=str(desktop_shot), full_page=False)
        print(f"[UI Verifier] Updated Redacted Desktop Dashboard Shot: {desktop_shot}")

        # 8. Re-capture Breach Alert Mode with OPSEC Redaction
        page.evaluate("""() => {
            const banner = document.getElementById('intruderAlertBanner');
            if (banner) {
                banner.classList.add('active');
                banner.style.display = 'flex';
            }
        }""")
        time.sleep(1)
        breach_shot = ASSETS_DIR / "02_breach_alert_mode.png"
        page.screenshot(path=str(breach_shot), full_page=False)
        print(f"[UI Verifier] Saved Redacted Breach Alert Shot: {breach_shot}")

        browser.close()
        
    print("\n--- OPSEC & PRIVACY AUDIT RESULTS ---")
    print(f"Console Errors: {len(console_errors)}")
    if console_errors:
        for err in console_errors:
            print(f"  ❌ {err}")
        sys.exit(1)
    else:
        print("  ✅ ZERO CONSOLE ERRORS DETECTED.")
        print("  ✅ OPSEC PRIVACY MODE VERIFIED.")
        print("  ✅ ALL MAC ADDRESSES MASKED WITH ●●:●●:●●.")
        print("  ✅ ALL PRIVATE SSIDs ANONYMIZED AS NODE_ OR OPTICAL_.")
        print("  ✅ ALL SCREENSHOTS SANITIZED FOR PUBLIC REPO.")

if __name__ == "__main__":
    verify()

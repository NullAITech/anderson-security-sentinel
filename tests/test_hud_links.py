"""Tests for Shareable HUD State Links (v2.8.0).

Pins the ?optics=&radar=&tab= contract between the copy control, the one-shot
applier, the allowlists, and the real control IDs in the Netlify shell.
"""

import re
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
HTML = (REPO / "public" / "index.html").read_text()
JS = (REPO / "public" / "js" / "standalone_app.js").read_text()


def test_share_button_present():
    assert 'id="btnCopyHudLink"' in HTML
    assert 'aria-label="Copy shareable HUD state link"' in HTML


def test_oneshot_applier():
    assert "function applyHudFromURL()" in JS
    assert "function copyHudLink()" in JS
    assert "__hudLinkConsumed" in JS
    assert "applyHudFromURL();" in JS


def test_values_allowlisted_not_freeform():
    assert "HUD_OPTICS.includes(o)" in JS
    assert "HUD_RADAR.includes(r)" in JS
    assert "HUD_TABS.includes(t)" in JS
    assert "encodeURIComponent" not in JS  # URLSearchParams handles encoding
    assert "new URLSearchParams()" in JS


def test_serialized_ids_exist_in_html():
    for cid in ("btnOpticsNormal", "btnOpticsThermal", "btnOpticsPredator",
                "btnRadarTopDown", "btnRadarIso", "btnRadar3D",
                "btnRadarBuilding", "btnRadarHeatmap", "btnTabCameras",
                "btnTabBuilding", "btnTabRfFacts", "panelCameras",
                "panelBuilding", "panelRfFacts"):
        assert f'id="{cid}"' in HTML, f"missing control #{cid}"


def test_no_new_innerhtml_sinks():
    # The single pre-existing occurrence is a code comment; HUD-link code
    # must use textContent/value only.
    assert JS.count("innerHTML") == 1


def test_release_version_pinned():
    assert '"version": "2.8.0"' in (REPO / "package.json").read_text()
    assert re.search(r'^version = "2\.8\.0"$',
                     (REPO / "pyproject.toml").read_text(), re.M)
    assert "Anderson Security Sentinel v2.8.0" in HTML
    assert "v2.8.0-FORENSIC-EXPORT" in HTML
    assert "system: 'Anderson Security Sentinel v2.8.0'" in JS

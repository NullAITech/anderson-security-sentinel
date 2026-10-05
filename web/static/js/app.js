// Anderson Sentinel Client Controller

let isArmed = true;
let hudEnabled = true;

const systemStateBadge = document.getElementById('systemStateBadge');
const headerPulse = document.getElementById('headerPulse');
const btnToggleArm = document.getElementById('btnToggleArm');
const btnEnroll = document.getElementById('btnEnroll');
const btnClearFaces = document.getElementById('btnClearFaces');
const btnTestWelcome = document.getElementById('btnTestWelcome');
const btnTestIntruder = document.getElementById('btnTestIntruder');
const btnToggleHud = document.getElementById('btnToggleHud');
const btnRefreshSnaps = document.getElementById('btnRefreshSnaps');
const btnSaveSettings = document.getElementById('btnSaveSettings');

const consoleBox = document.getElementById('consoleBox');
const snapsGrid = document.getElementById('snapsGrid');
const intruderAlertBanner = document.getElementById('intruderAlertBanner');
const enrolledCount = document.getElementById('enrolledCount');
const fpsCounter = document.getElementById('fpsCounter');
const logCount = document.getElementById('logCount');

// Form inputs
const similarityThreshold = document.getElementById('similarityThreshold');
const threshVal = document.getElementById('threshVal');
const welcomeCooldown = document.getElementById('welcomeCooldown');
const welcomeCdVal = document.getElementById('welcomeCdVal');
const intruderCooldown = document.getElementById('intruderCooldown');
const intruderCdVal = document.getElementById('intruderCdVal');
const ttsEngine = document.getElementById('ttsEngine');

// WiFi X-Ray Controls
const btnRadarTopDown = document.getElementById('btnRadarTopDown');
const btnRadarIso = document.getElementById('btnRadarIso');
const btnRadarHeatmap = document.getElementById('btnRadarHeatmap');
const btnFilterAll = document.getElementById('btnFilterAll');
const btnFilter24 = document.getElementById('btnFilter24');
const btnFilter5 = document.getElementById('btnFilter5');
const btnForceScan = document.getElementById('btnForceScan');

const wifiXrayEnabled = document.getElementById('wifiXrayEnabled');
const rfPresenceAlerts = document.getElementById('rfPresenceAlerts');
const wifiScanInterval = document.getElementById('wifiScanInterval');
const wifiScanIntervalVal = document.getElementById('wifiScanIntervalVal');
const rfAudioPing = document.getElementById('rfAudioPing');

// Initialize WiFi X-Ray Radar
let wifiRadar = null;
if (typeof WifiXrayRadar !== 'undefined') {
  wifiRadar = new WifiXrayRadar('wifiRadarCanvas');
}

function setActiveButton(group, activeBtn) {
  group.forEach(btn => btn && btn.classList.remove('active'));
  if (activeBtn) activeBtn.classList.add('active');
}

const btnRadar3D = document.getElementById('btnRadar3D');
const btnRadarBuilding = document.getElementById('btnRadarBuilding');
const btnOpticsNormal = document.getElementById('btnOpticsNormal');
const btnOpticsThermal = document.getElementById('btnOpticsThermal');
const btnOpticsPredator = document.getElementById('btnOpticsPredator');
const usbGuardVal = document.getElementById('usbGuardVal');
const bleGuardVal = document.getElementById('bleGuardVal');
const bleStatusBadge = document.getElementById('bleStatusBadge');
const btnRecalibrateUsb = document.getElementById('btnRecalibrateUsb');

const radarButtons = [btnRadarTopDown, btnRadarIso, btnRadar3D, btnRadarBuilding, btnRadarHeatmap];
const opticsButtons = [btnOpticsNormal, btnOpticsThermal, btnOpticsPredator];

if (btnRadarTopDown) {
  btnRadarTopDown.addEventListener('click', () => {
    setActiveButton(radarButtons, btnRadarTopDown);
    if (wifiRadar) wifiRadar.setMode('radar');
  });
}
if (btnRadarIso) {
  btnRadarIso.addEventListener('click', () => {
    setActiveButton(radarButtons, btnRadarIso);
    if (wifiRadar) wifiRadar.setMode('isometric');
  });
}
if (btnRadar3D) {
  btnRadar3D.addEventListener('click', () => {
    setActiveButton(radarButtons, btnRadar3D);
    if (wifiRadar) wifiRadar.setMode('3d_orbit');
  });
}
if (btnRadarBuilding) {
  btnRadarBuilding.addEventListener('click', () => {
    setActiveButton(radarButtons, btnRadarBuilding);
    if (wifiRadar) wifiRadar.setMode('building');
  });
}
if (btnRadarHeatmap) {
  btnRadarHeatmap.addEventListener('click', () => {
    setActiveButton(radarButtons, btnRadarHeatmap);
    if (wifiRadar) wifiRadar.setMode('heatmap');
  });
}

// Inspector Deck Tab Switcher
const btnTabCameras = document.getElementById('btnTabCameras');
const btnTabBuilding = document.getElementById('btnTabBuilding');
const btnTabRfFacts = document.getElementById('btnTabRfFacts');
const panelCameras = document.getElementById('panelCameras');
const panelBuilding = document.getElementById('panelBuilding');
const panelRfFacts = document.getElementById('panelRfFacts');
const inspectorTabs = [btnTabCameras, btnTabBuilding, btnTabRfFacts];
const inspectorPanels = [panelCameras, panelBuilding, panelRfFacts];

function setInspectorTab(activeBtn, activePanel) {
  inspectorTabs.forEach(b => b && b.classList.remove('active'));
  inspectorPanels.forEach(p => {
    if (p) p.style.display = 'none';
  });
  if (activeBtn) activeBtn.classList.add('active');
  if (activePanel) activePanel.style.display = 'block';
}

if (btnTabCameras) btnTabCameras.addEventListener('click', () => setInspectorTab(btnTabCameras, panelCameras));
if (btnTabBuilding) btnTabBuilding.addEventListener('click', () => setInspectorTab(btnTabBuilding, panelBuilding));
if (btnTabRfFacts) btnTabRfFacts.addEventListener('click', () => setInspectorTab(btnTabRfFacts, panelRfFacts));

// OPSEC Privacy Redaction State
let opsecMode = localStorage.getItem('sentinel_opsec_mode') !== 'false';
const btnToggleOpsec = document.getElementById('btnToggleOpsec');

function getOpsecSsid(node) {
  const rawSsid = node.ssid || node.model_or_ssid || 'UNKNOWN';
  if (!opsecMode) return rawSsid;
  if (node.is_camera) {
    const brand = (node.brand || node.vendor || 'CAM').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return `OPTICAL_${brand.slice(0, 8)}_DEVICE`;
  }
  const hash = (node.bssid || '').split(':').reduce((acc, oct) => acc + (parseInt(oct, 16) || 0), 0);
  const id = String(hash % 90 + 10);
  const bandTag = node.band === '5GHz' ? '5G' : '2.4G';
  return `NODE_${bandTag}_#${id}`;
}

function getOpsecMac(mac) {
  if (!opsecMode || !mac) return mac || '00:00:00:00:00:00';
  const parts = mac.split(':');
  if (parts.length === 6) {
    return `${parts[0]}:${parts[1]}:${parts[2]}:●●:●●:●●`;
  }
  return '●●:●●:●●:●●:●●:●●';
}

if (btnToggleOpsec) {
  btnToggleOpsec.textContent = `🛡️ OPSEC: ${opsecMode ? 'ON' : 'OFF'}`;
  btnToggleOpsec.classList.toggle('active', opsecMode);
  if (wifiRadar) wifiRadar.setOpsecMode(opsecMode);

  btnToggleOpsec.addEventListener('click', () => {
    opsecMode = !opsecMode;
    localStorage.setItem('sentinel_opsec_mode', opsecMode);
    btnToggleOpsec.textContent = `🛡️ OPSEC: ${opsecMode ? 'ON' : 'OFF'}`;
    btnToggleOpsec.classList.toggle('active', opsecMode);
    if (wifiRadar) wifiRadar.setOpsecMode(opsecMode);
    if (currentWifiData) updateWifiTelemetry(currentWifiData);
  });
}

let currentWifiData = null;

function updateWifiTelemetry(data) {
  if (!data) return;
  currentWifiData = data;
  if (wifiRadar) {
    wifiRadar.setOpsecMode(opsecMode);
    wifiRadar.updateData(data);
  }

  // 1. Update Camera Deck & Badge
  const cameras = data.cameras || [];
  const camCountVal = document.getElementById('camCountVal');
  const camTabCount = document.getElementById('camTabCount');
  const camSummaryCount = document.getElementById('camSummaryCount');
  const camNearestVal = document.getElementById('camNearestVal');
  const camThreatLevel = document.getElementById('camThreatLevel');
  const camerasListGrid = document.getElementById('camerasListGrid');

  if (camCountVal) camCountVal.textContent = cameras.length;
  if (camTabCount) camTabCount.textContent = cameras.length;
  if (camSummaryCount) camSummaryCount.textContent = `${cameras.length} DETECTED`;

  if (cameras.length > 0) {
    const sorted = [...cameras].sort((a, b) => a.distance_m - b.distance_m);
    const nearest = sorted[0];
    if (camNearestVal) camNearestVal.textContent = `${nearest.vendor || nearest.brand} (${nearest.distance_m}m)`;
    if (camThreatLevel) {
      camThreatLevel.textContent = 'ELEVATED [OPTICAL SENSOR IN RANGE]';
      camThreatLevel.className = 'cam-stat-val text-red';
    }

    if (camerasListGrid) {
      camerasListGrid.innerHTML = sorted.map(c => `
        <div class="cam-device-card">
          <div class="cam-card-header">
            <span class="cam-brand-badge">📷 ${c.vendor || c.brand}</span>
            <span class="cam-threat-badge ${c.threat_level || 'elevated'}">${c.threat_level || 'ELEVATED'}</span>
          </div>
          <div class="cam-ssid">${getOpsecSsid(c)}</div>
          <div class="cam-metrics-row">
            <span>BSSID: ${getOpsecMac(c.bssid)}</span>
            <span class="highlight">${c.distance_m}m (${c.rssi_dbm} dBm)</span>
          </div>
          <div class="cam-metrics-row">
            <span>CH ${c.channel} • ${c.band}</span>
            <span>CONF: ${c.confidence}%</span>
          </div>
        </div>
      `).join('');
    }
  } else {
    if (camNearestVal) camNearestVal.textContent = 'NONE';
    if (camThreatLevel) {
      camThreatLevel.textContent = 'LOW [CLEAR]';
      camThreatLevel.className = 'cam-stat-val';
    }
    if (camerasListGrid) {
      camerasListGrid.innerHTML = '<div class="empty-state">No surveillance cameras or optical devices detected in ambient RF spectrum.</div>';
    }
  }

  // 2. Update Building Perimeter Deck
  const bp = data.building_perimeter;
  if (bp) {
    const bldgFootprintArea = document.getElementById('bldgFootprintArea');
    const bldgDimensions = document.getElementById('bldgDimensions');
    const bldgWallCount = document.getElementById('bldgWallCount');
    const bldgConfidence = document.getElementById('bldgConfidence');

    const width_m = bp.building_width_m || bp.width_m || 20.0;
    const length_m = bp.building_length_m || bp.length_m || 20.0;
    const area_sqm = bp.footprint_sqm || bp.area_sq_m || Math.round(width_m * length_m);
    const area_sqft = bp.footprint_sqft || bp.area_sq_ft || Math.round(area_sqm * 10.7639);
    const pCount = bp.estimated_partitions || (bp.interior_walls ? bp.interior_walls.length : 0);
    const conf = bp.confidence_pct || 88;

    if (bldgFootprintArea) bldgFootprintArea.textContent = `${area_sqm} m² (${area_sqft} SQ FT)`;
    if (bldgDimensions) bldgDimensions.textContent = `${width_m}m × ${length_m}m`;
    if (bldgWallCount) bldgWallCount.textContent = `${pCount} DEMISING WALLS`;
    if (bldgConfidence) bldgConfidence.textContent = `${conf}% CONFIDENCE`;
  }

  // 3. Render RF Facts Table
  renderRfFactsTable();
}

function renderRfFactsTable() {
  if (!currentWifiData || !currentWifiData.nodes) return;
  const tbody = document.getElementById('rfFactsTableBody');
  const countEl = document.getElementById('rfTableCount');
  const searchInput = document.getElementById('rfFactsSearch');
  if (!tbody) return;

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const filtered = currentWifiData.nodes.filter(n => {
    if (!query) return true;
    return (n.ssid && n.ssid.toLowerCase().includes(query)) ||
           (n.vendor && n.vendor.toLowerCase().includes(query)) ||
           (n.bssid && n.bssid.toLowerCase().includes(query));
  });

  if (countEl) countEl.textContent = `${filtered.length} OF ${currentWifiData.nodes.length} NODES`;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="text-center">No nodes match filter criteria.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(n => {
    const isCam = n.is_camera;
    const rowClass = isCam ? 'camera-row' : '';
    const tagBadge = isCam ? '<span class="badge-tag-cam">CAMERA</span>' : (n.is_disturbed ? '<span class="badge-tag-cam">MOTION</span>' : '<span class="badge-tag-ap">AP</span>');
    const snr = n.snr_est_db || Math.max(5, Math.round(n.signal_pct * 0.45));
    const excess = n.excess_path_loss_db || 0;
    const walls = n.walls_traversed || 0;

    return `
      <tr class="${rowClass}">
        <td><strong>${getOpsecSsid(n)}</strong></td>
        <td><span class="vendor-badge">${n.vendor || 'Unknown OUI'}</span></td>
        <td><code>${getOpsecMac(n.bssid)}</code></td>
        <td>${n.rssi_dbm} dBm (${n.signal_pct}%)</td>
        <td>${snr} dB</td>
        <td>${n.band} / CH ${n.channel}</td>
        <td>${walls} (${excess} dB)</td>
        <td>${n.distance_m}m</td>
        <td>${tagBadge}</td>
      </tr>
    `;
  }).join('');
}

function setOpticsMode(mode, targetBtn) {
  setActiveButton(opticsButtons, targetBtn);
  fetch('/api/vision_mode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode })
  });
}

if (btnOpticsNormal) btnOpticsNormal.addEventListener('click', () => setOpticsMode('normal', btnOpticsNormal));
if (btnOpticsThermal) btnOpticsThermal.addEventListener('click', () => setOpticsMode('thermal', btnOpticsThermal));
if (btnOpticsPredator) btnOpticsPredator.addEventListener('click', () => setOpticsMode('predator', btnOpticsPredator));

if (btnRecalibrateUsb) {
  btnRecalibrateUsb.addEventListener('click', async () => {
    btnRecalibrateUsb.textContent = 'RE-INDEXING...';
    try {
      const res = await fetch('/api/usb/baseline', { method: 'POST' });
      const data = await res.json();
      btnRecalibrateUsb.textContent = 'CALIBRATED!';
      if (usbGuardVal && data.status) {
        usbGuardVal.textContent = `${data.status.trusted_count} TRUSTED NODES [DEFCON 5 SECURE]`;
      }
      setTimeout(() => btnRecalibrateUsb.textContent = 'RE-BASELINE', 1500);
    } catch (e) {
      btnRecalibrateUsb.textContent = 'RE-BASELINE';
    }
  });
}

if (btnFilterAll) {
  btnFilterAll.addEventListener('click', () => {
    setActiveButton([btnFilterAll, btnFilter24, btnFilter5], btnFilterAll);
    if (wifiRadar) wifiRadar.setBandFilter('all');
  });
}
if (btnFilter24) {
  btnFilter24.addEventListener('click', () => {
    setActiveButton([btnFilterAll, btnFilter24, btnFilter5], btnFilter24);
    if (wifiRadar) wifiRadar.setBandFilter('2.4GHz');
  });
}
if (btnFilter5) {
  btnFilter5.addEventListener('click', () => {
    setActiveButton([btnFilterAll, btnFilter24, btnFilter5], btnFilter5);
    if (wifiRadar) wifiRadar.setBandFilter('5GHz');
  });
}

if (btnForceScan) {
  btnForceScan.addEventListener('click', async () => {
    btnForceScan.textContent = 'SCANNING...';
    try {
      await fetch('/api/wifi_xray/scan', { method: 'POST' });
      setTimeout(() => {
        btnForceScan.textContent = 'SCAN NOW';
      }, 1500);
    } catch (e) {
      btnForceScan.textContent = 'SCAN NOW';
    }
  });
}

// Threshold input listeners
similarityThreshold.addEventListener('input', (e) => threshVal.textContent = e.target.value);
welcomeCooldown.addEventListener('input', (e) => welcomeCdVal.textContent = e.target.value + 's');
intruderCooldown.addEventListener('input', (e) => intruderCdVal.textContent = e.target.value + 's');
if (wifiScanInterval) {
  wifiScanInterval.addEventListener('input', (e) => {
    wifiScanIntervalVal.textContent = parseFloat(e.target.value).toFixed(1) + 's';
  });
}

function appendLog(evt) {
  const div = document.createElement('div');
  div.className = `log-entry ${evt.category}`;
  div.innerHTML = `<span class="time">[${evt.timestamp.split(' ')[1]}]</span> <span class="msg">${evt.message}</span>`;
  consoleBox.insertBefore(div, consoleBox.firstChild);

  const count = consoleBox.querySelectorAll('.log-entry').length;
  logCount.textContent = `${count} EVENTS`;
}

// WebSocket Connection
let ws;
function connectWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

  ws.onopen = () => {
    console.log('[WS] Connected to Sentinel Core');
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'init') {
        updateArmState(msg.data.armed);
        if (enrolledCount && msg.data.enrolled_count !== undefined) {
          enrolledCount.textContent = msg.data.enrolled_count;
        }
        if (msg.data.events) {
          consoleBox.innerHTML = '';
          msg.data.events.forEach(appendLog);
        }
        if (msg.data.wifi_xray) {
          updateWifiTelemetry(msg.data.wifi_xray);
        }
        if (msg.data.usb_status && usbGuardVal) {
          usbGuardVal.textContent = `${msg.data.usb_status.trusted_count} TRUSTED NODES [DEFCON 5 SECURE]`;
        }
        if (msg.data.ble_status && bleGuardVal) {
          const ownerNear = msg.data.ble_status.owner_present;
          bleGuardVal.textContent = ownerNear ? 'PIXEL 10 PRO [PROXIMITY ~1.2M]' : 'NO OWNER BEACON IN RANGE';
          if (bleStatusBadge) {
            bleStatusBadge.textContent = ownerNear ? 'VERIFIED' : 'AWAY';
            bleStatusBadge.style.color = ownerNear ? '#00ff88' : '#f59e0b';
          }
        }
        if (msg.data.vision_mode) {
          if (msg.data.vision_mode === 'thermal' && btnOpticsThermal) setActiveButton(opticsButtons, btnOpticsThermal);
          else if (msg.data.vision_mode === 'predator' && btnOpticsPredator) setActiveButton(opticsButtons, btnOpticsPredator);
          else if (btnOpticsNormal) setActiveButton(opticsButtons, btnOpticsNormal);
        }
      } else if (msg.type === 'status') {
        updateArmState(msg.data.armed);
      } else if (msg.type === 'log') {
        appendLog(msg.data);
      } else if (msg.type === 'alert') {
        handleSecurityAlert(msg.data);
      } else if (msg.type === 'wifi_xray') {
        updateWifiTelemetry(msg.data);
      } else if (msg.type === 'rf_disturbance') {
        if (wifiRadar && msg.data.node) {
          wifiRadar.addRipple(msg.data.node.x_m, msg.data.node.y_m, '#ff1744');
        }
      } else if (msg.type === 'usb_event') {
        if (usbGuardVal) {
          usbGuardVal.textContent = `⚠️ HARDWARE BREACH: ${msg.data.device.product || 'UNKNOWN USB'}`;
          usbGuardVal.style.color = '#ff1744';
        }
      } else if (msg.type === 'bluetooth_update') {
        if (bleGuardVal) {
          const ownerNear = msg.data.owner_present;
          bleGuardVal.textContent = ownerNear ? 'PIXEL 10 PRO [PROXIMITY ~1.2M]' : 'NO OWNER BEACON IN RANGE';
          if (bleStatusBadge) {
            bleStatusBadge.textContent = ownerNear ? 'VERIFIED' : 'AWAY';
            bleStatusBadge.style.color = ownerNear ? '#00ff88' : '#f59e0b';
          }
        }
      } else if (msg.type === 'vision_mode') {
        if (msg.data.mode === 'thermal' && btnOpticsThermal) setActiveButton(opticsButtons, btnOpticsThermal);
        else if (msg.data.mode === 'predator' && btnOpticsPredator) setActiveButton(opticsButtons, btnOpticsPredator);
        else if (btnOpticsNormal) setActiveButton(opticsButtons, btnOpticsNormal);
      }
    } catch (e) {
      console.error('[WS] Parse error:', e);
    }
  };

  ws.onclose = () => {
    console.log('[WS] Disconnected. Reconnecting in 2s...');
    setTimeout(connectWebSocket, 2000);
  };
}

function updateArmState(armed) {
  isArmed = armed;
  if (armed) {
    systemStateBadge.className = 'badge-status armed';
    systemStateBadge.textContent = 'ARMED';
    headerPulse.className = 'status-pulse active';
    btnToggleArm.className = 'btn-arm armed';
    btnToggleArm.textContent = 'ARMED';
  } else {
    systemStateBadge.className = 'badge-status disarmed';
    systemStateBadge.textContent = 'DISARMED';
    headerPulse.className = 'status-pulse disarmed';
    btnToggleArm.className = 'btn-arm disarmed';
    btnToggleArm.textContent = 'DISARMED';
  }
}

let alertTimeout;
function handleSecurityAlert(alertData) {
  if (alertData.type === 'intruder') {
    intruderAlertBanner.style.background = 'linear-gradient(90deg, #990000, #ff1744, #990000)';
    intruderAlertBanner.querySelector('.alert-text').innerHTML = '<strong>SECURITY BREACH DETECTED:</strong> UNAUTHORIZED TARGET SPOTTED AT CONSOLE. DISPATCHING VOCAL WARNING...';
    intruderAlertBanner.classList.add('active');
    clearTimeout(alertTimeout);
    alertTimeout = setTimeout(() => {
      intruderAlertBanner.classList.remove('active');
    }, 6000);
    loadIntruders();
  } else if (alertData.type === 'shoulder') {
    intruderAlertBanner.style.background = 'linear-gradient(90deg, #b45309, #f59e0b, #b45309)';
    intruderAlertBanner.querySelector('.alert-text').innerHTML = '<strong>PEEPING TOM DETECTED:</strong> SOMEONE IS LOOKING OVER YOUR SHOULDER!';
    intruderAlertBanner.classList.add('active');
    clearTimeout(alertTimeout);
    alertTimeout = setTimeout(() => {
      intruderAlertBanner.classList.remove('active');
    }, 6000);
    loadIntruders();
  }
}

// Button actions
btnToggleArm.addEventListener('click', async () => {
  const endpoint = isArmed ? '/api/disarm' : '/api/arm';
  const res = await fetch(endpoint, { method: 'POST' });
  const data = await res.json();
  updateArmState(data.status === 'ARMED');
});

btnEnroll.addEventListener('click', async () => {
  btnEnroll.disabled = true;
  btnEnroll.innerHTML = '<span class="icon">⌛</span> CAPTURING BIOMETRICS...';
  try {
    const res = await fetch('/api/enroll', { method: 'POST' });
    const data = await res.json();
    alert(data.message);
    if (data.enrolled_count !== undefined && enrolledCount) {
      enrolledCount.textContent = data.enrolled_count;
    }
  } catch (e) {
    alert('Error during face enrollment: ' + e);
  } finally {
    btnEnroll.disabled = false;
    btnEnroll.innerHTML = '<span class="icon">👤</span> ENROLL MY FACE (MR. ANDERSON)';
  }
});

btnClearFaces.addEventListener('click', async () => {
  if (!confirm('Purge all enrolled templates for Mr. Anderson? Sentinel will treat all faces as strangers.')) return;
  const res = await fetch('/api/clear_faces', { method: 'POST' });
  const data = await res.json();
  alert(data.message);
  if (enrolledCount) enrolledCount.textContent = '0';
});

btnTestWelcome.addEventListener('click', async () => {
  btnTestWelcome.style.transform = 'scale(0.97)';
  setTimeout(() => btnTestWelcome.style.transform = '', 150);
  await fetch('/api/test_voice/welcome', { method: 'POST' });
});

btnTestIntruder.addEventListener('click', async () => {
  btnTestIntruder.style.transform = 'scale(0.97)';
  setTimeout(() => btnTestIntruder.style.transform = '', 150);
  await fetch('/api/test_voice/intruder', { method: 'POST' });
});

const btnTestShoulder = document.getElementById('btnTestShoulder');
if (btnTestShoulder) {
  btnTestShoulder.addEventListener('click', async () => {
    btnTestShoulder.style.transform = 'scale(0.97)';
    setTimeout(() => btnTestShoulder.style.transform = '', 150);
    await fetch('/api/test_voice/shoulder', { method: 'POST' });
  });
}

btnToggleHud.addEventListener('click', async () => {
  hudEnabled = !hudEnabled;
  btnToggleHud.textContent = `HUD: ${hudEnabled ? 'ON' : 'OFF'}`;
  await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draw_hud_on_stream: hudEnabled })
  });
});

async function loadIntruders() {
  try {
    const res = await fetch('/api/intruders');
    const snaps = await res.json();
    if (!snaps || snaps.length === 0) {
      snapsGrid.innerHTML = '<div class="empty-state">No breach snapshots recorded. Perimeter secure.</div>';
      return;
    }
    snapsGrid.innerHTML = snaps.map(s => `
      <div class="snap-card" onclick="window.open('${s.url}', '_blank')">
        <img src="${s.url}" alt="Intruder Snapshot">
        <div class="snap-badge">BREACH</div>
      </div>
    `).join('');
  } catch (e) {
    console.error('Error loading intruder snaps:', e);
  }
}

btnRefreshSnaps.addEventListener('click', loadIntruders);

const autoLockdown = document.getElementById('autoLockdown');
const desktopNotify = document.getElementById('desktopNotify');
const shoulderSurferAlert = document.getElementById('shoulderSurferAlert');
const playSoundEffects = document.getElementById('playSoundEffects');
const walkAwayLock = document.getElementById('walkAwayLock');
const walkAwayCdVal = document.getElementById('walkAwayCdVal');
const webhookUrl = document.getElementById('webhookUrl');
const btnExportAudit = document.getElementById('btnExportAudit');
const defconVal = document.getElementById('defconVal');
const defconPill = document.getElementById('defconPill');

if (btnExportAudit) {
  btnExportAudit.addEventListener('click', () => {
    window.location.href = '/api/export_audit';
  });
}

if (walkAwayLock) {
  walkAwayLock.addEventListener('input', (e) => {
    const v = parseInt(e.target.value);
    walkAwayCdVal.textContent = v === 0 ? 'Off' : `${v}s`;
  });
}

function updateDefcon(level, label, colorClass) {
  if (!defconVal || !defconPill) return;
  defconVal.textContent = `${level} [${label}]`;
  defconPill.className = `metric-pill defcon ${colorClass}`;
}

async function loadSettings() {
  try {
    const res = await fetch('/api/settings');
    const cfg = await res.json();
    similarityThreshold.value = cfg.similarity_threshold;
    threshVal.textContent = cfg.similarity_threshold;

    welcomeCooldown.value = cfg.welcome_cooldown_sec;
    welcomeCdVal.textContent = cfg.welcome_cooldown_sec + 's';

    intruderCooldown.value = cfg.intruder_cooldown_sec;
    intruderCdVal.textContent = cfg.intruder_cooldown_sec + 's';

    ttsEngine.value = cfg.tts_engine;
    hudEnabled = cfg.draw_hud_on_stream !== false;
    btnToggleHud.textContent = `HUD: ${hudEnabled ? 'ON' : 'OFF'}`;

    if (autoLockdown) autoLockdown.checked = !!cfg.auto_lockdown_on_breach;
    if (desktopNotify) desktopNotify.checked = cfg.desktop_notifications !== false;
    if (shoulderSurferAlert) shoulderSurferAlert.checked = cfg.shoulder_surfer_alert !== false;
    if (playSoundEffects) playSoundEffects.checked = cfg.play_sound_effects !== false;
    if (wifiXrayEnabled) wifiXrayEnabled.checked = cfg.wifi_xray_enabled !== false;
    if (rfPresenceAlerts) rfPresenceAlerts.checked = cfg.rf_presence_alerts !== false;
    if (rfAudioPing) rfAudioPing.checked = cfg.rf_audio_ping !== false;
    if (wifiScanInterval) {
      const interval = cfg.wifi_scan_interval_sec || 3.0;
      wifiScanInterval.value = interval;
      if (wifiScanIntervalVal) wifiScanIntervalVal.textContent = parseFloat(interval).toFixed(1) + 's';
    }
    if (walkAwayLock) {
      const v = cfg.walk_away_lock_sec || 0;
      walkAwayLock.value = v;
      walkAwayCdVal.textContent = v === 0 ? 'Off' : `${v}s`;
    }
    if (webhookUrl) webhookUrl.value = cfg.webhook_url || '';
  } catch (e) {
    console.error('Error loading settings:', e);
  }
}

btnSaveSettings.addEventListener('click', async () => {
  btnSaveSettings.textContent = 'SAVING...';
  const payload = {
    similarity_threshold: parseFloat(similarityThreshold.value),
    welcome_cooldown_sec: parseFloat(welcomeCooldown.value),
    intruder_cooldown_sec: parseFloat(intruderCooldown.value),
    tts_engine: ttsEngine.value,
    auto_lockdown_on_breach: autoLockdown ? autoLockdown.checked : false,
    desktop_notifications: desktopNotify ? desktopNotify.checked : true,
    shoulder_surfer_alert: shoulderSurferAlert ? shoulderSurferAlert.checked : true,
    play_sound_effects: playSoundEffects ? playSoundEffects.checked : true,
    wifi_xray_enabled: wifiXrayEnabled ? wifiXrayEnabled.checked : true,
    rf_presence_alerts: rfPresenceAlerts ? rfPresenceAlerts.checked : true,
    rf_audio_ping: rfAudioPing ? rfAudioPing.checked : true,
    wifi_scan_interval_sec: wifiScanInterval ? parseFloat(wifiScanInterval.value) : 3.0,
    walk_away_lock_sec: walkAwayLock ? parseFloat(walkAwayLock.value) : 0,
    webhook_url: webhookUrl ? webhookUrl.value.trim() : ''
  };
  await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  btnSaveSettings.textContent = 'CONFIGURATION SAVED!';
  setTimeout(() => btnSaveSettings.textContent = 'SAVE CONFIGURATION', 1800);
});

async function pollMetrics() {
  try {
    const res = await fetch('/api/status');
    const data = await res.json();
    if (fpsCounter) fpsCounter.textContent = data.fps || '--';
    if (enrolledCount && data.enrolled_count !== undefined) enrolledCount.textContent = data.enrolled_count;
  } catch (e) {
    if (fpsCounter) fpsCounter.textContent = '--';
  }
}

async function loadInitialWifiXray() {
  try {
    const res = await fetch('/api/wifi_xray');
    const data = await res.json();
    if (data && data.nodes) {
      updateWifiTelemetry(data);
    }
  } catch (e) {
    console.warn('Initial WiFi X-Ray load:', e);
  }
}

// Initial bootstrap
connectWebSocket();
loadSettings();
loadIntruders();
loadInitialWifiXray();
setInterval(pollMetrics, 3000);

// Biometric Oscilloscope Waveform Visualizer
function initWaveformVisualizer() {
  const canvas = document.getElementById('waveformCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let phase = 0;

  function renderWaveform() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#00ff88';
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(0, 255, 136, 0.6)';

    ctx.beginPath();
    const midY = canvas.height / 2;
    for (let x = 0; x < canvas.width; x++) {
      const freq = 0.035;
      const noise = Math.sin(x * 0.1 + phase) * 1.5;
      const y = midY + Math.sin(x * freq + phase) * 7 + Math.cos(x * 0.018 - phase) * 4 + noise;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    phase += 0.08;
    requestAnimationFrame(renderWaveform);
  }
  requestAnimationFrame(renderWaveform);
}
initWaveformVisualizer();

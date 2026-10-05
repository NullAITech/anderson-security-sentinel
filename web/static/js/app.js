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

if (btnRadarTopDown) {
  btnRadarTopDown.addEventListener('click', () => {
    setActiveButton([btnRadarTopDown, btnRadarIso, btnRadarHeatmap], btnRadarTopDown);
    if (wifiRadar) wifiRadar.setMode('radar');
  });
}
if (btnRadarIso) {
  btnRadarIso.addEventListener('click', () => {
    setActiveButton([btnRadarTopDown, btnRadarIso, btnRadarHeatmap], btnRadarIso);
    if (wifiRadar) wifiRadar.setMode('isometric');
  });
}
if (btnRadarHeatmap) {
  btnRadarHeatmap.addEventListener('click', () => {
    setActiveButton([btnRadarTopDown, btnRadarIso, btnRadarHeatmap], btnRadarHeatmap);
    if (wifiRadar) wifiRadar.setMode('heatmap');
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
        enrolledCount.textContent = msg.data.enrolled_count;
        if (msg.data.events) {
          consoleBox.innerHTML = '';
          msg.data.events.forEach(appendLog);
        }
        if (msg.data.wifi_xray && wifiRadar) {
          wifiRadar.updateData(msg.data.wifi_xray);
        }
      } else if (msg.type === 'status') {
        updateArmState(msg.data.armed);
      } else if (msg.type === 'log') {
        appendLog(msg.data);
      } else if (msg.type === 'alert') {
        handleSecurityAlert(msg.data);
      } else if (msg.type === 'wifi_xray') {
        if (wifiRadar) wifiRadar.updateData(msg.data);
      } else if (msg.type === 'rf_disturbance') {
        if (wifiRadar && msg.data.node) {
          wifiRadar.addRipple(msg.data.node.x_m, msg.data.node.y_m, '#ff1744');
        }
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
    if (data.enrolled_count !== undefined) {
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
  enrolledCount.textContent = '0';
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
    fpsCounter.textContent = data.fps || '--';
    enrolledCount.textContent = data.enrolled_count;
  } catch (e) {
    fpsCounter.textContent = '--';
  }
}

// Initial bootstrap
connectWebSocket();
loadSettings();
loadIntruders();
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

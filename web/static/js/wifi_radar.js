/**
 * Anderson Sentinel // WiFi X-Ray Spatial Radar & RF Tomography HUD
 * Renders real-time 802.11 RF nodes, log-distance range rings,
 * dynamic architectural room boundaries, and through-wall motion disturbance waves.
 */

class WifiXrayRadar {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');

    this.nodes = [];
    this.roomBounds = null;
    this.disturbanceIndex = 0.0;
    this.disturbanceActive = false;
    this.disturbanceZone = null;
    this.lastScanTime = 0;

    // View settings
    this.mode = 'radar'; // 'radar', 'isometric', 'heatmap', '3d_orbit'
    this.bandFilter = 'all'; // 'all', '2.4GHz', '5GHz'
    this.maxRangeMeters = 22.0;
    this.sweepAngle = 0;
    this.particles = [];
    this.ripples = [];

    // 3D Orbit Camera State
    this.orbitYaw = 0.45;
    this.orbitPitch = 0.55;
    this.orbitZoom = 1.0;
    this.isDragging = false;
    this.lastMouse = { x: 0, y: 0 };

    // Hover state
    this.hoveredNode = null;
    this.mousePos = { x: -1, y: -1 };

    // High-DPI setup
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Mouse listeners for node inspection & 3D orbit dragging
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode === '3d_orbit') {
        this.isDragging = true;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });
    this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.canvas.addEventListener('wheel', (e) => {
      if (this.mode === '3d_orbit') {
        e.preventDefault();
        this.orbitZoom = Math.max(0.6, Math.min(2.2, this.orbitZoom - e.deltaY * 0.0015));
      }
    }, { passive: false });
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredNode = null;
      this.mousePos = { x: -1, y: -1 };
      this.isDragging = false;
    });

    // Start 60fps render loop
    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this.render(t));
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = Math.max(340, Math.min(480, window.innerHeight * 0.45));

    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);
  }

  updateData(data) {
    if (!data) return;
    this.nodes = data.nodes || [];
    this.roomBounds = data.room_bounds || null;
    this.disturbanceIndex = data.disturbance_index || 0.0;
    this.disturbanceActive = data.disturbance_active || false;
    this.disturbanceZone = data.disturbance_zone || null;
    this.lastScanTime = data.last_scan_time || Date.now() / 1000;

    // Trigger ripple if disturbance is active
    if (this.disturbanceActive) {
      const disturbed = this.nodes.filter(n => n.is_disturbed);
      disturbed.forEach(n => {
        this.addRipple(n.x_m, n.y_m, '#ff3366');
      });
    }

    this.updateDomStats();
  }

  addRipple(x_m, y_m, color) {
    if (this.ripples.length > 15) this.ripples.shift();
    this.ripples.push({
      x_m,
      y_m,
      radius_m: 0.2,
      max_radius_m: 6.0,
      opacity: 0.9,
      color: color || '#ff3366'
    });
  }

  updateDomStats() {
    const nodeCountEl = document.getElementById('rfNodeCount');
    const disturbanceEl = document.getElementById('rfDisturbanceVal');
    const disturbanceBar = document.getElementById('rfDisturbanceBar');
    const nearestNodeEl = document.getElementById('rfNearestNode');
    const roomDimEl = document.getElementById('rfRoomDim');
    const disturbanceBanner = document.getElementById('rfDisturbanceAlert');

    if (nodeCountEl) nodeCountEl.textContent = `${this.nodes.length} BEACONS`;
    if (disturbanceEl) disturbanceEl.textContent = `${this.disturbanceIndex.toFixed(1)}%`;
    if (disturbanceBar) {
      disturbanceBar.style.width = `${Math.min(100, this.disturbanceIndex)}%`;
      if (this.disturbanceIndex > 65) {
        disturbanceBar.style.background = '#ff1744';
      } else if (this.disturbanceIndex > 30) {
        disturbanceBar.style.background = '#f59e0b';
      } else {
        disturbanceBar.style.background = '#00ff88';
      }
    }

    if (nearestNodeEl && this.nodes.length > 0) {
      const nearest = this.nodes[0];
      nearestNodeEl.textContent = `${nearest.ssid} (${nearest.distance_m}m • ${nearest.rssi_dbm}dBm)`;
    }

    if (roomDimEl && this.roomBounds) {
      roomDimEl.textContent = `${this.roomBounds.width_m}m × ${this.roomBounds.length_m}m`;
    }

    if (disturbanceBanner) {
      if (this.disturbanceActive) {
        disturbanceBanner.classList.add('active');
        const disturbed = this.nodes.find(n => n.is_disturbed);
        const desc = disturbed 
          ? `RF ANOMALY AT ${disturbed.distance_m}m (${disturbed.angle_deg}°) • ${disturbed.ssid}`
          : 'THROUGH-WALL RF MOVEMENT DETECTED IN ADJACENT ROOM';
        disturbanceBanner.querySelector('.rf-alert-text').textContent = desc;
      } else {
        disturbanceBanner.classList.remove('active');
      }
    }
  }

  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mousePos.x = e.clientX - rect.left;
    this.mousePos.y = e.clientY - rect.top;

    if (this.isDragging && this.mode === '3d_orbit') {
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.orbitYaw += dx * 0.009;
      this.orbitPitch = Math.max(0.15, Math.min(1.2, this.orbitPitch + dy * 0.009));
      this.lastMouse = { x: e.clientX, y: e.clientY };
    }

    // Check hit against nodes
    const cx = this.width / 2;
    const cy = this.height / 2;
    const scale = (Math.min(this.width, this.height) / 2 - 24) / this.maxRangeMeters;

    this.hoveredNode = null;
    for (const node of this.filteredNodes) {
      const pos = this.getNodeScreenPos(node.x_m, node.y_m, 1.2, cx, cy, scale);
      const dist = Math.hypot(this.mousePos.x - pos.x, this.mousePos.y - pos.y);
      if (dist < 14) {
        this.hoveredNode = node;
        break;
      }
    }
  }

  get filteredNodes() {
    if (this.bandFilter === 'all') return this.nodes;
    return this.nodes.filter(n => n.band === this.bandFilter);
  }

  toIso(x, y) {
    return {
      x: (x - y) * 0.866,
      y: (x + y) * 0.5
    };
  }

  project3D(x, y, z, cx, cy, scale) {
    const cosY = Math.cos(this.orbitYaw);
    const sinY = Math.sin(this.orbitYaw);
    const rx = (x * cosY - y * sinY) * this.orbitZoom;
    const ry = (x * sinY + y * cosY) * this.orbitZoom;
    const rz = z * this.orbitZoom;

    const cosP = Math.cos(this.orbitPitch);
    const sinP = Math.sin(this.orbitPitch);
    const px = rx;
    const py = (ry * sinP - rz * cosP);
    const depth = (ry * cosP + rz * sinP);

    const fov = 450;
    const pScale = fov / (fov + depth * scale * 0.5);

    return {
      x: cx + px * scale * pScale,
      y: cy - py * scale * pScale,
      depth: depth,
      scale: pScale
    };
  }

  getNodeScreenPos(x_m, y_m, z_m = 0, cx, cy, scale) {
    if (this.mode === '3d_orbit') {
      const p = this.project3D(x_m, y_m, z_m, cx, cy, scale);
      return { x: p.x, y: p.y, scale: p.scale };
    } else if (this.mode === 'isometric') {
      const iso = this.toIso(x_m * scale, y_m * scale);
      return { x: cx + iso.x, y: cy + iso.y, scale: 1.0 };
    } else {
      return { x: cx + x_m * scale, y: cy - y_m * scale, scale: 1.0 };
    }
  }

  render(timestamp) {
    const dt = (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;

    this.sweepAngle = (this.sweepAngle + dt * 1.4) % (Math.PI * 2);

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) / 2 - 24;
    const scale = radius / this.maxRangeMeters;

    ctx.clearRect(0, 0, w, h);

    // Dark radar background with radial vignette
    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius * 1.2);
    bgGrad.addColorStop(0, 'rgba(5, 18, 14, 0.95)');
    bgGrad.addColorStop(0.7, 'rgba(4, 12, 10, 0.98)');
    bgGrad.addColorStop(1, 'rgba(2, 6, 8, 1)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Draw Crosshairs & Azimuth Spokes
    this.drawSpokes(ctx, cx, cy, radius);

    // Draw Range Rings (2.5m, 5m, 10m, 20m)
    this.drawRangeRings(ctx, cx, cy, scale);

    // Draw Estimated Room Boundary Polygon
    this.drawRoomBounds(ctx, cx, cy, scale);

    // Draw Heatmap cloud if in heatmap mode
    if (this.mode === 'heatmap') {
      this.drawHeatmap(ctx, cx, cy, scale);
    }

    // Draw Radar Sweep
    if (this.mode !== 'isometric') {
      this.drawSweep(ctx, cx, cy, radius);
    }

    // Update and draw Ripples
    this.drawRipples(ctx, cx, cy, scale, dt);

    // Draw RF Transmission Beams to nearest/connected node
    this.drawTransmissionLinks(ctx, cx, cy, scale);

    // Draw RF Nodes (Access Points / IoT Devices)
    this.drawNodes(ctx, cx, cy, scale);

    // Draw Center Observer (Mr. Anderson's Laptop)
    this.drawObserver(ctx, cx, cy);

    // Draw Hover Tooltip
    if (this.hoveredNode) {
      this.drawTooltip(ctx, cx, cy, scale, this.hoveredNode);
    }

    requestAnimationFrame((t) => this.render(t));
  }

  drawSpokes(ctx, cx, cy, radius) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.12)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);

    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawRangeRings(ctx, cx, cy, scale) {
    const rings = [
      { dist: 2.5, label: '2.5m [DESK/ROOM]' },
      { dist: 5.0, label: '5.0m [WALL]' },
      { dist: 10.0, label: '10.0m [ADJACENT]' },
      { dist: 20.0, label: '20.0m [PERIMETER]' }
    ];

    ctx.save();
    rings.forEach((r) => {
      const rPx = r.dist * scale;

      ctx.strokeStyle = 'rgba(0, 255, 136, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);

      ctx.beginPath();
      if (this.mode === 'isometric') {
        ctx.ellipse(cx, cy, rPx * 1.2, rPx * 0.6, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      }
      ctx.stroke();

      // Ring label
      ctx.fillStyle = 'rgba(0, 255, 136, 0.55)';
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(r.label, cx + 6, cy - rPx + 10);
    });
    ctx.restore();
  }

  drawRoomBounds(ctx, cx, cy, scale) {
    if (!this.roomBounds || !this.roomBounds.polygon || this.roomBounds.polygon.length < 3) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
    ctx.fillStyle = 'rgba(0, 229, 255, 0.04)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);

    const poly = this.roomBounds.polygon;

    if (this.mode === '3d_orbit') {
      // 1. Floor Polygon (z = 0)
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const p = this.project3D(pt.x, pt.y, 0, cx, cy, scale);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2. Ceiling Polygon (z = 2.4m)
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.25)';
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const p = this.project3D(pt.x, pt.y, 2.4, cx, cy, scale);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.stroke();

      // 3. Vertical Corner Pillars
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
      ctx.setLineDash([2, 4]);
      poly.forEach((pt) => {
        const pFloor = this.project3D(pt.x, pt.y, 0, cx, cy, scale);
        const pCeil = this.project3D(pt.x, pt.y, 2.4, cx, cy, scale);
        ctx.beginPath();
        ctx.moveTo(pFloor.x, pFloor.y);
        ctx.lineTo(pCeil.x, pCeil.y);
        ctx.stroke();

        ctx.fillStyle = 'rgba(0, 229, 255, 0.8)';
        ctx.fillRect(pFloor.x - 2, pFloor.y - 2, 4, 4);
      });
    } else {
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const pos = this.getNodeScreenPos(pt.x, pt.y, 0, cx, cy, scale);
        if (idx === 0) ctx.moveTo(pos.x, pos.y);
        else ctx.lineTo(pos.x, pos.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Corner reticles
      ctx.fillStyle = 'rgba(0, 229, 255, 0.8)';
      poly.forEach((pt) => {
        const pos = this.getNodeScreenPos(pt.x, pt.y, 0, cx, cy, scale);
        ctx.fillRect(pos.x - 2, pos.y - 2, 4, 4);
      });
    }

    ctx.restore();
  }

  drawSweep(ctx, cx, cy, radius) {
    ctx.save();
    // Phosphor sweep trail
    const trailAngle = Math.PI / 4;
    const startAngle = this.sweepAngle - trailAngle;
    const endAngle = this.sweepAngle;

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, 'rgba(0, 255, 136, 0.15)');
    grad.addColorStop(1, 'rgba(0, 255, 136, 0.0)');

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Leading sweep beam line
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(this.sweepAngle) * radius, cy + Math.sin(this.sweepAngle) * radius);
    ctx.stroke();

    ctx.restore();
  }

  drawRipples(ctx, cx, cy, scale, dt) {
    ctx.save();
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rip = this.ripples[i];
      rip.radius_m += dt * 3.5;
      rip.opacity -= dt * 0.45;

      if (rip.opacity <= 0 || rip.radius_m > rip.max_radius_m) {
        this.ripples.splice(i, 1);
        continue;
      }

      let rx, ry;
      if (this.mode === 'isometric') {
        const iso = this.toIso(rip.x_m * scale, rip.y_m * scale);
        rx = cx + iso.x;
        ry = cy + iso.y;
      } else {
        rx = cx + rip.x_m * scale;
        ry = cy - rip.y_m * scale;
      }

      const rPx = rip.radius_m * scale;
      ctx.strokeStyle = rip.color;
      ctx.globalAlpha = Math.max(0, rip.opacity);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, ry, rPx, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTransmissionLinks(ctx, cx, cy, scale) {
    const nodes = this.filteredNodes.slice(0, 5);
    ctx.save();
    nodes.forEach((n) => {
      let nx, ny;
      if (this.mode === 'isometric') {
        const iso = this.toIso(n.x_m * scale, n.y_m * scale);
        nx = cx + iso.x;
        ny = cy + iso.y;
      } else {
        nx = cx + n.x_m * scale;
        ny = cy - n.y_m * scale;
      }

      ctx.strokeStyle = n.is_disturbed ? 'rgba(255, 40, 80, 0.4)' : 'rgba(0, 255, 136, 0.12)';
      ctx.lineWidth = n.is_disturbed ? 1.5 : 0.8;
      ctx.setLineDash([2, 4]);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    });
    ctx.restore();
  }

  drawHeatmap(ctx, cx, cy, scale) {
    ctx.save();
    this.filteredNodes.forEach((n) => {
      let nx, ny;
      if (this.mode === 'isometric') {
        const iso = this.toIso(n.x_m * scale, n.y_m * scale);
        nx = cx + iso.x;
        ny = cy + iso.y;
      } else {
        nx = cx + n.x_m * scale;
        ny = cy - n.y_m * scale;
      }

      const heatRadius = Math.max(20, (n.signal_pct / 100) * 80);
      const heatGrad = ctx.createRadialGradient(nx, ny, 2, nx, ny, heatRadius);
      const color = n.band === '5GHz' ? 'rgba(217, 70, 239,' : 'rgba(0, 229, 255,';
      heatGrad.addColorStop(0, `${color} 0.35)`);
      heatGrad.addColorStop(0.5, `${color} 0.12)`);
      heatGrad.addColorStop(1, `${color} 0.0)`);

      ctx.fillStyle = heatGrad;
      ctx.beginPath();
      ctx.arc(nx, ny, heatRadius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawNodes(ctx, cx, cy, scale) {
    ctx.save();
    const is3D = this.mode === '3d_orbit';

    this.filteredNodes.forEach((node) => {
      const pos = this.getNodeScreenPos(node.x_m, node.y_m, is3D ? 1.4 : 0, cx, cy, scale);
      const nx = pos.x;
      const ny = pos.y;

      if (is3D) {
        // Vertical drop-line from elevated beacon down to ground plane
        const ground = this.getNodeScreenPos(node.x_m, node.y_m, 0, cx, cy, scale);
        ctx.strokeStyle = node.is_disturbed ? 'rgba(255, 23, 68, 0.4)' : 'rgba(0, 229, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(ground.x, ground.y);
        ctx.stroke();

        // Ground shadow ellipse
        ctx.fillStyle = node.is_disturbed ? 'rgba(255, 23, 68, 0.2)' : 'rgba(0, 229, 255, 0.12)';
        ctx.beginPath();
        ctx.ellipse(ground.x, ground.y, 6 * pos.scale, 3 * pos.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const isHovered = this.hoveredNode && this.hoveredNode.bssid === node.bssid;
      const is5G = node.band === '5GHz';
      const nodeColor = node.is_disturbed
        ? '#ff1744'
        : is5G
        ? '#d946ef'
        : '#00e5ff';

      // Pulsing glow halo if disturbed
      if (node.is_disturbed) {
        ctx.fillStyle = 'rgba(255, 23, 68, 0.25)';
        ctx.beginPath();
        ctx.arc(nx, ny, (16 + Math.sin(Date.now() * 0.01) * 4) * (pos.scale || 1), 0, Math.PI * 2);
        ctx.fill();
      }

      // Main Beacon Dot
      const rDot = (isHovered ? 6 : 4) * (pos.scale || 1);
      ctx.shadowColor = nodeColor;
      ctx.shadowBlur = isHovered ? 14 : 6;
      ctx.fillStyle = nodeColor;
      ctx.beginPath();
      ctx.arc(nx, ny, rDot, 0, Math.PI * 2);
      ctx.fill();

      // Mini text tag (SSID snippet + Distance)
      if (node.distance_m < 12.0 || isHovered) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = isHovered ? '#ffffff' : 'rgba(224, 242, 254, 0.75)';
        ctx.font = isHovered ? 'bold 10px "JetBrains Mono", monospace' : '9px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';

        const label = node.ssid.length > 14 ? node.ssid.slice(0, 12) + '..' : node.ssid;
        ctx.fillText(`${label} [${node.distance_m}m]`, nx + 8, ny + 3);
      }
    });
    ctx.restore();
  }

  drawObserver(ctx, cx, cy) {
    ctx.save();
    // Center glow ring
    ctx.fillStyle = 'rgba(0, 255, 136, 0.2)';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();

    // Center icon dot
    ctx.fillStyle = '#00ff88';
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Pulse ring
    const pulseR = 6 + (Date.now() % 1600) / 100;
    ctx.strokeStyle = `rgba(0, 255, 136, ${1 - pulseR / 22})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    // Label
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#00ff88';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MR. ANDERSON (LAPTOP)', cx, cy + 26);

    ctx.restore();
  }

  drawTooltip(ctx, cx, cy, scale, node) {
    ctx.save();
    let nx, ny;
    if (this.mode === 'isometric') {
      const iso = this.toIso(node.x_m * scale, node.y_m * scale);
      nx = cx + iso.x;
      ny = cy + iso.y;
    } else {
      nx = cx + node.x_m * scale;
      ny = cy - node.y_m * scale;
    }

    const boxW = 210;
    const boxH = 100;
    let bx = nx + 12;
    let by = ny - 12;

    if (bx + boxW > this.width) bx = nx - boxW - 12;
    if (by + boxH > this.height) by = this.height - boxH - 10;
    if (by < 10) by = 10;

    // Tooltip card glass background
    ctx.fillStyle = 'rgba(6, 12, 16, 0.94)';
    ctx.strokeStyle = node.is_disturbed ? '#ff1744' : 'rgba(0, 255, 136, 0.4)';
    ctx.lineWidth = 1;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);

    // Header SSID
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(node.ssid.slice(0, 24), bx + 10, by + 16);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.fillText(`MAC: ${node.bssid}`, bx + 10, by + 30);
    ctx.fillText(`BAND: ${node.band} (CH ${node.channel} • ${node.freq_mhz}MHz)`, bx + 10, by + 44);
    ctx.fillText(`SIGNAL: ${node.signal_pct}% (${node.rssi_dbm} dBm)`, bx + 10, by + 58);
    ctx.fillText(`DISTANCE: ${node.distance_m}m • AZIMUTH: ${node.angle_deg}°`, bx + 10, by + 72);

    // RF Motion Status
    if (node.is_disturbed) {
      ctx.fillStyle = '#ff1744';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillText(`⚡ RF MOTION DETECTED (σ=${node.std_dev})`, bx + 10, by + 88);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillText(`ZONE: ${node.zone_label.slice(0, 24)}`, bx + 10, by + 88);
    }

    ctx.restore();
  }

  setMode(mode) {
    this.mode = mode;
  }

  setBandFilter(filter) {
    this.bandFilter = filter;
  }
}

window.WifiXrayRadar = WifiXrayRadar;

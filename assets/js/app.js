import {
  PROFILE,
  I18N,
  SCENE_META,
  ARCH_LAYERS,
  PUBLICATIONS,
  CORE_PROJECTS,
  FEATURED_LABS,
  LAB_PROJECTS,
  TIMELINE_CAREER,
  TIMELINE_EDU,
} from "./data.js";

/* ==========================================================================
   Global State
   ========================================================================== */
const state = {
  lang: localStorage.getItem("sensing-lang-v2") || "en",
  scene: "citysensing",
  palette: "emerald",
  sizeMode: "fine",
  view3D: true,
  archLayer: 0,
  pubFilter: "all",
  pubQuery: "",
  activeCitePub: null,
  activeCiteFormat: "ieee",
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

let toastTimer = null;
function showToast(msg) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2500);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    t.remove();
    showToast(successMsg);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ==========================================================================
   Interactive 3D Smart Sensing Point-Cloud Viewer (Bright Daylight Engine)
   Inspired by corygarms.com PointCloudHero — pure Canvas 3D projection, 60fps
   ========================================================================== */
const PALETTES = {
  emerald: [
    [4, 120, 87],
    [16, 185, 129],
    [13, 148, 136],
    [2, 132, 199],
    [249, 115, 22],
  ],
  turbo: [
    [37, 99, 235],
    [6, 182, 212],
    [16, 185, 129],
    [245, 158, 11],
    [239, 68, 68],
  ],
  ocean: [
    [30, 64, 175],
    [37, 99, 235],
    [2, 132, 199],
    [6, 182, 212],
    [13, 148, 136],
  ],
  sunset: [
    [13, 148, 136],
    [16, 185, 129],
    [245, 158, 11],
    [249, 115, 22],
    [225, 29, 72],
  ],
};

function samplePalette(name, t) {
  const stops = PALETTES[name] || PALETTES.emerald;
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  const f = scaled - i;
  const a = stops[i];
  const b = stops[i + 1];
  const r = Math.round(a[0] + (b[0] - a[0]) * f);
  const g = Math.round(a[1] + (b[1] - a[1]) * f);
  const bl = Math.round(a[2] + (b[2] - a[2]) * f);
  return `rgb(${r},${g},${bl})`;
}

// Deterministic pseudo-random for clean, crisp scientific clouds
function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateScenePoints(sceneName) {
  const rand = seededRand(
    sceneName === "citysensing"
      ? 107
      : sceneName === "vehicular"
      ? 214
      : sceneName === "hesmpc"
      ? 331
      : 449
  );
  const points = [];
  const links = [];

  if (sceneName === "citysensing") {
    // Urban LiDAR-style blocks + 5 CitySensing atmospheric sensor towers
    for (let gx = -12; gx <= 12; gx += 1.5) {
      for (let gz = -12; gz <= 12; gz += 1.5) {
        const d = Math.hypot(gx, gz);
        if (d < 14) {
          points.push({
            x: gx + (rand() - 0.5) * 0.25,
            y: -2.6 + Math.sin(gx * 0.35) * 0.14,
            z: gz + (rand() - 0.5) * 0.25,
            t: 0.08 + rand() * 0.12,
            size: 1.0,
            kind: "ground",
          });
        }
      }
    }

    const buildings = [
      [-5.5, -4.5, 2.2, 4.4, 2.0],
      [-2.4, -5.2, 2.4, 6.2, 2.2],
      [1.2, -4.8, 2.5, 7.6, 2.3],
      [4.8, -4.0, 2.0, 4.8, 2.2],
      [-6.2, -0.8, 2.2, 3.8, 2.4],
      [-2.2, -1.0, 2.6, 5.4, 2.5],
      [1.8, -0.6, 2.8, 8.4, 2.6],
      [5.4, 0.2, 2.2, 5.1, 2.2],
      [-4.6, 3.2, 2.5, 4.6, 2.1],
      [-0.8, 3.4, 2.4, 6.4, 2.4],
      [3.2, 3.8, 2.5, 5.2, 2.2],
      [6.4, 3.6, 1.8, 3.4, 1.9],
      [-1.0, -8.2, 2.2, 4.2, 2.0],
      [3.5, -7.8, 2.0, 3.6, 1.9],
    ];

    for (const [cx, cz, w, h, d] of buildings) {
      const count = Math.floor(h * 11);
      for (let i = 0; i < count; i++) {
        const face = Math.floor(rand() * 5);
        let x = cx + (rand() - 0.5) * w;
        let z = cz + (rand() - 0.5) * d;
        let y = -2.6 + rand() * h;
        if (face === 0) x = cx - w / 2;
        else if (face === 1) x = cx + w / 2;
        else if (face === 2) z = cz - d / 2;
        else if (face === 3) z = cz + d / 2;
        else y = -2.6 + h;
        points.push({
          x,
          y,
          z,
          t: Math.min(0.92, 0.2 + (y + 2.6) / 9.8),
          size: face === 4 ? 1.5 : 1.25,
          kind: "building",
        });
      }
    }

    // 5 Sensing gateway beacons with aerial signal halo rings
    const towers = [
      [1.8, 6.1, -0.6],
      [-2.4, 3.9, -5.2],
      [-0.8, 4.1, 3.4],
      [5.4, 2.8, 0.2],
      [-5.5, 2.1, -4.5],
    ];
    towers.forEach(([tx, ty, tz], idx) => {
      points.push({ x: tx, y: ty, z: tz, t: 0.98, size: 3.4, kind: "beacon", phase: idx });
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        const rad = 1.4 + (idx % 2) * 0.45;
        points.push({
          x: tx + Math.cos(ang) * rad,
          y: ty + 0.15,
          z: tz + Math.sin(ang) * rad,
          t: 0.85,
          size: 1.15,
          kind: "halo",
          phase: idx,
        });
      }
      if (idx > 0) links.push([towers[0], towers[idx]]);
    });
  } else if (sceneName === "vehicular") {
    // Urban road intersection + mobile vehicular sensing fleet
    for (let i = -12; i <= 12; i += 0.7) {
      for (const lane of [-1.4, -0.5, 0.5, 1.4]) {
        points.push({ x: i, y: -2.2, z: lane, t: 0.14, size: 1.05, kind: "road" });
        points.push({ x: lane, y: -2.2, z: i, t: 0.18, size: 1.05, kind: "road" });
      }
    }
    // Outer ring boulevard
    for (let a = 0; a < 220; a++) {
      const ang = (a / 220) * Math.PI * 2;
      for (const r of [7.6, 8.6]) {
        points.push({
          x: Math.cos(ang) * r,
          y: -2.2,
          z: Math.sin(ang) * r,
          t: 0.26,
          size: 1.15,
          kind: "road",
        });
      }
    }
    // 4 Corner smart-city blocks
    for (const [bx, bz] of [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]]) {
      for (let i = 0; i < 65; i++) {
        const y = -2.2 + rand() * 4.5;
        points.push({
          x: bx + (rand() - 0.5) * 3.2,
          y,
          z: bz + (rand() - 0.5) * 3.2,
          t: 0.35 + (y + 2.2) * 0.08,
          size: 1.15,
          kind: "building",
        });
      }
    }
    // Central USSenaaS edge hub
    points.push({ x: 0, y: 3.4, z: 0, t: 0.98, size: 4.0, kind: "hub" });
    for (let h = -2.2; h <= 3.4; h += 0.35) {
      points.push({ x: 0, y: h, z: 0, t: 0.72, size: 1.35, kind: "tower" });
    }
    // 14 animated vehicular sensor nodes
    for (let v = 0; v < 14; v++) {
      const orbitType = v < 6 ? "ring" : v < 10 ? "x-axis" : "z-axis";
      points.push({
        x: 0,
        y: -1.7,
        z: 0,
        t: 0.88 + (v % 3) * 0.04,
        size: 3.0,
        kind: "vehicle",
        orbitType,
        offset: (v / 14) * Math.PI * 2,
        speed: 0.45 + (v % 4) * 0.14,
      });
    }
  } else if (sceneName === "hesmpc") {
    // Cryptographic multi-layer Fibonacci sphere + SMPC orbital nodes
    const golden = Math.PI * (3 - Math.sqrt(5));
    // Dense encrypted core
    for (let i = 0; i < 340; i++) {
      const y = 1 - (i / 339) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const rad = 2.4 + (rand() - 0.5) * 0.35;
      points.push({
        x: Math.cos(theta) * r * rad,
        y: y * rad + 0.6,
        z: Math.sin(theta) * r * rad,
        t: 0.82 + y * 0.16,
        size: 1.55,
        kind: "core",
      });
    }
    // Outer Homomorphic Encryption protective shell
    for (let i = 0; i < 560; i++) {
      const y = 1 - (i / 559) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const rad = 5.4;
      points.push({
        x: Math.cos(theta) * r * rad,
        y: y * rad + 0.6,
        z: Math.sin(theta) * r * rad,
        t: 0.22 + (y + 1) * 0.28,
        size: 1.2,
        kind: "shell",
      });
    }
    // 6 Multi-Party Computation verification nodes
    const parties = [];
    for (let p = 0; p < 6; p++) {
      const ang = (p / 6) * Math.PI * 2;
      const px = Math.cos(ang) * 7.8;
      const py = 0.6 + Math.sin(ang * 2) * 2.1;
      const pz = Math.sin(ang) * 7.8;
      parties.push([px, py, pz]);
      points.push({ x: px, y: py, z: pz, t: 0.98, size: 3.6, kind: "beacon", phase: p });
      for (let k = 0; k < 28; k++) {
        const ka = (k / 28) * Math.PI * 2;
        points.push({
          x: px + Math.cos(ka) * 0.9,
          y: py + Math.sin(ka) * 0.9,
          z: pz,
          t: 0.65,
          size: 1.1,
          kind: "halo",
        });
      }
    }
    for (let i = 0; i < parties.length; i++) {
      links.push([parties[i], parties[(i + 1) % parties.length]]);
      links.push([[0, 0.6, 0], parties[i]]);
    }
  } else {
    // Smart Street Lighting: 3D highway corridor + 8 adaptive Fuzzy+PSO illumination cones
    for (let z = -11; z <= 11; z += 0.75) {
      for (let x = -3.4; x <= 3.4; x += 0.85) {
        points.push({ x, y: -2.6, z, t: 0.14, size: 1.0, kind: "road" });
      }
    }
    const polesZ = [-8.2, -2.8, 2.8, 8.2];
    polesZ.forEach((pz, pIdx) => {
      for (const side of [-1, 1]) {
        const px = side * 3.8;
        // Pole vertical column
        for (let y = -2.6; y <= 3.4; y += 0.35) {
          points.push({ x: px, y, z: pz, t: 0.35, size: 1.25, kind: "tower" });
        }
        // Lamp arm & luminaire
        const lx = side * 2.2;
        points.push({ x: lx, y: 3.4, z: pz, t: 0.98, size: 3.5, kind: "beacon", phase: pIdx });
        // Illumination cone (Fuzzy + PSO adaptive distribution)
        for (let layer = 1; layer <= 8; layer++) {
          const frac = layer / 8;
          const cy = 3.4 - frac * 6.0;
          const coneR = 0.25 + frac * 2.5;
          const nPts = 8 + layer * 3;
          for (let k = 0; k < nPts; k++) {
            const ang = (k / nPts) * Math.PI * 2 + layer * 0.3;
            points.push({
              x: lx + Math.cos(ang) * coneR,
              y: cy,
              z: pz + Math.sin(ang) * coneR,
              t: 0.95 - frac * 0.62,
              size: 1.4 - frac * 0.35,
              kind: "cone",
              phase: pIdx + (side > 0 ? 0.5 : 0),
            });
          }
        }
      }
    });
  }

  return { points, links };
}

function initPointCloudHero() {
  const canvas = $("#sensing-3d-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let rotY = -0.58;
  let rotX = 0.42;
  let targetRotY = rotY;
  let targetRotX = rotX;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let elapsed = 0;

  let sceneData = generateScenePoints(state.scene);

  function updateHudMeta() {
    const meta = SCENE_META[state.scene];
    if (!meta) return;
    const nameEl = $("#hud-scene-name");
    const subEl = $("#hud-scene-sub");
    const extraEl = $("#hud-scene-extra");
    if (nameEl) nameEl.textContent = meta.name;
    if (subEl) subEl.textContent = meta.sub;
    if (extraEl) extraEl.textContent = meta.extra;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z, cosY, sinY, cosX, sinX, fov, cx, cy) {
    // Rotate Y then X
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const camDist = 21.5;
    const depth = camDist + z2;
    if (depth <= 1) return null;
    const scale = fov / depth;
    return {
      sx: cx + x1 * scale,
      sy: cy - y2 * scale,
      scale,
      depth,
    };
  }

  function render(now) {
    elapsed = now * 0.001;

    if (state.view3D && !dragging && !reduceMotion) {
      targetRotY += 0.0026;
    }
    rotY += (targetRotY - rotY) * 0.12;
    rotX += (targetRotX - rotX) * 0.12;

    ctx.clearRect(0, 0, width, height);

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const fov = Math.min(width, height) * 1.12;
    // Slight offset right on desktop so identity card bottom-left stays airy
    const cx = width > 900 ? width * 0.56 : width * 0.5;
    const cy = width > 900 ? height * 0.49 : height * 0.42;

    // Subtle crisp architectural floor grid
    ctx.strokeStyle = "rgba(15, 118, 110, 0.075)";
    ctx.lineWidth = 1;
    const gridY = -2.65;
    for (let g = -12; g <= 12; g += 3) {
      const a = project(g, gridY, -12, cosY, sinY, cosX, sinX, fov, cx, cy);
      const b = project(g, gridY, 12, cosY, sinY, cosX, sinX, fov, cx, cy);
      if (a && b) {
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
      const c = project(-12, gridY, g, cosY, sinY, cosX, sinX, fov, cx, cy);
      const d = project(12, gridY, g, cosY, sinY, cosX, sinX, fov, cx, cy);
      if (c && d) {
        ctx.beginPath();
        ctx.moveTo(c.sx, c.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.stroke();
      }
    }

    // Telemetry / lattice connector lines
    if (sceneData.links.length) {
      ctx.strokeStyle = "rgba(2, 132, 199, 0.24)";
      ctx.lineWidth = 1.25;
      for (const [p1, p2] of sceneData.links) {
        const a = project(p1[0], p1[1], p1[2], cosY, sinY, cosX, sinX, fov, cx, cy);
        const b = project(p2[0], p2[1], p2[2], cosY, sinY, cosX, sinX, fov, cx, cy);
        if (a && b) {
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }

    const sizeMult = state.sizeMode === "bold" ? 2.0 : state.sizeMode === "medium" ? 1.55 : 1.22;
    const projected = [];
    const hubProj =
      state.scene === "vehicular"
        ? project(0, 3.4, 0, cosY, sinY, cosX, sinX, fov, cx, cy)
        : null;

    for (let i = 0; i < sceneData.points.length; i++) {
      const p = sceneData.points[i];
      let px = p.x;
      let py = p.y;
      let pz = p.z;

      if (p.kind === "vehicle") {
        const u = elapsed * p.speed + p.offset;
        if (p.orbitType === "ring") {
          px = Math.cos(u) * 8.1;
          pz = Math.sin(u) * 8.1;
        } else if (p.orbitType === "x-axis") {
          px = ((u * 4) % 22) - 11;
          pz = p.offset > 4.5 ? 0.95 : -0.95;
        } else {
          pz = ((u * 4) % 22) - 11;
          px = p.offset > 5.5 ? 0.95 : -0.95;
        }
      } else if (p.kind === "halo" && state.view3D && !reduceMotion) {
        py += Math.sin(elapsed * 2.2 + (p.phase || 0)) * 0.16;
      }

      const pr = project(px, py, pz, cosY, sinY, cosX, sinX, fov, cx, cy);
      if (!pr) continue;

      if (p.kind === "vehicle" && hubProj) {
        ctx.strokeStyle = "rgba(5, 150, 105, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pr.sx, pr.sy);
        ctx.lineTo(hubProj.sx, hubProj.sy);
        ctx.stroke();
      }

      projected.push({
        sx: pr.sx,
        sy: pr.sy,
        depth: pr.depth,
        r: Math.max(1.1, p.size * sizeMult * (pr.scale / 34)),
        t: p.t,
        kind: p.kind,
        phase: p.phase || 0,
      });
    }

    // Painter's algorithm depth sort (far -> near)
    projected.sort((a, b) => b.depth - a.depth);

    for (let i = 0; i < projected.length; i++) {
      const pt = projected[i];
      const depthAlpha = Math.max(0.28, Math.min(0.95, 1.38 - pt.depth / 29));
      ctx.globalAlpha =
        pt.kind === "ground" || pt.kind === "road" ? depthAlpha * 0.55 : depthAlpha;
      ctx.fillStyle = samplePalette(state.palette, pt.t);
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, pt.r, 0, Math.PI * 2);
      ctx.fill();

      if (pt.kind === "beacon" || pt.kind === "hub") {
        const pulse = 1 + Math.sin(elapsed * 3.2 + pt.phase) * 0.35;
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = samplePalette(state.palette, 0.98);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, pt.r * 2.3 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(render);
  }

  // Pointer Orbit Controls
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetRotY += dx * 0.007;
    targetRotX = Math.max(-0.25, Math.min(1.18, targetRotX + dy * 0.006));
  });

  const endDrag = () => {
    dragging = false;
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // HUD Controls wiring
  $("#toggle-3d-btn")?.addEventListener("click", (e) => {
    state.view3D = !state.view3D;
    const btn = e.currentTarget;
    btn.classList.toggle("hud-pill-active", state.view3D);
    $("#toggle-3d-label").textContent = state.view3D ? "3D View: ON" : "3D View: PAUSED";
  });

  $("#reset-camera-btn")?.addEventListener("click", () => {
    targetRotY = -0.58;
    targetRotX = 0.42;
  });

  // Dropdown menus (Palette & Size)
  function setupDropdown(btnSel, menuSel) {
    const btn = $(btnSel);
    const menu = $(menuSel);
    if (!btn || !menu) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      $$(".hud-menu").forEach((m) => (m.hidden = true));
      $$(".hud-dropdown .hud-pill").forEach((b) => b.setAttribute("aria-expanded", "false"));
      menu.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  }
  setupDropdown("#palette-btn", "#palette-menu");
  setupDropdown("#size-btn", "#size-menu");

  document.addEventListener("click", () => {
    $$(".hud-menu").forEach((m) => (m.hidden = true));
    $$(".hud-dropdown .hud-pill").forEach((b) => b.setAttribute("aria-expanded", "false"));
  });

  $$("#palette-menu .hud-menu-item").forEach((item) => {
    item.addEventListener("click", () => {
      state.palette = item.dataset.palette;
      $$("#palette-menu .hud-menu-item").forEach((b) => b.classList.toggle("active", b === item));
      const swatch = $("#palette-swatch");
      const bgMap = {
        emerald: "linear-gradient(135deg, #047857, #10b981, #0284c7)",
        turbo: "linear-gradient(135deg, #2563eb, #10b981, #f59e0b, #ef4444)",
        ocean: "linear-gradient(135deg, #1d4ed8, #0284c7, #06b6d4)",
        sunset: "linear-gradient(135deg, #0d9488, #f59e0b, #ea580c)",
      };
      if (swatch) swatch.style.background = bgMap[state.palette];
    });
  });

  $$("#size-menu .hud-menu-item").forEach((item) => {
    item.addEventListener("click", () => {
      state.sizeMode = item.dataset.size;
      $$("#size-menu .hud-menu-item").forEach((b) => b.classList.toggle("active", b === item));
      const labels = { fine: "Size: Fine", medium: "Size: Medium", bold: "Size: Bold" };
      $("#size-btn-label").textContent = labels[state.sizeMode];
    });
  });

  // Scene Switcher
  $$(".scene-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.scene = btn.dataset.scene;
      sceneData = generateScenePoints(state.scene);
      $$(".scene-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      updateHudMeta();
    });
  });

  // Identity Card Minimize / Expand (corygarms.com signature)
  const heroStage = $("#hero");
  const idWrap = $("#hero-identity-wrap");
  const expandBtn = $("#hero-expand-btn");
  $("#hero-collapse-btn")?.addEventListener("click", () => {
    if (idWrap) idWrap.hidden = true;
    if (expandBtn) expandBtn.hidden = false;
    heroStage?.classList.add("is-collapsed");
  });
  expandBtn?.addEventListener("click", () => {
    if (idWrap) idWrap.hidden = false;
    expandBtn.hidden = true;
    heroStage?.classList.remove("is-collapsed");
  });

  resize();
  updateHudMeta();
  window.addEventListener("resize", resize);
  requestAnimationFrame(render);
}

/* ==========================================================================
   Dynamic Section Renderers
   ========================================================================== */
function renderArchDetail() {
  const panel = $("#arch-detail-panel");
  const layer = ARCH_LAYERS[state.archLayer];
  if (!panel || !layer) return;

  const lang = state.lang;
  const cta = lang === "en" ? "Read Related Paper →" : "Baca Publikasi Terkait →";

  panel.innerHTML = `
    <div class="arch-panel-grid">
      <div>
        <span class="mono-eyebrow">${escapeHtml(layer.code)}</span>
        <h4>${escapeHtml(layer.title[lang] || layer.title.id)}</h4>
        <p>${escapeHtml(layer.desc[lang] || layer.desc.id)}</p>
      </div>
      <ul class="arch-points">
        ${(layer.points[lang] || layer.points.id)
          .map((pt) => `<li><span>${escapeHtml(pt)}</span></li>`)
          .join("")}
      </ul>
    </div>
    <div class="arch-panel-foot">
      <div class="pub-badges">
        ${layer.tags.map((t) => `<span class="tag tag-emerald">${escapeHtml(t)}</span>`).join("")}
      </div>
      <a href="${escapeHtml(layer.doi)}" target="_blank" rel="noopener noreferrer" class="hl-link">
        ${escapeHtml(layer.paperTitle)} · ${escapeHtml(cta)}
      </a>
    </div>
  `;
}

function renderPublications() {
  const list = $("#pub-list");
  const countEl = $("#pub-count");
  if (!list) return;

  const q = state.pubQuery.trim().toLowerCase();
  const filtered = PUBLICATIONS.filter((p) => {
    const matchCat = state.pubFilter === "all" || p.category === state.pubFilter;
    const hay = `${p.year} ${p.title} ${p.authors} ${p.venue} ${p.badge}`.toLowerCase();
    return matchCat && (!q || hay.includes(q));
  });

  if (countEl) {
    countEl.textContent =
      state.lang === "en"
        ? `Showing ${filtered.length} of ${PUBLICATIONS.length} selected works`
        : `Menampilkan ${filtered.length} dari ${PUBLICATIONS.length} karya terpilih`;
  }

  if (!filtered.length) {
    list.innerHTML = `<div class="pub-empty">${
      state.lang === "en"
        ? "No matching publications found. Try another keyword."
        : "Tidak ada publikasi yang cocok. Coba kata kunci lain."
    }</div>`;
    return;
  }

  const citeLbl = state.lang === "en" ? "Cite" : "Sitasi";
  const openLbl = state.lang === "en" ? "DOI ↗" : "Buka DOI ↗";

  list.innerHTML = filtered
    .map((p) => {
      const toneClass =
        p.badgeTone === "cyan"
          ? "tag tag-cyan"
          : p.badgeTone === "emerald"
          ? "tag tag-emerald"
          : p.badgeTone === "amber"
          ? "tag tag-amber"
          : "tag";
      const citeChip =
        typeof p.citations === "number" && p.citations > 0
          ? `<span class="tag">${p.citations} ${state.lang === "en" ? "citations" : "sitasi"}</span>`
          : "";

      return `
        <article class="pub-item">
          <div class="pub-year">${p.year}</div>
          <div class="pub-body">
            <div class="pub-badges">
              <span class="${toneClass}">${escapeHtml(p.badge)}</span>
              ${citeChip}
            </div>
            <h3 class="pub-title">${escapeHtml(p.title)}</h3>
            <p class="pub-authors">${escapeHtml(p.authors)}</p>
            <p class="pub-venue">${escapeHtml(p.venue)}</p>
          </div>
          <div class="pub-actions">
            <a href="${escapeHtml(p.doi)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-sm">${escapeHtml(openLbl)}</a>
            <button type="button" class="btn-outline btn-sm" data-cite-id="${escapeHtml(p.id)}">${escapeHtml(citeLbl)}</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderPortfolio() {
  const coreGrid = $("#core-projects-grid");
  const featuredLabGrid = $("#featured-lab-grid");
  const labGrid = $("#lab-projects-grid");
  const lang = state.lang;

  if (coreGrid) {
    coreGrid.innerHTML = CORE_PROJECTS.map((p) => {
      const dotClass =
        p.tone === "cyan"
          ? "status-dot-cyan"
          : p.tone === "amber"
          ? "status-dot-amber"
          : "status-dot-emerald";
      const tagClass =
        p.tone === "cyan"
          ? "tag tag-cyan"
          : p.tone === "amber"
          ? "tag tag-amber"
          : "tag tag-emerald";

      return `
        <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" class="core-card core-card-editorial">
          <div class="core-body">
            <div class="core-meta">
              <div class="core-meta-row">
                <span class="core-code">${escapeHtml(p.code)}</span>
                <span class="${tagClass}">
                  <span class="status-dot ${dotClass}"></span>
                  ${escapeHtml(p.badge)}
                </span>
              </div>
              <span class="mono-micro">${escapeHtml(p.cta[lang] || p.cta.id)}</span>
            </div>
            <h3>${escapeHtml(p.title[lang] || p.title.id)}</h3>
            <p>${escapeHtml(p.desc[lang] || p.desc.id)}</p>
            <div class="core-artifact">${escapeHtml(p.artifact[lang] || p.artifact.en)}</div>
            <div class="core-tags">
              ${p.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
            </div>
          </div>
        </a>
      `;
    }).join("");
  }

  if (featuredLabGrid) {
    const liveTxt = lang === "en" ? "Open Live Lab ↗" : "Buka Lab Live ↗";
    featuredLabGrid.innerHTML = FEATURED_LABS.map(
      (p) => `
      <article class="featured-lab-card">
        <a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" class="lab-shot-frame" aria-label="${escapeHtml(p.title[lang] || p.title.en)}">
          <img src="${escapeHtml(p.screenshot)}" alt="${escapeHtml(p.title[lang] || p.title.en)}" loading="lazy" decoding="async" />
        </a>
        <div class="featured-lab-body">
          <div class="lab-head">
            <span class="tag tag-emerald">${escapeHtml(p.lang)}</span>
            <span class="mono-micro">@sandikala/${escapeHtml(p.name)}</span>
          </div>
          <h3>${escapeHtml(p.title[lang] || p.title.en)}</h3>
          <p>${escapeHtml(p.desc[lang] || p.desc.en)}</p>
          <div class="lab-foot">
            <div class="core-tags" style="border-top: none; padding-top: 0;">
              ${p.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
            </div>
            <div class="lab-links">
              <a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer" class="mono-micro">Repo ↗</a>
              <a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" class="hl-link">${escapeHtml(liveTxt)}</a>
            </div>
          </div>
        </div>
      </article>
    `
    ).join("");
  }

  if (labGrid) {
    const demoTxt = lang === "en" ? "Live Portal ↗" : "Buka Portal ↗";
    labGrid.innerHTML = LAB_PROJECTS.map(
      (p) => `
      <article class="lab-card">
        <div>
          <div class="lab-head">
            <span class="tag tag-cyan">${escapeHtml(p.lang)}</span>
            <span class="mono-micro">@sandikala/${escapeHtml(p.name)}</span>
          </div>
          <h3>${escapeHtml(p.title[lang] || p.title.id)}</h3>
          <p>${escapeHtml(p.desc[lang] || p.desc.id)}</p>
        </div>
        <div class="lab-foot">
          <span class="mono-micro">GitHub Pages</span>
          <div class="lab-links">
            <a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer" class="mono-micro">Repo ↗</a>
            <a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" class="hl-link">${escapeHtml(demoTxt)}</a>
          </div>
        </div>
      </article>
    `
    ).join("");
  }
}

function renderTimelines() {
  const lang = state.lang;
  const tpl = (items) =>
    items
      .map(
        (item) => `
      <li class="timeline-item ${item.current ? "current" : ""}">
        <span class="timeline-dot" aria-hidden="true"></span>
        <span class="timeline-period">${escapeHtml(lang === "en" ? item.periodEn : item.period)}</span>
        <h4>${escapeHtml(item.role[lang] || item.role.en)}</h4>
        ${item.org ? `<p class="timeline-org">${escapeHtml(item.org)}</p>` : ""}
        <p class="timeline-desc">${escapeHtml(item.desc[lang] || item.desc.en)}</p>
      </li>`
      )
      .join("");

  const cEl = $("#timeline-career");
  const eEl = $("#timeline-edu");
  if (cEl) cEl.innerHTML = tpl(TIMELINE_CAREER);
  if (eEl) eEl.innerHTML = tpl(TIMELINE_EDU);
}

/* ==========================================================================
   Language Switcher (Full Bilingual Sync — Default English)
   ========================================================================== */
function applyLanguage(lang) {
  state.lang = lang;
  localStorage.setItem("sensing-lang-v2", lang);
  document.documentElement.lang = lang;

  const dict = I18N[lang] || I18N.en;
  $$("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key] !== undefined) el.innerHTML = dict[key];
  });

  $$("[data-lang-label]").forEach((pill) => {
    pill.classList.toggle("active", pill.getAttribute("data-lang-label") === lang);
  });

  const searchInput = $("#pub-search");
  if (searchInput) {
    searchInput.placeholder =
      lang === "en"
        ? "Search title, IEEE Access, 2026, CitySensing..."
        : "Cari judul, IEEE Access, 2026, CitySensing...";
    searchInput.setAttribute(
      "aria-label",
      lang === "en" ? "Search publications" : "Cari publikasi"
    );
  }

  const inqName = $("#inq-name");
  const inqOrg = $("#inq-org");
  const inqMsg = $("#inq-message");
  const inqTopic = $("#inq-topic");
  if (inqName) {
    inqName.placeholder =
      lang === "en" ? "Dr. / Prof. / Colleague name..." : "Dr. / Bapak / Ibu / Rekan...";
  }
  if (inqOrg) {
    inqOrg.placeholder =
      lang === "en" ? "University / Company" : "Universitas / Perusahaan";
  }
  if (inqMsg) {
    inqMsg.placeholder =
      lang === "en"
        ? "Share your collaboration idea, event schedule, or inquiry..."
        : "Sampaikan gagasan kolaborasi, jadwal, atau pertanyaan singkat...";
  }
  if (inqTopic) {
    const activeTitle = $("#topic-cards .why-item.active strong")?.textContent?.replace(/:$/, "").trim();
    if (activeTitle) inqTopic.value = activeTitle;
  }

  renderArchDetail();
  renderPublications();
  renderPortfolio();
  renderTimelines();
}

/* ==========================================================================
   Citation Modal & Contact Composer
   ========================================================================== */
function openCiteModal(pubId) {
  const pub = PUBLICATIONS.find((p) => p.id === pubId);
  if (!pub) return;
  state.activeCitePub = pub;
  state.activeCiteFormat = "ieee";
  $("#cite-modal-title").textContent = pub.title;
  $("#cite-doi-link").href = pub.doi;
  updateCiteCode();
  $("#cite-modal").hidden = false;
  $("#cite-modal-close").focus();
}

function updateCiteCode() {
  if (!state.activeCitePub) return;
  $("#cite-code").textContent =
    state.activeCiteFormat === "bibtex" ? state.activeCitePub.bibtex : state.activeCitePub.ieee;
  $$(".cite-tab").forEach((t) =>
    t.classList.toggle("active", t.dataset.citeFormat === state.activeCiteFormat)
  );
}

function initInteractions() {
  // Architecture layer tabs
  $$(".arch-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.archLayer = Number(btn.dataset.layer) || 0;
      $$(".arch-tab").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderArchDetail();
    });
  });

  // Publications filter & search
  $$("#pub-filters .filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.pubFilter = btn.dataset.filter;
      $$("#pub-filters .filter-pill").forEach((b) => b.classList.toggle("active", b === btn));
      renderPublications();
    });
  });

  $("#pub-search")?.addEventListener("input", (e) => {
    state.pubQuery = e.target.value;
    renderPublications();
  });

  $("#pub-list")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cite-id]");
    if (btn) openCiteModal(btn.dataset.citeId);
  });

  $$(".cite-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.activeCiteFormat = tab.dataset.citeFormat;
      updateCiteCode();
    });
  });

  $("#cite-copy-btn")?.addEventListener("click", () => {
    copyText(
      $("#cite-code").textContent,
      state.lang === "en" ? "Citation copied!" : "Format sitasi disalin!"
    );
  });

  const closeCite = () => ($("#cite-modal").hidden = true);
  $("#cite-modal-close")?.addEventListener("click", closeCite);
  $("#cite-modal")?.addEventListener("click", (e) => {
    if (e.target.id === "cite-modal") closeCite();
  });

  // Contact Topic & Mailto Composer
  const topicInput = $("#inq-topic");
  $$("#topic-cards .why-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("#topic-cards .why-item").forEach((b) => b.classList.toggle("active", b === btn));
      const clean = btn.querySelector("strong")?.textContent?.replace(/:$/, "").trim();
      if (topicInput && clean) topicInput.value = clean;
    });
  });

  const buildDraft = () => {
    const topic = $("#inq-topic").value.trim() || "sensing.web.id Collaboration";
    const name = $("#inq-name").value.trim();
    const org = $("#inq-org").value.trim();
    const msg = $("#inq-message").value.trim();
    const greeting =
      state.lang === "en" ? "Dear Dr. Mindit Eriyadi," : "Yth. Dr. Mindit Eriyadi,";
    const signOff = state.lang === "en" ? "Best regards," : "Salam hormat,";
    const placeholderMsg =
      state.lang === "en" ? "(Write your message here)" : "(Tuliskan pesan Anda)";
    const sender = org ? `${name || "-"} (${org})` : name || "-";
    return {
      subject: `[sensing.web.id] ${topic}`,
      body: `${greeting}\n\n${msg || placeholderMsg}\n\n${signOff}\n${sender}\n\n— sensing.web.id`,
    };
  };

  $("#inquiry-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!$("#inq-name").value.trim() || !$("#inq-message").value.trim()) {
      showToast(
        state.lang === "en"
          ? "Please enter your name and brief message."
          : "Mohon isi nama dan ringkasan pesan Anda."
      );
      return;
    }
    const { subject, body } = buildDraft();
    window.location.href = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
    showToast(state.lang === "en" ? "Opening email client..." : "Membuka aplikasi email...");
  });

  $("#copy-draft-btn")?.addEventListener("click", () => {
    const { subject, body } = buildDraft();
    copyText(
      `To: ${PROFILE.email}\nSubject: ${subject}\n\n${body}`,
      state.lang === "en" ? "Message draft copied!" : "Draft pesan disalin!"
    );
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#cite-modal").hidden) {
      closeCite();
    }
  });
}

function initScrollAndNav() {
  const progressBar = $("#scroll-progress");
  const sections = $$("main section[id]");
  const navLinks = $$(".nav-link");

  const onScroll = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    if (progressBar) progressBar.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;

    let activeId = "";
    for (const sec of sections) {
      if (window.scrollY >= sec.offsetTop - 130) activeId = sec.id;
    }
    navLinks.forEach((a) => a.classList.toggle("active", a.dataset.nav === activeId));
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
    revealEls.forEach((el) => obs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
}

function initProfilePhoto() {
  // Foto sudah dirender langsung di index.html agar langsung tampil tanpa kedip
}

function init() {
  const yr = $("#current-year");
  if (yr) yr.textContent = String(new Date().getFullYear());

  initProfilePhoto();

  $("#lang-toggle")?.addEventListener("click", () => {
    applyLanguage(state.lang === "id" ? "en" : "id");
  });

  const mBtn = $("#mobile-menu-btn");
  const mDrawer = $("#mobile-drawer");
  mBtn?.addEventListener("click", () => {
    const expanded = mBtn.getAttribute("aria-expanded") === "true";
    mBtn.setAttribute("aria-expanded", String(!expanded));
    mDrawer.hidden = expanded;
  });
  $$("#mobile-drawer a").forEach((a) =>
    a.addEventListener("click", () => {
      mDrawer.hidden = true;
      mBtn?.setAttribute("aria-expanded", "false");
    })
  );

  $$("[data-copy-email]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const targetEmail = btn.getAttribute("data-copy-email") || PROFILE.email;
      copyText(
        targetEmail,
        state.lang === "en" ? `Copied: ${targetEmail}` : `Disalin: ${targetEmail}`
      );
    })
  );

  $("#print-cv-btn")?.addEventListener("click", () => window.print());

  initPointCloudHero();
  initInteractions();
  initScrollAndNav();
  applyLanguage(state.lang);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

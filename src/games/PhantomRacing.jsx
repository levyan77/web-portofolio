import React, { useState, useEffect, useRef, useCallback } from 'react';

const MAX_OBSTACLES = 12;
const LANE_CENTERS = [-0.66, -0.22, 0.22, 0.66]; // 4 lanes in normalized road space (-1..1)
const ROAD_SLICES = 64; // Smooth 60+ FPS OutRun projection slices

export default function PhantomRacing({ onBack }) {
  const [gameState, setGameState] = useState('start'); // 'start' | 'playing' | 'gameover'
  const [finalDistance, setFinalDistance] = useState(0);
  const [bestDistance, setBestDistance] = useState(() => {
    try {
      return Number(localStorage.getItem('phantom_racing_best') || 0);
    } catch {
      return 0;
    }
  });

  // Refs for Canvas & HUD (Zero React re-renders during gameplay!)
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const scoreTextRef = useRef(null);
  const speedTextRef = useRef(null);
  const rpmBarRef = useRef(null);
  const nearMissRef = useRef(null);

  // Canvas logical size
  const sizeRef = useRef({ width: 800, height: 450, dpr: 1 });

  // Animation & Input refs
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);
  const gameStateRef = useRef('start');
  const keysRef = useRef({ left: false, right: false, nitro: false, brake: false });
  const dragRef = useRef({ active: false, pointerId: null, startX: 0, startPlayerX: 0 });

  // Pre-allocated mutable game engine state (Zero GC churn)
  const engineRef = useRef({
    distance: 0,
    speed: 0, // KM/H (0..340)
    playerX: 0, // -1.15 .. +1.15 (road edge at +/- 1.0)
    steerTilt: 0,
    curve: 0,
    hill: 0,
    spawnTimer: 0,
    nearMissTimer: 0,
    nearMissCount: 0,
    lastDisplayedScore: -1,
    lastDisplayedSpeed: -1,
    obstacles: Array.from({ length: MAX_OBSTACLES }, () => ({
      active: false,
      x: 0,
      z: 1, // 1.0 = horizon, 0.0 = bottom camera plane
      speed: 100,
      type: 'traffic',
      nearMissed: false,
    })),
  });

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Draw a stylized rear-view car directly on Canvas 2D
  const drawCar = (ctx, x, y, w, h, options) => {
    const {
      bodyColor,
      darkColor,
      accentColor,
      isPlayer = false,
      isEnemy = false,
      tilt = 0,
      nitro = false,
      shakeY = 0,
      time = 0,
    } = options;

    ctx.save();
    ctx.translate(x, y + shakeY);
    if (tilt !== 0) ctx.rotate((tilt * Math.PI) / 180);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.54, h * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tires (left & right)
    const tireW = w * 0.18;
    const tireH = h * 0.34;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-w * 0.48, -tireH + 2, tireW, tireH);
    ctx.fillRect(w * 0.48 - tireW, -tireH + 2, tireW, tireH);

    // Nitro exhaust flames (player only)
    if (isPlayer && nitro) {
      const flicker = 0.75 + Math.sin(time * 0.06) * 0.25;
      const flameH = h * 0.38 * flicker;
      const drawFlame = (fx) => {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(fx - w * 0.07, -h * 0.06);
        ctx.lineTo(fx + w * 0.07, -h * 0.06);
        ctx.lineTo(fx, -h * 0.06 + flameH);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(fx - w * 0.035, -h * 0.06);
        ctx.lineTo(fx + w * 0.035, -h * 0.06);
        ctx.lineTo(fx, -h * 0.06 + flameH * 0.65);
        ctx.closePath();
        ctx.fill();
      };
      drawFlame(-w * 0.22);
      drawFlame(w * 0.22);
    }

    // Main lower chassis
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(1.5, w * 0.02);
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, -h * 0.14);
    ctx.lineTo(-w * 0.42, -h * 0.56);
    ctx.lineTo(w * 0.42, -h * 0.56);
    ctx.lineTo(w * 0.46, -h * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cabin / roof
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -h * 0.56);
    ctx.lineTo(-w * 0.24, -h * 0.94);
    ctx.lineTo(w * 0.24, -h * 0.94);
    ctx.lineTo(w * 0.34, -h * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rear windshield
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-w * 0.27, -h * 0.59);
    ctx.lineTo(-w * 0.19, -h * 0.86);
    ctx.lineTo(w * 0.19, -h * 0.86);
    ctx.lineTo(w * 0.27, -h * 0.59);
    ctx.closePath();
    ctx.fill();

    // Windshield reflection streak
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.14, -h * 0.84);
    ctx.lineTo(-w * 0.04, -h * 0.84);
    ctx.lineTo(-w * 0.12, -h * 0.61);
    ctx.lineTo(-w * 0.21, -h * 0.61);
    ctx.closePath();
    ctx.fill();

    // Rear spoiler (player & enemy interceptors)
    if (isPlayer || isEnemy) {
      ctx.fillStyle = '#111111';
      ctx.fillRect(-w * 0.44, -h * 0.66, w * 0.88, h * 0.08);
      ctx.fillStyle = accentColor;
      ctx.fillRect(-w * 0.42, -h * 0.64, w * 0.84, h * 0.03);
    }

    // Taillights
    const lightY = -h * 0.38;
    const lightW = w * 0.16;
    const lightH = h * 0.12;
    ctx.fillStyle = isEnemy ? '#facc15' : '#ff2a2a';
    ctx.fillRect(-w * 0.39, lightY, lightW, lightH);
    ctx.fillRect(w * 0.39 - lightW, lightY, lightW, lightH);

    // Inner bright core of taillights
    ctx.fillStyle = isEnemy ? '#fef9c3' : '#fca5a5';
    ctx.fillRect(-w * 0.36, lightY + lightH * 0.25, lightW * 0.55, lightH * 0.5);
    ctx.fillRect(w * 0.36 - lightW * 0.55, lightY + lightH * 0.25, lightW * 0.55, lightH * 0.5);

    // License plate
    ctx.fillStyle = isPlayer ? '#facc15' : '#e2e8f0';
    ctx.fillRect(-w * 0.12, -h * 0.3, w * 0.24, h * 0.11);

    ctx.restore();
  };

  // Render full Pseudo-3D frame on Canvas
  const renderFrame = useCallback((now) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const { width: W, height: H, dpr } = sizeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const eng = engineRef.current;
    const isPortrait = H > W * 0.95;
    const isOffroad = Math.abs(eng.playerX) > 0.96;
    const isNitro = keysRef.current.nitro && gameStateRef.current === 'playing' && !isOffroad;

    // Camera shake when offroad or heavy nitro
    let shakeX = 0;
    let shakeY = 0;
    if (gameStateRef.current === 'playing') {
      if (isOffroad && eng.speed > 40) {
        shakeX = (Math.random() - 0.5) * 6;
        shakeY = (Math.random() - 0.5) * 5;
      } else if (isNitro && eng.speed > 200) {
        shakeX = (Math.random() - 0.5) * 2;
        shakeY = (Math.random() - 0.5) * 2;
      }
    }

    // Horizon position adapts to portrait vs landscape + rolling hill
    const baseHorizonRatio = isPortrait ? 0.36 : 0.40;
    const horizonY = Math.floor(H * baseHorizonRatio + eng.hill * (H * 0.045) + shakeY);

    // ==========================================
    // 1. MEMENTOS SKY & PARALLAX MOUNTAINS
    // ==========================================
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#090005');
    skyGrad.addColorStop(0.55, '#3b0008');
    skyGrad.addColorStop(1, '#8c0010');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + 4);

    // Moon (parallax shifted by curve)
    const moonX = W * 0.72 - eng.curve * W * 0.09;
    const moonY = horizonY * 0.36;
    const moonR = Math.min(W, H) * 0.085;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Parallax jagged silhouette mountains
    const mtnOffset = -(eng.curve * W * 0.16);
    ctx.fillStyle = '#1b0206';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 2);
    const peaks = 14;
    const span = W * 1.6;
    const startX = -W * 0.3 + mtnOffset;
    for (let i = 0; i <= peaks; i++) {
      const px = startX + (i / peaks) * span;
      const peakH = ((i * 37) % 5 + 2) * (horizonY * 0.085);
      ctx.lineTo(px, horizonY - peakH);
      const valleyX = startX + ((i + 0.5) / peaks) * span;
      ctx.lineTo(valleyX, horizonY - peakH * 0.25);
    }
    ctx.lineTo(W, horizonY + 2);
    ctx.closePath();
    ctx.fill();

    // ==========================================
    // 2. PSEUDO-3D OUTRUN ROAD PROJECTION
    // ==========================================
    const roadHeight = H - horizonY;
    // Responsive road width: wider ratio on portrait mobile so 4 lanes stay comfortable
    const bottomHalfRoad = isPortrait ? W * 0.48 : Math.min(W * 0.42, H * 0.76);
    const topHalfRoad = bottomHalfRoad * 0.07;

    // Helper: compute road center X and half-width at normalized depth z (0 = bottom, 1 = horizon)
    const projectSlice = (z) => {
      // Non-linear perspective curve for realistic depth foreshortening
      const invZ = 1 - z; // 0 at horizon -> 1 at bottom
      const persp = Math.pow(invZ, 1.55);
      const y = horizonY + persp * roadHeight;
      const halfW = topHalfRoad + (bottomHalfRoad - topHalfRoad) * persp;
      // Curve bends sharply near horizon, stays anchored under player at bottom
      const curveOffset = eng.curve * W * 0.32 * Math.pow(z, 1.8);
      // Player lateral offset shifts road smoothly
      const playerShift = -eng.playerX * bottomHalfRoad * 0.55 * persp;
      const centerX = W * 0.5 + curveOffset + playerShift + shakeX;
      return { y, halfW, centerX, persp };
    };

    const stripePhase = eng.distance * 0.35;

    for (let i = ROAD_SLICES - 1; i >= 0; i--) {
      const zFar = (i + 1) / ROAD_SLICES;
      const zNear = i / ROAD_SLICES;

      const far = projectSlice(zFar);
      const near = projectSlice(zNear);

      const sliceH = Math.ceil(near.y - far.y) + 1;
      if (sliceH <= 0) continue;

      // World Z depth for consistent alternating road stripes
      const worldDepth = 1 / Math.max(0.05, 1 - zFar);
      const band = Math.floor(worldDepth * 2.2 + stripePhase) & 1;

      // Ground / Mementos terrain
      ctx.fillStyle = band ? '#180508' : '#24080d';
      ctx.fillRect(0, far.y, W, sliceH);

      // Red/White Rumble Curbs
      const farCurb = far.halfW * 1.13;
      const nearCurb = near.halfW * 1.13;
      ctx.fillStyle = band ? '#e50000' : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(far.centerX - farCurb, far.y);
      ctx.lineTo(far.centerX + farCurb, far.y);
      ctx.lineTo(near.centerX + nearCurb, near.y + 1);
      ctx.lineTo(near.centerX - nearCurb, near.y + 1);
      ctx.closePath();
      ctx.fill();

      // Asphalt surface
      ctx.fillStyle = band ? '#1f232c' : '#282d38';
      ctx.beginPath();
      ctx.moveTo(far.centerX - far.halfW, far.y);
      ctx.lineTo(far.centerX + far.halfW, far.y);
      ctx.lineTo(near.centerX + near.halfW, near.y + 1);
      ctx.lineTo(near.centerX - near.halfW, near.y + 1);
      ctx.closePath();
      ctx.fill();

      // Lane Dividers (3 dashed lines separating 4 lanes)
      if (band === 0) {
        const laneFracs = [-0.45, 0, 0.45];
        for (let l = 0; l < laneFracs.length; l++) {
          const f = laneFracs[l];
          const isCenter = f === 0;
          const lineWFar = Math.max(1, far.halfW * (isCenter ? 0.025 : 0.016));
          const lineWNear = Math.max(1.5, near.halfW * (isCenter ? 0.025 : 0.016));
          ctx.fillStyle = isCenter ? 'rgba(250, 204, 21, 0.85)' : 'rgba(255, 255, 255, 0.55)';
          ctx.beginPath();
          ctx.moveTo(far.centerX + far.halfW * f - lineWFar, far.y);
          ctx.lineTo(far.centerX + far.halfW * f + lineWFar, far.y);
          ctx.lineTo(near.centerX + near.halfW * f + lineWNear, near.y + 1);
          ctx.lineTo(near.centerX + near.halfW * f - lineWNear, near.y + 1);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // ==========================================
    // 3. ROADSIDE MEMENTOS NEON PILLARS
    // ==========================================
    const pillarSpacing = 1.6;
    const baseOffset = (stripePhase * 0.45) % pillarSpacing;
    for (let k = 8; k >= 1; k--) {
      const worldZ = k * pillarSpacing - baseOffset;
      if (worldZ <= 0.65) continue;
      const z = 1 - 1 / (worldZ * 0.55 + 0.5);
      if (z < 0.02 || z > 0.96) continue;

      const p = projectSlice(z);
      const pillarH = (bottomHalfRoad * 0.42) * p.persp;
      const pillarW = Math.max(2, bottomHalfRoad * 0.032 * p.persp);
      const sideOffset = p.halfW * 1.28;

      if (pillarH < 3) continue;

      for (const dir of [-1, 1]) {
        const px = p.centerX + dir * sideOffset;
        ctx.fillStyle = '#09090b';
        ctx.fillRect(px - pillarW / 2, p.y - pillarH, pillarW, pillarH);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(px - pillarW * 0.7, p.y - pillarH, pillarW * 1.4, Math.max(2, pillarH * 0.14));
      }
    }

    // ==========================================
    // 4. OBSTACLE CARS (Painter's Order: Far -> Near)
    // ==========================================
    const activeObstacles = eng.obstacles
      .filter((o) => o.active && o.z >= -0.05 && o.z <= 0.98)
      .sort((a, b) => b.z - a.z);

    for (const obs of activeObstacles) {
      const clampedZ = Math.max(0, Math.min(0.98, obs.z));
      const p = projectSlice(clampedZ);
      const obsX = p.centerX + obs.x * p.halfW;
      const carW = p.halfW * 0.44;
      const carH = carW * 0.62;

      if (carW < 4) continue;

      drawCar(ctx, obsX, p.y, carW, carH, {
        bodyColor: obs.type === 'enemy' ? '#be123c' : '#1d4ed8',
        darkColor: obs.type === 'enemy' ? '#4c0519' : '#1e3a8a',
        accentColor: obs.type === 'enemy' ? '#facc15' : '#93c5fd',
        isEnemy: obs.type === 'enemy',
      });
    }

    // ==========================================
    // 5. PLAYER CAR (Anchored cleanly near bottom)
    // ==========================================
    const playerZ = 0.08;
    const playerSlice = projectSlice(playerZ);
    const playerScreenX = playerSlice.centerX + eng.playerX * playerSlice.halfW;
    const playerCarW = playerSlice.halfW * 0.46;
    const playerCarH = playerCarW * 0.62;
    const carVibration =
      gameStateRef.current === 'playing' && isOffroad ? (Math.random() - 0.5) * 4 : 0;

    drawCar(ctx, playerScreenX, playerSlice.y, playerCarW, playerCarH, {
      bodyColor: '#e50000',
      darkColor: '#7f1d1d',
      accentColor: '#facc15',
      isPlayer: true,
      tilt: eng.steerTilt,
      nitro: isNitro,
      shakeY: carVibration,
      time: now,
    });

    // ==========================================
    // 6. NITRO SPEED LINES & HORIZON GLOW
    // ==========================================
    if (isNitro && eng.speed > 180) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2;
      const cx = W * 0.5;
      const cy = horizonY;
      for (let s = 0; s < 12; s++) {
        const angle = ((s / 12) * Math.PI * 2) + ((now * 0.002) % 1);
        const r1 = Math.min(W, H) * (0.28 + ((s * 17 + now * 0.05) % 20) * 0.01);
        const r2 = r1 + Math.min(W, H) * 0.18;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
        ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
        ctx.stroke();
      }
    }

    // Subtle red vignette on offroad
    if (isOffroad && gameStateRef.current === 'playing') {
      ctx.fillStyle = 'rgba(229, 0, 0, 0.14)';
      ctx.fillRect(0, 0, W, H);
    }
  }, []);

  // Main 60/120 FPS delta-time game loop
  const gameLoop = useCallback(
    function tick(now) {
      if (gameStateRef.current !== 'playing') return;

      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05) || 0.016;
      lastTimeRef.current = now;

      const eng = engineRef.current;
      const keys = keysRef.current;

      // 1. Road Curves & Hills
      eng.curve = Math.sin(eng.distance * 0.0028) * 0.72 + Math.cos(eng.distance * 0.0063) * 0.38;
      eng.hill = Math.sin(eng.distance * 0.004) * 0.65 + Math.cos(eng.distance * 0.0085) * 0.35;

      // 2. Steering (Keyboard / Buttons + Smooth Tilt)
      const steerSpeed = 1.65;
      let targetTilt = 0;
      if (keys.left) {
        eng.playerX -= steerSpeed * dt;
        targetTilt = -7;
      }
      if (keys.right) {
        eng.playerX += steerSpeed * dt;
        targetTilt = 7;
      }
      eng.steerTilt += (targetTilt - eng.steerTilt) * Math.min(1, dt * 14);

      // Gentle centrifugal pull on curves
      eng.playerX -= eng.curve * (eng.speed / 260) * 0.36 * dt;

      // Clamp road bounds
      const isOffroad = Math.abs(eng.playerX) > 0.96;
      if (eng.playerX < -1.12) eng.playerX = -1.12;
      if (eng.playerX > 1.12) eng.playerX = 1.12;

      // 3. Speed & Distance
      let targetSpeed = 135 + Math.min(eng.distance * 0.045, 130);
      if (keys.brake) targetSpeed = 65;
      else if (keys.nitro) targetSpeed += 95;
      if (isOffroad) targetSpeed = Math.min(targetSpeed, 65);

      eng.speed += (targetSpeed - eng.speed) * Math.min(1, dt * 3.8);
      eng.distance += (eng.speed / 3.6) * dt; // Realistic meters progression

      // 4. Spawn Obstacles (guarantees at least 1 lane stays passable)
      eng.spawnTimer -= dt;
      if (eng.spawnTimer <= 0) {
        const slot = eng.obstacles.find((o) => !o.active);
        if (slot) {
          // Find lanes not occupied near horizon (z > 0.65)
          const busyLanes = eng.obstacles
            .filter((o) => o.active && o.z > 0.65)
            .map((o) => o.x);

          // Never block more than 2 lanes simultaneously at the horizon
          if (busyLanes.length < 2) {
            const freeLanes = LANE_CENTERS.filter(
              (lane) => !busyLanes.some((bx) => Math.abs(bx - lane) < 0.25)
            );
            if (freeLanes.length > 0) {
              const chosenLane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
              slot.active = true;
              slot.x = chosenLane;
              slot.z = 0.98;
              slot.speed = 80 + Math.random() * 55;
              slot.type = Math.random() > 0.75 ? 'enemy' : 'traffic';
              slot.nearMissed = false;
            }
          }
        }
        // Dynamic spawn interval scales smoothly with speed
        const speedFactor = Math.max(0.32, 0.92 - eng.speed / 500);
        eng.spawnTimer = speedFactor * (0.75 + Math.random() * 0.55);
      }

      // 5. Move Obstacles & Check Collisions / Near Misses
      let collided = false;
      for (let i = 0; i < eng.obstacles.length; i++) {
        const obs = eng.obstacles[i];
        if (!obs.active) continue;

        const relSpeed = eng.speed - obs.speed;
        obs.z -= (relSpeed / 320) * dt;

        // Player sits at z = 0.08
        if (obs.z >= 0.03 && obs.z <= 0.14) {
          const dx = Math.abs(obs.x - eng.playerX);
          if (dx < 0.28) {
            collided = true;
          } else if (dx < 0.5 && !obs.nearMissed && eng.speed > 120) {
            obs.nearMissed = true;
            eng.distance += 25;
            eng.nearMissCount += 1;
            eng.nearMissTimer = 0.8;
          }
        }

        if (obs.z < -0.15 || obs.z > 1.2) {
          obs.active = false;
        }
      }

      if (eng.nearMissTimer > 0) {
        eng.nearMissTimer = Math.max(0, eng.nearMissTimer - dt);
        if (nearMissRef.current) {
          nearMissRef.current.style.opacity = eng.nearMissTimer > 0 ? '1' : '0';
        }
      }

      // 6. Update HUD DOM (only when integer changes — zero layout reflow!)
      const intDist = Math.floor(eng.distance);
      if (intDist !== eng.lastDisplayedScore) {
        eng.lastDisplayedScore = intDist;
        if (scoreTextRef.current) {
          scoreTextRef.current.textContent = intDist.toString().padStart(6, '0');
        }
      }

      const intSpeed = Math.floor(eng.speed);
      if (intSpeed !== eng.lastDisplayedSpeed) {
        eng.lastDisplayedSpeed = intSpeed;
        if (speedTextRef.current) {
          speedTextRef.current.textContent = `${intSpeed} KM/H`;
        }
        if (rpmBarRef.current) {
          const ratio = Math.min(1, eng.speed / 350);
          rpmBarRef.current.style.transform = `scaleX(${ratio})`;
          rpmBarRef.current.style.backgroundColor = ratio > 0.82 ? '#ef4444' : '#facc15';
        }
      }

      // 7. Render frame
      renderFrame(now);

      if (collided) {
        keysRef.current = { left: false, right: false, nitro: false, brake: false };
        dragRef.current.active = false;
        setFinalDistance(intDist);
        setBestDistance((prev) => {
          const next = Math.max(prev, intDist);
          try {
            localStorage.setItem('phantom_racing_best', String(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
        setGameState('gameover');
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    },
    [renderFrame]
  );

  // ResizeObserver keeps canvas razor-sharp on Desktop & Mobile rotation
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      sizeRef.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      renderFrame(performance.now());
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, [renderFrame]);

  // Start/Stop animation loop when gameState changes
  useEffect(() => {
    if (gameState === 'playing') {
      lastTimeRef.current = performance.now();
      rafRef.current = requestAnimationFrame(gameLoop);
    } else {
      renderFrame(performance.now());
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [gameState, gameLoop, renderFrame]);

  const startGame = useCallback(() => {
    const eng = engineRef.current;
    eng.distance = 0;
    eng.speed = 60;
    eng.playerX = 0;
    eng.steerTilt = 0;
    eng.curve = 0;
    eng.hill = 0;
    eng.spawnTimer = 0.6;
    eng.nearMissTimer = 0;
    eng.nearMissCount = 0;
    eng.lastDisplayedScore = -1;
    eng.lastDisplayedSpeed = -1;
    eng.obstacles.forEach((o) => {
      o.active = false;
    });

    keysRef.current = { left: false, right: false, nitro: false, brake: false };
    if (scoreTextRef.current) scoreTextRef.current.textContent = '000000';
    if (speedTextRef.current) speedTextRef.current.textContent = '60 KM/H';
    if (rpmBarRef.current) rpmBarRef.current.style.transform = 'scaleX(0.17)';
    if (nearMissRef.current) nearMissRef.current.style.opacity = '0';

    setGameState('playing');
  }, []);

  // Keyboard controls (WASD + Arrow Keys + Space to start/retry)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if ((e.code === 'Space' || e.code === 'Enter') && gameStateRef.current !== 'playing') {
        startGame();
        return;
      }
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') keysRef.current.nitro = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.brake = true;
    };

    const handleKeyUp = (e) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') keysRef.current.nitro = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.brake = false;
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [startGame]);

  // Smooth relative touch/mouse drag steering directly on the Canvas
  const handleCanvasPointerDown = (e) => {
    if (gameStateRef.current !== 'playing') return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startPlayerX: engineRef.current.playerX,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleCanvasPointerMove = (e) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const width = Math.max(200, sizeRef.current.width);
    const deltaNorm = ((e.clientX - dragRef.current.startX) / (width * 0.45));
    const nextX = Math.max(-1.08, Math.min(1.08, dragRef.current.startPlayerX + deltaNorm));
    engineRef.current.steerTilt = Math.max(-9, Math.min(9, (nextX - engineRef.current.playerX) * 65));
    engineRef.current.playerX = nextX;
  };

  const handleCanvasPointerUp = (e) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
    }
  };

  // Multi-touch safe control button binder
  const bindControl = (keyName) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.stopPropagation();
      keysRef.current[keyName] = true;
    },
    onPointerUp: (e) => {
      e.preventDefault();
      e.stopPropagation();
      keysRef.current[keyName] = false;
    },
    onPointerLeave: () => {
      keysRef.current[keyName] = false;
    },
    onPointerCancel: () => {
      keysRef.current[keyName] = false;
    },
  });

  return (
    <div className="w-full h-[calc(100dvh-4rem)] md:h-[calc(100dvh-6rem)] flex flex-col items-center px-2 sm:px-4 pb-2 sm:pb-4 overflow-hidden select-none touch-none">
      {/* Top Bar */}
      <div className="w-full max-w-4xl flex justify-between items-center py-2 shrink-0">
        <button
          onClick={onBack}
          className="bg-white text-black px-3 sm:px-4 py-1 text-xs sm:text-base font-black italic border-2 border-black transform -skew-x-12 shadow-[3px_3px_0_black] hover:bg-[#e50000] hover:text-white transition-colors cursor-pointer"
        >
          ◀ RETREAT
        </button>

        <div className="bg-white text-black font-black text-xs sm:text-lg px-3 py-0.5 border-2 border-black transform -skew-x-12 shadow-[3px_3px_0_#e50000]">
          MEMENTOS HIGHWAY
        </div>

        <div className="hidden sm:block text-xs font-black text-yellow-400 tracking-wider uppercase">
          BEST: {bestDistance}M
        </div>
      </div>

      {/* Main Game Cabinet — Auto-fits remaining viewport height */}
      <div className="w-full max-w-4xl flex-1 min-h-0 flex flex-col bg-black border-2 sm:border-4 border-white shadow-[6px_6px_0_#e50000] sm:shadow-[10px_10px_0_#e50000] overflow-hidden">
        {/* Hardware-Accelerated Pseudo-3D Canvas Area */}
        <div
          ref={containerRef}
          className="relative flex-1 min-h-0 w-full bg-[#090005] overflow-hidden touch-none"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
        >
          <canvas ref={canvasRef} className="block w-full h-full" />

          {/* Near Miss Pop-up */}
          <div
            ref={nearMissRef}
            className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none opacity-0 transition-opacity duration-150 bg-yellow-400 text-black font-black italic text-xs sm:text-base px-3 py-0.5 border-2 border-black -skew-x-12 shadow-[3px_3px_0_black]"
          >
            NEAR MISS! +25M
          </div>

          {/* Start Overlay */}
          {gameState === 'start' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-20 p-4 text-center">
              <p className="text-yellow-400 font-black text-xs sm:text-sm tracking-[0.25em] uppercase mb-1">
                PHANTOM ARCADE // 60FPS ENGINE
              </p>
              <p className="text-white font-black text-xl sm:text-4xl italic mb-4 drop-shadow-[3px_3px_0_#e50000]">
                DODGE SHADOW TRAFFIC
              </p>
              <p className="text-gray-300 text-xs sm:text-sm font-bold mb-5 max-w-sm">
                PC: WASD / Arrow Keys &bull; Mobile: Drag layar atau tombol kontrol di bawah
              </p>
              <button
                onClick={startGame}
                className="bg-[#e50000] text-white px-7 py-3 text-lg sm:text-2xl font-black italic border-4 border-black shadow-[5px_5px_0_white] hover:bg-white hover:text-black transition-colors transform -skew-x-6 cursor-pointer"
              >
                START ENGINE
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 p-4 text-center">
              <p className="text-[#e50000] font-black text-4xl sm:text-6xl italic mb-1 drop-shadow-[3px_3px_0_white]">
                CRASHED!
              </p>
              <p className="text-white font-black text-lg sm:text-2xl mb-1">
                DISTANCE: {finalDistance}M
              </p>
              <p className="text-yellow-400 font-bold text-xs sm:text-base mb-5">
                BEST RECORD: {bestDistance}M
              </p>
              <button
                onClick={startGame}
                className="bg-white text-black px-7 py-2.5 text-lg sm:text-2xl font-black italic border-4 border-black shadow-[5px_5px_0_#e50000] hover:bg-[#e50000] hover:text-white transition-colors transform -skew-x-6 cursor-pointer"
              >
                RETRY
              </button>
            </div>
          )}
        </div>

        {/* Compact Retro Dashboard HUD */}
        <div className="w-full h-14 sm:h-18 bg-[#111] border-t-4 border-black flex justify-between items-center px-3 sm:px-6 shrink-0">
          <div className="flex flex-col">
            <span className="text-gray-400 font-black text-[9px] sm:text-xs tracking-widest">DISTANCE (M)</span>
            <span ref={scoreTextRef} className="text-white font-black text-lg sm:text-2xl font-mono leading-tight">
              000000
            </span>
          </div>

          <div className="hidden md:flex items-center gap-4 text-[11px] font-black uppercase tracking-wider text-gray-400">
            <span>A/D / ◀▶ Steer</span>
            <span>S / ▼ Brake</span>
            <span className="text-orange-400">W / ▲ Nitro</span>
          </div>

          <div className="flex flex-col items-end">
            <span className="text-gray-400 font-black text-[9px] sm:text-xs tracking-widest">SPEED</span>
            <span ref={speedTextRef} className="text-yellow-400 font-black text-lg sm:text-2xl italic leading-tight">
              0 KM/H
            </span>
            <div className="w-24 sm:w-32 h-2 bg-gray-800 mt-0.5 border border-black overflow-hidden">
              <div
                ref={rpmBarRef}
                className="h-full w-full bg-yellow-400 origin-left"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </div>
        </div>

        {/* Dedicated Mobile Touch Controls (Never overlaps the road!) */}
        <div className="flex md:hidden items-center justify-between gap-2 bg-[#0a0a0a] border-t-2 border-zinc-800 px-3 py-2.5 shrink-0 touch-none">
          <div className="flex gap-2.5">
            <button
              type="button"
              {...bindControl('left')}
              className="w-16 h-14 bg-zinc-800 active:bg-white active:text-black text-white font-black text-2xl border-2 border-white/80 rounded-lg shadow-[3px_3px_0_#e50000] flex items-center justify-center touch-none"
            >
              ◀
            </button>
            <button
              type="button"
              {...bindControl('right')}
              className="w-16 h-14 bg-zinc-800 active:bg-white active:text-black text-white font-black text-2xl border-2 border-white/80 rounded-lg shadow-[3px_3px_0_#e50000] flex items-center justify-center touch-none"
            >
              ▶
            </button>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              {...bindControl('brake')}
              className="w-16 h-14 bg-zinc-700 active:bg-zinc-400 text-white font-black text-xs tracking-wider border-2 border-white/80 rounded-lg shadow-[3px_3px_0_black] flex items-center justify-center touch-none"
            >
              BRK
            </button>
            <button
              type="button"
              {...bindControl('nitro')}
              className="w-18 px-3 h-14 bg-gradient-to-b from-orange-500 to-red-600 active:scale-95 text-white font-black text-xs tracking-wider border-2 border-yellow-300 rounded-lg shadow-[3px_3px_0_#facc15] flex items-center justify-center touch-none"
            >
              NITRO
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

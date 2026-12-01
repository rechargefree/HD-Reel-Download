import { useEffect, useRef } from 'react';

interface Point {
  x: number;
  y: number;
}

interface BoltSegment {
  points: Point[];
  width: number;
  alphaScale: number;
}

interface LightningBolt {
  segments: BoltSegment[];
  life: number;
  maxLife: number;
  intensity: number;
  flickerSeed: number;
}

interface ElectricSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  drag: number;
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  speed: number;
}

export function triggerLightningSurge(x: number, y: number, power = 1.25) {
  window.dispatchEvent(
    new CustomEvent('lightning:surge', {
      detail: { x, y, power },
    })
  );
}

function buildJaggedPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  detail: number
): Point[] {
  let pts: Point[] = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];

  let currentDisplace = displace;
  for (let step = 0; step < detail; step++) {
    const next: Point[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const offset = (Math.random() - 0.5) * 2 * currentDisplace;
      next.push({ x: mx + nx * offset, y: my + ny * offset });
      next.push(b);
    }
    pts = next;
    currentDisplace *= 0.55;
  }

  return pts;
}

function createBranchingBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options?: {
    displace?: number;
    detail?: number;
    branchChance?: number;
    maxBranches?: number;
    width?: number;
    maxLife?: number;
    intensity?: number;
  }
): LightningBolt {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const displace = options?.displace ?? Math.min(58, Math.max(12, dist * 0.24));
  const detail = options?.detail ?? (dist > 220 ? 5 : 4);
  const branchChance = options?.branchChance ?? 0.65;
  const maxBranches = options?.maxBranches ?? 3;
  const width = options?.width ?? 1.8;
  const maxLife = options?.maxLife ?? 0.42;
  const intensity = options?.intensity ?? 1;

  const mainPath = buildJaggedPath(x1, y1, x2, y2, displace, detail);
  const segments: BoltSegment[] = [
    {
      points: mainPath,
      width,
      alphaScale: 1,
    },
  ];

  const baseAngle = Math.atan2(y2 - y1, x2 - x1);
  let createdBranches = 0;

  for (let i = 2; i < mainPath.length - 2 && createdBranches < maxBranches; i++) {
    if (Math.random() < branchChance / Math.max(1, mainPath.length * 0.22)) {
      const origin = mainPath[i];
      const angleSpread = (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.65);
      const branchLen = dist * (0.24 + Math.random() * 0.34);
      const bx = origin.x + Math.cos(baseAngle + angleSpread) * branchLen;
      const by = origin.y + Math.sin(baseAngle + angleSpread) * branchLen;

      const branchPts = buildJaggedPath(
        origin.x,
        origin.y,
        bx,
        by,
        Math.max(8, branchLen * 0.22),
        3
      );

      segments.push({
        points: branchPts,
        width: width * 0.58,
        alphaScale: 0.72,
      });

      // Occasional fine secondary fork
      if (Math.random() < 0.45 && branchPts.length > 4) {
        const subOrigin = branchPts[Math.floor(branchPts.length * 0.5)];
        const subAngle =
          baseAngle + angleSpread + (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.5);
        const subLen = branchLen * (0.35 + Math.random() * 0.3);
        const subPts = buildJaggedPath(
          subOrigin.x,
          subOrigin.y,
          subOrigin.x + Math.cos(subAngle) * subLen,
          subOrigin.y + Math.sin(subAngle) * subLen,
          Math.max(5, subLen * 0.2),
          2
        );
        segments.push({
          points: subPts,
          width: width * 0.36,
          alphaScale: 0.48,
        });
      }

      createdBranches++;
    }
  }

  return {
    segments,
    life: 0,
    maxLife,
    intensity,
    flickerSeed: Math.random() * Math.PI * 2,
  };
}

export function LightningCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const bolts: LightningBolt[] = [];
    const sparks: ElectricSpark[] = [];
    const rings: PulseRing[] = [];
    const motes: AmbientMote[] = [];

    const activePointers = new Map<number, { x: number; y: number }>();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    // Seed gentle ambient plasma motes drifting around the center band
    const initMotes = () => {
      motes.length = 0;
      const count = width < 640 ? 18 : 30;
      for (let i = 0; i < count; i++) {
        motes.push({
          x: width * (0.12 + Math.random() * 0.76),
          y: height * (0.2 + Math.random() * 0.6),
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 10,
          radius: 1 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 1.8,
        });
      }
    };
    initMotes();

    const spawnSparks = (x: number, y: number, count: number, speedMult = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (55 + Math.random() * 195) * speedMult;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.1 + Math.random() * 2.1,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.42,
          drag: 0.91 + Math.random() * 0.05,
        });
      }
      if (sparks.length > 260) {
        sparks.splice(0, sparks.length - 260);
      }
    };

    const spawnRadialBurst = (x: number, y: number, power = 1) => {
      const boltCount = Math.round((4 + Math.floor(Math.random() * 3)) * Math.min(power, 1.5));
      const baseOffset = Math.random() * Math.PI * 2;

      for (let i = 0; i < boltCount; i++) {
        const angle =
          baseOffset + (i / boltCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
        const len = (62 + Math.random() * 115) * power;
        const tx = x + Math.cos(angle) * len;
        const ty = y + Math.sin(angle) * len;

        bolts.push(
          createBranchingBolt(x, y, tx, ty, {
            displace: Math.min(34, len * 0.25),
            detail: 4,
            branchChance: 0.72,
            maxBranches: 2,
            width: 1.65 * Math.min(power, 1.3),
            maxLife: 0.34 + Math.random() * 0.24,
            intensity: 0.95 * Math.min(power, 1.25),
          })
        );
      }

      spawnSparks(x, y, Math.round(14 * power), power);

      rings.push({
        x,
        y,
        radius: 5,
        maxRadius: (58 + Math.random() * 38) * power,
        life: 0,
        maxLife: 0.44,
      });

      if (bolts.length > 65) {
        bolts.splice(0, bolts.length - 65);
      }
    };

    const spawnDragArc = (fromX: number, fromY: number, toX: number, toY: number) => {
      const dist = Math.hypot(toX - fromX, toY - fromY);
      if (dist < 6) return;

      // Connect drag segment with an electric plasma filament
      bolts.push(
        createBranchingBolt(fromX, fromY, toX, toY, {
          displace: Math.min(22, Math.max(7, dist * 0.32)),
          detail: 3,
          branchChance: 0.6,
          maxBranches: 2,
          width: 1.45,
          maxLife: 0.28 + Math.random() * 0.16,
          intensity: 0.88,
        })
      );

      // Radiate 1–2 short branching sparks from the exact interaction point
      const radiateCount = dist > 26 ? 2 : 1;
      for (let i = 0; i < radiateCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const len = 34 + Math.random() * 68;
        bolts.push(
          createBranchingBolt(
            toX,
            toY,
            toX + Math.cos(angle) * len,
            toY + Math.sin(angle) * len,
            {
              displace: len * 0.24,
              detail: 3,
              branchChance: 0.5,
              maxBranches: 1,
              width: 1.2,
              maxLife: 0.25 + Math.random() * 0.18,
              intensity: 0.78,
            }
          )
        );
      }

      spawnSparks(toX, toY, 5, 0.75);

      if (bolts.length > 65) {
        bolts.splice(0, bolts.length - 65);
      }
    };

    // Subtle glowing light-blue plasma arcs & streaks gently flashing across the center
    const spawnAmbientCenterArc = () => {
      const centerY = height * (0.34 + Math.random() * 0.32);
      const span = width * (0.48 + Math.random() * 0.42);
      const startX = width * 0.5 - span * 0.5 + (Math.random() - 0.5) * width * 0.14;
      const endX = startX + span;
      const tilt = (Math.random() - 0.5) * Math.min(180, height * 0.24);
      const startY = centerY - tilt * 0.5;
      const endY = centerY + tilt * 0.5;

      bolts.push(
        createBranchingBolt(startX, startY, endX, endY, {
          displace: Math.min(68, Math.max(28, span * 0.14)),
          detail: 5,
          branchChance: 0.58,
          maxBranches: 4,
          width: 1.55,
          maxLife: 0.55 + Math.random() * 0.42,
          intensity: 0.62 + Math.random() * 0.22,
        })
      );

      // Gentle plasma dust along the arc center
      spawnSparks(
        (startX + endX) * 0.5 + (Math.random() - 0.5) * 90,
        (startY + endY) * 0.5 + (Math.random() - 0.5) * 40,
        5,
        0.45
      );
    };

    // Trigger one gentle welcome ambient arc right away
    spawnAmbientCenterArc();

    let lastAmbientTime = performance.now();
    let nextAmbientDelay = 950 + Math.random() * 1300;
    let lastHoverSparkTime = 0;

    const handlePointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      spawnRadialBurst(e.clientX, e.clientY, 1);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const prev = activePointers.get(e.pointerId);
      if (prev) {
        const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
        if (dist >= 14) {
          spawnDragArc(prev.x, prev.y, e.clientX, e.clientY);
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        return;
      }

      // Subtle micro-electric spark response when gliding mouse swiftly over the open backdrop
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        const now = performance.now();
        if (now - lastHoverSparkTime > 95) {
          const target = e.target as HTMLElement | null;
          const insideCard = target?.closest('[data-glass-card="true"]');
          if (!insideCard) {
            lastHoverSparkTime = now;
            spawnSparks(e.clientX, e.clientY, 2, 0.35);
            if (Math.random() < 0.35) {
              const angle = Math.random() * Math.PI * 2;
              const len = 24 + Math.random() * 34;
              bolts.push(
                createBranchingBolt(
                  e.clientX,
                  e.clientY,
                  e.clientX + Math.cos(angle) * len,
                  e.clientY + Math.sin(angle) * len,
                  {
                    displace: 10,
                    detail: 3,
                    branchChance: 0.35,
                    maxBranches: 1,
                    width: 1.0,
                    maxLife: 0.22,
                    intensity: 0.45,
                  }
                )
              );
            }
          }
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
    };

    const handleCustomSurge = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number; power?: number }>).detail;
      if (detail) {
        spawnRadialBurst(detail.x, detail.y, detail.power ?? 1.25);
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    window.addEventListener('lightning:surge', handleCustomSurge);

    let animId = 0;
    let lastFrame = performance.now();

    const drawStrokePath = (points: Point[]) => {
      if (points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;

      ctx.clearRect(0, 0, width, height);

      // Ambient periodic center lightning streaks
      if (now - lastAmbientTime >= nextAmbientDelay) {
        lastAmbientTime = now;
        nextAmbientDelay = 1150 + Math.random() * 1950;
        spawnAmbientCenterArc();
        if (Math.random() < 0.35) {
          setTimeout(() => spawnAmbientCenterArc(), 120 + Math.random() * 160);
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Subtle ambient electric plasma pulse & drifting charged motes in center
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.0014);
      const centerGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        10,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.36
      );
      centerGrad.addColorStop(0, `rgba(56, 189, 248, ${0.065 + pulse * 0.035})`);
      centerGrad.addColorStop(0.55, `rgba(14, 165, 233, ${0.02 + pulse * 0.015})`);
      centerGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = centerGrad;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.phase += m.speed * dt;

        if (m.x < width * 0.04) m.x = width * 0.96;
        if (m.x > width * 0.96) m.x = width * 0.04;
        if (m.y < height * 0.1) m.y = height * 0.9;
        if (m.y > height * 0.9) m.y = height * 0.1;

        const moteAlpha = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(m.phase));
        const mg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.radius * 5.5);
        mg.addColorStop(0, `rgba(186, 230, 253, ${moteAlpha})`);
        mg.addColorStop(0.45, `rgba(56, 189, 248, ${moteAlpha * 0.45})`);
        mg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius * 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Expanding electric pulse rings on tap/click
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life += dt;
        if (r.life >= r.maxLife) {
          rings.splice(i, 1);
          continue;
        }
        const t = r.life / r.maxLife;
        const easeOut = 1 - Math.pow(1 - t, 3);
        const radius = r.radius + (r.maxRadius - r.radius) * easeOut;
        const alpha = (1 - t) * (1 - t) * 0.5;

        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
        ctx.lineWidth = 2.4 * (1 - t * 0.65);
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.35})`;
        ctx.lineWidth = 7 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Multi-pass glowing lightning bolts & branching plasma arcs
      for (let i = bolts.length - 1; i >= 0; i--) {
        const bolt = bolts[i];
        bolt.life += dt;
        if (bolt.life >= bolt.maxLife) {
          bolts.splice(i, 1);
          continue;
        }

        const progress = bolt.life / bolt.maxLife;
        // Quick attack, silky smooth exponential fade-out with subtle electric shimmer
        const attack = Math.min(1, progress / 0.12);
        const decay = Math.pow(1 - progress, 1.85);
        const flicker = 0.84 + 0.16 * Math.sin(now * 0.055 + bolt.flickerSeed);
        const baseAlpha = attack * decay * flicker * bolt.intensity;

        for (let s = 0; s < bolt.segments.length; s++) {
          const seg = bolt.segments[s];
          const a = baseAlpha * seg.alphaScale;
          if (a <= 0.01) continue;

          // Outer wide electric blue aura
          ctx.strokeStyle = `rgba(14, 165, 233, ${a * 0.24})`;
          ctx.lineWidth = seg.width * 7.5;
          drawStrokePath(seg.points);

          // Mid luminous light-blue plasma glow
          ctx.strokeStyle = `rgba(56, 189, 248, ${a * 0.52})`;
          ctx.lineWidth = seg.width * 3.4;
          drawStrokePath(seg.points);

          // Bright sky-blue inner body
          ctx.strokeStyle = `rgba(125, 211, 252, ${a * 0.85})`;
          ctx.lineWidth = seg.width * 1.65;
          drawStrokePath(seg.points);

          // Hot ice-white filament core
          ctx.strokeStyle = `rgba(240, 249, 255, ${a})`;
          ctx.lineWidth = Math.max(0.7, seg.width * 0.72);
          drawStrokePath(seg.points);
        }
      }

      // 4. Dynamic glowing light-blue electric sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }

        const prevX = sp.x;
        const prevY = sp.y;
        sp.vx *= Math.pow(sp.drag, dt * 60);
        sp.vy *= Math.pow(sp.drag, dt * 60);
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;

        const t = sp.life / sp.maxLife;
        const alpha = Math.pow(1 - t, 1.6);

        // Spark streak tail
        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.78})`;
        ctx.lineWidth = sp.size * (1 - t * 0.45);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();

        // Spark glowing head
        const glowR = sp.size * 3.6;
        const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, glowR);
        sg.addColorStop(0, `rgba(240, 249, 255, ${alpha})`);
        sg.addColorStop(0.4, `rgba(56, 189, 248, ${alpha * 0.65})`);
        sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('lightning:surge', handleCustomSurge);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 h-full w-full pointer-events-none select-none"
    />
  );
}

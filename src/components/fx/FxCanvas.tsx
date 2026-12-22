'use client';

import { useEffect, useRef } from 'react';
import { onFx, type FxBurst, type FxKind } from './fx';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  gravity: number; drag: number;
  rotation: number; spin: number; sway: number;
  size: number; life: number; age: number;
  color: string; kind: FxKind;
}

const PALETTE: Record<FxKind, string[]> = {
  confetti: ['#F0387B', '#FFB703', '#22C1C3', '#7C5CFF', '#4ADE80', '#FF7A45'],
  stars: ['#FFD23F', '#FFB703', '#FFF3B0', '#FFE066'],
  petals: ['#F9A8D4', '#F472B6', '#C4B5FD', '#FBCFE8'],
  splash: ['#7DD3FC', '#38BDF8', '#E0F7FF', '#0EA5E9'],
  bubbles: ['#BAE6FD', '#A7F3D0', '#DDD6FE'],
  dust: ['#E7C08A', '#D6A56A', '#F3DDB8'],
  hearts: ['#FB7185', '#F43F5E', '#FDA4AF'],
  leaves: ['#4ADE80', '#22C55E', '#A3E635', '#16A34A'],
  smoke: ['#FFFFFF', '#E5E7EB', '#F3F4F6'],
  sparks: ['#FFF7AE', '#FDBA74', '#FB923C', '#FDE047'],
};

const MOTION: Record<FxKind, { speed: number; gravity: number; drag: number; life: number; size: [number, number]; lift: number }> = {
  confetti: { speed: 620, gravity: 620, drag: 1.7, life: 2.4, size: [7, 14], lift: 420 },
  stars: { speed: 360, gravity: 300, drag: 1.8, life: 1.1, size: [8, 18], lift: 120 },
  petals: { speed: 260, gravity: 150, drag: 1.9, life: 1.9, size: [9, 17], lift: 170 },
  splash: { speed: 380, gravity: 980, drag: 0.7, life: 0.95, size: [4, 11], lift: 330 },
  bubbles: { speed: 130, gravity: -150, drag: 1.1, life: 1.6, size: [6, 18], lift: 40 },
  dust: { speed: 230, gravity: 110, drag: 2.6, life: 0.95, size: [8, 22], lift: 30 },
  hearts: { speed: 220, gravity: -50, drag: 1.7, life: 1.4, size: [10, 20], lift: 90 },
  leaves: { speed: 300, gravity: 260, drag: 1.6, life: 1.5, size: [9, 17], lift: 210 },
  smoke: { speed: 110, gravity: -90, drag: 1.9, life: 1.2, size: [14, 34], lift: 60 },
  sparks: { speed: 480, gravity: 380, drag: 2.2, life: 0.75, size: [3, 7], lift: 60 },
};

function star(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 ? r * 0.46 : r;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, p: Particle) {
  const t = p.age / p.life;
  ctx.save();
  ctx.globalAlpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.fillStyle = p.color;
  const s = p.size;
  switch (p.kind) {
    case 'confetti':
      ctx.scale(Math.cos(p.age * 9 + p.sway), 1);
      ctx.fillRect(-s / 2, -s / 3.2, s, s / 1.6);
      break;
    case 'stars':
      star(ctx, s * (t < 0.2 ? t / 0.2 : 1));
      break;
    case 'petals':
    case 'leaves':
      ctx.scale(1, 0.55 + 0.35 * Math.cos(p.age * 6 + p.sway));
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(0, -s * 0.95, s, 0);
      ctx.quadraticCurveTo(0, s * 0.95, -s, 0);
      ctx.fill();
      break;
    case 'hearts':
      ctx.rotate(-p.rotation);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.8);
      ctx.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.6, -s, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.6, -s, s * 1.3, -s * 0.1, 0, s * 0.8);
      ctx.fill();
      break;
    case 'bubbles':
      ctx.globalAlpha *= 0.85;
      ctx.lineWidth = 2;
      ctx.strokeStyle = p.color;
      ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(-s * 0.35, -s * 0.35, s * 0.22, 0, Math.PI * 2); ctx.fill();
      break;
    case 'dust':
    case 'smoke': {
      ctx.globalAlpha *= 0.55 * (1 - t);
      ctx.beginPath(); ctx.arc(0, 0, s * (0.6 + t * 1.1), 0, Math.PI * 2); ctx.fill();
      break;
    }
    default:
      ctx.beginPath(); ctx.arc(0, 0, s * (1 - t * 0.4), 0, Math.PI * 2); ctx.fill();
      if (p.kind === 'splash') {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.3, s * 0.28, 0, Math.PI * 2); ctx.fill();
      }
  }
  ctx.restore();
}

/** One shared canvas for every particle in the app. It only runs while busy. */
export default function FxCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let particles: Particle[] = [];
    let frame = 0;
    let last = 0;
    let ratio = 1;

    const resize = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles = particles.filter((p) => {
        p.age += dt;
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt + Math.sin(p.age * 4 + p.sway) * 18 * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;
        return p.age < p.life && p.y < window.innerHeight + 60;
      });
      particles.forEach((p) => draw(ctx, p));
      frame = particles.length ? requestAnimationFrame(tick) : 0;
      if (!frame) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };

    const spawn = ({ kind, x, y, count = 18, power = 1 }: FxBurst) => {
      const motion = MOTION[kind];
      const colors = PALETTE[kind];
      const total = calm.matches ? Math.ceil(count / 5) : count;
      for (let i = 0; i < total; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = motion.speed * power * (0.35 + Math.random() * 0.65);
        particles.push({
          kind, x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - motion.lift * power,
          gravity: motion.gravity,
          drag: motion.drag,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 9,
          sway: Math.random() * Math.PI * 2,
          size: motion.size[0] + Math.random() * (motion.size[1] - motion.size[0]),
          life: motion.life * (0.75 + Math.random() * 0.5),
          age: 0,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
      if (particles.length > 420) particles = particles.slice(-420);
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const off = onFx(spawn);
    return () => {
      off();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] h-full w-full" />;
}

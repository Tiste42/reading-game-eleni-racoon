'use client';

import { useEffect, useRef, useState } from 'react';
import { burst } from '@/components/fx/fx';

const COLS = 14;
const ROWS = 6;

/** Sand over the old stone. Rub it off with a finger to uncover what is written. */
export default function SandCover({ onClear }: { onClear: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef(new Set<number>());
  const last = useRef<{ x: number; y: number } | null>(null);
  const finished = useRef(false);
  const clearRef = useRef(onClear);
  clearRef.current = onClear;
  const [gone, setGone] = useState(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setGone(true);
    clearRef.current();
  };

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext('2d');
    if (!node || !context) return;
    const { width, height } = node.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    node.width = width * scale;
    node.height = height * scale;
    context.scale(scale, scale);
    const sand = context.createLinearGradient(0, 0, 0, height);
    sand.addColorStop(0, '#F3D08E');
    sand.addColorStop(1, '#DDA95A');
    context.fillStyle = sand;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 420; i += 1) {
      context.fillStyle = i % 2 ? 'rgba(255,244,210,0.55)' : 'rgba(150,98,40,0.28)';
      context.beginPath();
      context.arc(Math.random() * width, Math.random() * height, 0.8 + Math.random() * 1.6, 0, 7);
      context.fill();
    }
    context.strokeStyle = 'rgba(170,112,48,0.35)';
    context.lineWidth = 3;
    for (let y = 22; y < height; y += 30) {
      context.beginPath();
      for (let x = 0; x <= width; x += 12) context.lineTo(x, y + Math.sin(x / 30 + y) * 6);
      context.stroke();
    }
    // Little fingers get tired: the wind finishes the job.
    const wind = setTimeout(finish, 9000);
    return () => clearTimeout(wind);
  }, []);

  const rub = (clientX: number, clientY: number) => {
    const node = canvas.current;
    const context = node?.getContext('2d');
    if (!node || !context || finished.current) return;
    const box = node.getBoundingClientRect();
    const x = clientX - box.left;
    const y = clientY - box.top;
    context.globalCompositeOperation = 'destination-out';
    context.lineCap = 'round';
    context.lineWidth = Math.max(54, box.height * 0.42);
    context.beginPath();
    context.moveTo(last.current?.x ?? x, last.current?.y ?? y);
    context.lineTo(x + 0.1, y);
    context.stroke();
    last.current = { x, y };
    const reach = 1;
    const col = Math.floor((x / box.width) * COLS);
    const row = Math.floor((y / box.height) * ROWS);
    for (let c = col - reach; c <= col + reach; c += 1) {
      for (let r = row - reach; r <= row + reach; r += 1) {
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) cells.current.add(r * COLS + c);
      }
    }
    if (Math.random() < 0.3) burst({ kind: 'dust', x: clientX, y: clientY, count: 3, power: 0.5 });
    if (cells.current.size > COLS * ROWS * 0.62) finish();
  };

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label="Sand. Rub it away."
      className={`absolute inset-0 z-10 h-full w-full cursor-grab touch-none rounded-[0.95rem] transition-opacity duration-500 ${gone ? 'pointer-events-none opacity-0' : ''}`}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); last.current = null; rub(event.clientX, event.clientY); }}
      onPointerMove={(event) => { if (last.current && (event.buttons || event.pointerType === 'touch')) rub(event.clientX, event.clientY); }}
      onPointerUp={() => { last.current = null; }}
      onPointerCancel={() => { last.current = null; }}
    />
  );
}

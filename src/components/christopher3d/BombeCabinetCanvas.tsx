import { useEffect, useRef } from 'react';
import { indexToChar } from '../../crypto/constants';
import { stepRotors } from '../../crypto/enigma';
import type { PositionTriple, RotorTriple } from '../../crypto/types';

interface BombeCabinetCanvasProps {
  positions: PositionTriple;
  rotorOrder: RotorTriple;
  isRunning: boolean;
  isStopHit: boolean;
  testedCount: number;
  yaw: number;
  pitch: number;
  onOrbit: (nextYaw: number, nextPitch: number) => void;
}

export function BombeCabinetCanvas({
  positions,
  rotorOrder,
  isRunning,
  isStopHit,
  testedCount,
  yaw,
  pitch,
  onOrbit,
}: BombeCabinetCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spinAngle = (testedCount * 0.14) % (Math.PI * 2);

    const project3D = (x: number, y: number, z: number) => {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosX = Math.cos(pitch);
      const sinX = Math.sin(pitch);

      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      const fov = 760;
      const dist = 620;
      const scale = fov / (fov + z2 + dist);

      return {
        x: canvas.width / 2 + x1 * scale,
        y: canvas.height / 2 + y2 * scale,
        z: z2,
        scale,
      };
    };

    const drawPolygon3D = (
      pts: [number, number, number][],
      fill: string,
      stroke: string,
      lineWidth = 1,
    ) => {
      const projected = pts.map(([px, py, pz]) => project3D(px, py, pz));
      const first = projected[0];
      if (!first) return;
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < projected.length; i++) {
        const pt = projected[i];
        if (pt) ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    const drawDrum3D = (
      cx: number,
      cy: number,
      cz: number,
      radius: number,
      depth: number,
      letter: string,
      ringColor: string,
      highlighted: boolean,
    ) => {
      const steps = 16;
      const frontPts: ReturnType<typeof project3D>[] = [];
      const backPts: ReturnType<typeof project3D>[] = [];

      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2 + spinAngle;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        frontPts.push(project3D(px, py, cz + depth));
        backPts.push(project3D(px, py, cz));
      }

      for (let i = 0; i < steps; i++) {
        const next = (i + 1) % steps;
        const fCur = frontPts[i];
        const bCur = backPts[i];
        const fNext = frontPts[next];
        const bNext = backPts[next];
        if (!fCur || !bCur || !fNext || !bNext) continue;

        const avgZ = (fCur.z + bCur.z) / 2;
        if (avgZ < 120) {
          ctx.beginPath();
          ctx.moveTo(bCur.x, bCur.y);
          ctx.lineTo(bNext.x, bNext.y);
          ctx.lineTo(fNext.x, fNext.y);
          ctx.lineTo(fCur.x, fCur.y);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? ringColor : '#273517';
          ctx.fill();
          ctx.strokeStyle = '#1B1C18';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }

      const firstFront = frontPts[0];
      if (!firstFront) return;
      ctx.beginPath();
      ctx.moveTo(firstFront.x, firstFront.y);
      for (let i = 1; i < steps; i++) {
        const pt = frontPts[i];
        if (pt) ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.fillStyle = highlighted ? '#FEBA54' : '#F5F3ED';
      ctx.fill();
      ctx.strokeStyle = highlighted ? '#825500' : '#C18523';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const center = project3D(cx, cy, cz + depth + 1);
      ctx.beginPath();
      ctx.arc(center.x, center.y, radius * center.scale * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#C18523';
      ctx.fill();

      ctx.fillStyle = highlighted ? '#291800' : '#1B1C18';
      ctx.font = `bold ${Math.round(22 * center.scale)}px "Courier Prime", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, center.x, center.y + 1);
    };

    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#1B1C18');
    grad.addColorStop(1, '#30312D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(197, 200, 188, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = -400; gx <= 400; gx += 80) {
      const p1 = project3D(gx, 220, -250);
      const p2 = project3D(gx, 220, 250);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    const W = 280;
    const H = 190;
    const D = 85;

    if (yaw < 0) {
      drawPolygon3D(
        [
          [W, -H, -D],
          [W, -H, D],
          [W, H, D],
          [W, H, -D],
        ],
        '#273517',
        '#75786E',
        1.5,
      );
    } else {
      drawPolygon3D(
        [
          [-W, -H, -D],
          [-W, -H, D],
          [-W, H, D],
          [-W, H, -D],
        ],
        '#273517',
        '#75786E',
        1.5,
      );
    }

    if (pitch > 0) {
      drawPolygon3D(
        [
          [-W, -H, -D],
          [W, -H, -D],
          [W, -H, D],
          [-W, -H, D],
        ],
        '#3F4E2E',
        '#75786E',
        1.5,
      );
    }

    drawPolygon3D(
      [
        [-W, -H, D],
        [W, -H, D],
        [W, H, D],
        [-W, H, D],
      ],
      '#30312D',
      '#C18523',
      2,
    );

    drawPolygon3D(
      [
        [-115, -H + 10, D + 2],
        [115, -H + 10, D + 2],
        [115, -H + 34, D + 2],
        [-115, -H + 34, D + 2],
      ],
      '#C18523',
      '#FEBA54',
      1,
    );
    const platePos = project3D(0, -H + 22, D + 3);
    ctx.fillStyle = '#291800';
    ctx.font = `bold ${Math.round(13 * platePos.scale)}px "Courier Prime", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`CHRISTOPHER · ${rotorOrder.join('-')}`, platePos.x, platePos.y);

    const ringColors = ['#93000A', '#3F4E2E', '#825500'] as const;
    const colX = [-195, -65, 65, 195] as const;
    const rowY = [-85, 5, 95] as const;

    let bankPos: PositionTriple = [...positions] as PositionTriple;
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 3; row++) {
        const letter = indexToChar(bankPos[row] as number);
        drawDrum3D(
          colX[col] as number,
          rowY[row] as number,
          D,
          34,
          24,
          letter,
          ringColors[row] as string,
          isStopHit,
        );
      }
      bankPos = stepRotors(bankPos, rotorOrder);
    }

    for (let i = 0; i < 6; i++) {
      const lx = -175 + i * 70;
      const lp = project3D(lx, H - 28, D + 4);
      const lit = isStopHit || (isRunning && i === Math.floor(testedCount / 40) % 6);
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, 9 * lp.scale, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#FEBA54' : '#45483F';
      ctx.fill();
      ctx.strokeStyle = '#C18523';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [isRunning, isStopHit, pitch, positions, rotorOrder, testedCount, yaw]);

  return (
    <div className="relative w-full rounded-lg overflow-hidden border border-outline bg-inverse-surface">
      <canvas
        ref={canvasRef}
        width={840}
        height={520}
        onPointerDown={(e) => {
          dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          const dy = e.clientY - dragRef.current.lastY;
          const nextYaw = Math.max(-0.85, Math.min(0.85, yaw + dx * 0.008));
          const nextPitch = Math.max(-0.45, Math.min(0.55, pitch + dy * 0.008));
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          onOrbit(nextYaw, nextPitch);
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        className="w-full h-auto block cursor-grab active:cursor-grabbing"
      />
    </div>
  );
}

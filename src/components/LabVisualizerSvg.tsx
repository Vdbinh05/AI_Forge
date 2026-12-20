'use client';

import { memo, useId } from 'react';

export type LabVisualData =
  | {
      kind: 'vector';
      ax: number;
      ay: number;
      bx: number;
      by: number;
      sum: [number, number];
      cosine: number;
    }
  | {
      kind: 'matrix';
      rowsA: number;
      colsA: number;
      rowsB: number;
      colsB: number;
      valid: boolean;
      result: number[][] | null;
    }
  | {
      kind: 'regression';
      predictions: Array<{ x: number; yTrue: number; yPred: number }>;
      w: number;
      b: number;
      mse: number;
    }
  | {
      kind: 'gd';
      trace: Array<{ step: number; x: number; loss: number }>;
      targetX: number;
      diverged: boolean;
      oscillating?: boolean;
    }
  | {
      kind: 'boundary';
      evaluated: Array<{ x1: number; x2: number; label: 0 | 1; correct: boolean }>;
      w1: number;
      w2: number;
      bias: number;
    }
  | {
      kind: 'poly';
      trainPoints: Array<{ x: number; y: number }>;
      valPoints: Array<{ x: number; y: number }>;
      curvePoints: Array<{ x: number; y: number }>;
      trainMse: number;
      valMse: number;
    }
  | {
      kind: 'nn';
      x1: number;
      x2: number;
      h1: number;
      h2: number;
      prob: number;
      bceLoss: number;
    }
  | {
      kind: 'rgb';
      r: number;
      g: number;
      b: number;
      scaled: number[];
      normalized: number[];
    }
  | {
      kind: 'conv2d';
      image: number[][];
      output: number[][];
      padding: number;
      stride: number;
    }
  | {
      kind: 'pooling';
      input: number[][];
      output: number[][];
      mode: 'max' | 'avg';
    }
  | {
      kind: 'confusion';
      tp: number;
      fp: number;
      tn: number;
      fn: number;
      precision: number;
      recall: number;
      f1: number;
    }
  | {
      kind: 'vecsearch';
      query: [number, number];
      items: Array<{ id: string; labelVi: string; vec2d: [number, number]; similarity: number; isTopK: boolean }>;
    }
  | {
      kind: 'attention';
      weights: number[][];
      keyLabels: string[];
      queryLabels: string[];
    }
  | {
      kind: 'rag';
      totalWords: number;
      spans: Array<{ start: number; end: number }>;
      overlap: number;
    }
  | {
      kind: 'iou';
      gt: number[][];
      pred: number[][];
      iou: number;
      dice: number;
    };

// Theme-aware WCAG 2.1 AA (>= 5.7:1) Technical Drafting Ink CSS Variables
const INK_TERRACOTTA = 'var(--chart-terracotta)';
const INK_SLATE_BLUE = 'var(--chart-slate-blue)';
const INK_SAGE = 'var(--chart-sage)';
const INK_OCHRE = 'var(--chart-ochre)';
const INK_CRIMSON = 'var(--chart-crimson)';

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function LabVisualizerSvgInner({ data }: { data: LabVisualData }) {
  const rawUid = useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  switch (data.kind) {
    case 'vector': {
      const originX = 160;
      const originY = 112;
      const maxAbsCoord = Math.max(
        5,
        Math.abs(data.ax),
        Math.abs(data.ay),
        Math.abs(data.bx),
        Math.abs(data.by),
        Math.abs(data.sum[0]),
        Math.abs(data.sum[1]),
      );
      const scale = Math.min(14, 78 / maxAbsCoord);
      const ax2 = originX + data.ax * scale;
      const ay2 = originY - data.ay * scale;
      const bx2 = originX + data.bx * scale;
      const by2 = originY - data.by * scale;
      const sx2 = originX + data.sum[0] * scale;
      const sy2 = originY - data.sum[1] * scale;
      const hasA = data.ax !== 0 || data.ay !== 0;
      const hasB = data.bx !== 0 || data.by !== 0;
      const hasS = data.sum[0] !== 0 || data.sum[1] !== 0;
      return (
        <svg viewBox="0 0 320 220" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Biểu đồ Vector 2D">
          <defs>
            <marker id={`arrow-a-${safeUid}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={INK_TERRACOTTA} />
            </marker>
            <marker id={`arrow-b-${safeUid}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={INK_SLATE_BLUE} />
            </marker>
            <marker id={`arrow-s-${safeUid}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={INK_SAGE} />
            </marker>
          </defs>
          <line x1="20" y1={originY} x2="300" y2={originY} stroke="var(--border-strong)" strokeWidth="1" />
          <line x1={originX} y1="18" x2={originX} y2="206" stroke="var(--border-strong)" strokeWidth="1" />
          {hasA && (
            <line x1={originX} y1={originY} x2={ax2} y2={ay2} stroke={INK_TERRACOTTA} strokeWidth="2.5" markerEnd={`url(#arrow-a-${safeUid})`} />
          )}
          {hasB && (
            <line x1={originX} y1={originY} x2={bx2} y2={by2} stroke={INK_SLATE_BLUE} strokeWidth="2.5" markerEnd={`url(#arrow-b-${safeUid})`} />
          )}
          {hasS && (
            <line x1={originX} y1={originY} x2={sx2} y2={sy2} stroke={INK_SAGE} strokeWidth="2" strokeDasharray="4 3" markerEnd={`url(#arrow-s-${safeUid})`} />
          )}
          <text x={clampNum(ax2 + 4, 10, 252)} y={clampNum(ay2 - 4, 24, 206)} fontSize="10.5" fill={INK_TERRACOTTA} fontFamily="monospace">A({data.ax},{data.ay})</text>
          <text x={clampNum(bx2 + 4, 10, 252)} y={clampNum(by2 + 12, 24, 210)} fontSize="10.5" fill={INK_SLATE_BLUE} fontFamily="monospace">B({data.bx},{data.by})</text>
          <text x={clampNum(sx2 + 4, 10, 232)} y={clampNum(sy2 - 5, 24, 210)} fontSize="10" fill={INK_SAGE} fontFamily="monospace">A+B({data.sum[0]},{data.sum[1]})</text>
          <text x="12" y="18" fontSize="11" fill="var(--text-secondary)" fontFamily="monospace">cos={data.cosine.toFixed(3)}</text>
        </svg>
      );
    }

    case 'matrix': {
      return (
        <svg viewBox="0 0 360 150" className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Biểu đồ kiểm tra kích thước nhân ma trận">
          <rect x="20" y="35" width={data.colsA * 22} height={data.rowsA * 26} rx="4" fill="var(--accent-soft)" stroke={INK_TERRACOTTA} strokeWidth="2" />
          <text x="20" y="25" fontSize="11" fill="var(--text-primary)" fontFamily="monospace">A ({data.rowsA}x{data.colsA})</text>
          <text x="120" y="70" fontSize="16" fill="var(--text-primary)" fontFamily="monospace">@</text>
          <rect x="145" y="25" width={data.colsB * 24} height={data.rowsB * 26} rx="4" fill="rgba(122, 182, 232, 0.14)" stroke={INK_SLATE_BLUE} strokeWidth="2" />
          <text x="145" y="18" fontSize="11" fill="var(--text-primary)" fontFamily="monospace">B ({data.rowsB}x{data.colsB})</text>
          <text x="210" y="70" fontSize="16" fill={data.valid ? 'var(--success)' : 'var(--danger)'} fontFamily="monospace">
            {data.valid ? '=' : '!='}
          </text>
          {data.valid && data.result ? (
            <g>
              <rect x="240" y="35" width={data.colsB * 44} height={data.rowsA * 28} rx="4" fill="var(--success-soft)" stroke="var(--success)" strokeWidth="2" />
              <text x="240" y="25" fontSize="11" fill="var(--success)" fontFamily="monospace">C ({data.rowsA}x{data.colsB})</text>
              {data.result.map((row, r) =>
                row.map((val, c) => (
                  <text key={`${r}-${c}`} x={252 + c * 42} y={54 + r * 26} fontSize="11" fill="var(--text-primary)" fontFamily="monospace">
                    {val}
                  </text>
                )),
              )}
            </g>
          ) : (
            <text x="235" y="70" fontSize="12" fill="var(--danger)" fontFamily="monospace">
              Shape {data.colsA} != {data.rowsB}
            </text>
          )}
        </svg>
      );
    }

    case 'regression': {
      const mapX = (x: number) => 35 + x * 62;
      const mapY = (y: number) => 175 - y * 13.5;
      const x1 = 0.2;
      const x2 = 4.6;
      const y1 = data.w * x1 + data.b;
      const y2 = data.w * x2 + data.b;
      const clipId = `reg-clip-${safeUid}`;
      return (
        <svg viewBox="0 0 340 200" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Đồ thị hồi quy tuyến tính và phần dư">
          <defs>
            <clipPath id={clipId}>
              <rect x="35" y="30" width="290" height="150" />
            </clipPath>
          </defs>
          <line x1="30" y1="175" x2="325" y2="175" stroke="var(--border-strong)" strokeWidth="1" />
          <line x1="35" y1="30" x2="35" y2="180" stroke="var(--border-strong)" strokeWidth="1" />
          <g clipPath={`url(#${clipId})`}>
            <line x1={mapX(x1)} y1={mapY(y1)} x2={mapX(x2)} y2={mapY(y2)} stroke={INK_TERRACOTTA} strokeWidth="2.5" />
            {data.predictions.map((p) => (
              <g key={p.x}>
                <line x1={mapX(p.x)} y1={mapY(p.yTrue)} x2={mapX(p.x)} y2={mapY(p.yPred)} stroke={INK_CRIMSON} strokeWidth="1.5" strokeDasharray="3 2" />
                <circle cx={mapX(p.x)} cy={mapY(p.yTrue)} r="4.5" fill={INK_SLATE_BLUE} />
              </g>
            ))}
          </g>
          <text x="42" y="21" fontSize="11" fill="var(--text-secondary)" fontFamily="monospace">
            y = {data.w}x + {data.b} | MSE={data.mse.toFixed(3)}
          </text>
        </svg>
      );
    }

    case 'gd': {
      const mapX = (x: number) => clampNum(170 + (x - data.targetX) * 16, 12, 328);
      const mapY = (loss: number) => Math.max(28, 178 - Math.min(loss, 50) * 3);
      const parabolaPts: string[] = [];
      for (let x = -4; x <= 10; x += 0.5) {
        const l = (x - data.targetX) * (x - data.targetX);
        parabolaPts.push(`${mapX(x).toFixed(1)},${mapY(l).toFixed(1)}`);
      }
      const tracePts = data.trace.map((row) => `${mapX(row.x).toFixed(1)},${mapY(row.loss).toFixed(1)}`).join(' ');
      const strokeColor = data.diverged
        ? INK_CRIMSON
        : data.oscillating
          ? INK_OCHRE
          : INK_SAGE;
      const statusText = data.diverged
        ? 'PHÂN KỲ (Diverged)'
        : data.oscillating
          ? 'DAO ĐỘNG BIÊN (Oscillating)'
          : 'HỘI TỤ (Converging)';
      return (
        <svg viewBox="0 0 340 200" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Quỹ đạo tối ưu Gradient Descent trên parabol">
          <polyline fill="none" stroke="var(--border-strong)" strokeWidth="1.5" points={parabolaPts.join(' ')} />
          <polyline fill="none" stroke={strokeColor} strokeWidth="2" points={tracePts} />
          {data.trace.map((row) => (
            <circle key={row.step} cx={mapX(row.x)} cy={mapY(row.loss)} r="3.5" fill={strokeColor} />
          ))}
          <text x="12" y="19" fontSize="11" fill={strokeColor} fontFamily="monospace">
            {statusText} · Steps={data.trace.length - 1}
          </text>
        </svg>
      );
    }

    case 'boundary': {
      const mapX = (x1: number) => 25 + x1 * 56;
      const mapY = (x2: number) => 185 - x2 * 36;
      const safeW2 = Math.abs(data.w2) < 1e-4 ? 0.01 : data.w2;
      const yAt0 = -(data.w1 * 0 + data.bias) / safeW2;
      const yAt5 = -(data.w1 * 5 + data.bias) / safeW2;
      const clipId = `bnd-clip-${safeUid}`;
      return (
        <svg viewBox="0 0 330 200" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Đường biên quyết định phân loại 2D">
          <defs>
            <clipPath id={clipId}>
              <rect x="25" y="30" width="290" height="156" />
            </clipPath>
          </defs>
          <line x1="25" y1="185" x2="310" y2="185" stroke="var(--border-strong)" strokeWidth="1" />
          <line x1="25" y1="30" x2="25" y2="185" stroke="var(--border-strong)" strokeWidth="1" />
          <g clipPath={`url(#${clipId})`}>
            <line x1={mapX(0)} y1={mapY(yAt0)} x2={mapX(5)} y2={mapY(yAt5)} stroke={INK_TERRACOTTA} strokeWidth="2.5" />
            {data.evaluated.map((pt, i) => (
              <g key={i}>
                {pt.label === 0 ? (
                  <circle cx={mapX(pt.x1)} cy={mapY(pt.x2)} r="5.5" fill={INK_SLATE_BLUE} stroke={pt.correct ? 'none' : INK_CRIMSON} strokeWidth="2" />
                ) : (
                  <rect x={mapX(pt.x1) - 5} y={mapY(pt.x2) - 5} width="10" height="10" fill={INK_OCHRE} stroke={pt.correct ? 'none' : INK_CRIMSON} strokeWidth="2" />
                )}
              </g>
            ))}
          </g>
          <text x="32" y="21" fontSize="11" fill="var(--text-secondary)" fontFamily="monospace">
            {data.w1.toFixed(1)}x1 + {data.w2.toFixed(1)}x2 + {data.bias.toFixed(1)} = 0
          </text>
        </svg>
      );
    }

    case 'poly': {
      const mapX = (x: number) => 170 + x * 130;
      const mapY = (y: number) => 125 - Math.max(-1.2, Math.min(1.5, y)) * 65;
      const curvePts = data.curvePoints.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ');
      const barTrainW = Math.min(110, Math.round(data.trainMse * 350));
      const barValW = Math.min(110, Math.round(data.valMse * 350));
      return (
        <svg viewBox="0 0 360 220" className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Đồ thị khớp đa thức và cột Train vs Val MSE">
          <line x1="25" y1="125" x2="335" y2="125" stroke="var(--border-hairline)" strokeWidth="1" />
          <line x1="170" y1="15" x2="170" y2="180" stroke="var(--border-hairline)" strokeWidth="1" />
          <polyline fill="none" stroke={INK_TERRACOTTA} strokeWidth="2.5" points={curvePts} />
          {data.trainPoints.map((p, i) => (
            <circle key={`t-${i}`} cx={mapX(p.x)} cy={mapY(p.y)} r="4" fill={INK_SAGE} />
          ))}
          {data.valPoints.map((p, i) => (
            <rect key={`v-${i}`} x={mapX(p.x) - 3.5} y={mapY(p.y) - 3.5} width="7" height="7" fill={INK_SLATE_BLUE} />
          ))}
          <text x="20" y="196" fontSize="10" fill={INK_SAGE} fontFamily="monospace">Train MSE: {data.trainMse.toFixed(4)}</text>
          <rect x="135" y="187" width={Math.max(4, barTrainW)} height="10" fill={INK_SAGE} rx="2" />
          <text x="20" y="212" fontSize="10" fill={INK_SLATE_BLUE} fontFamily="monospace">Val   MSE: {data.valMse.toFixed(4)}</text>
          <rect x="135" y="203" width={Math.max(4, barValW)} height="10" fill={INK_SLATE_BLUE} rx="2" />
        </svg>
      );
    }

    case 'nn': {
      return (
        <svg viewBox="0 0 360 170" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Sơ đồ mạng nơ-ron 2 tầng truyền thẳng">
          <line x1="60" y1="50" x2="175" y2="50" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="60" y1="50" x2="175" y2="120" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="60" y1="120" x2="175" y2="50" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="60" y1="120" x2="175" y2="120" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="195" y1="50" x2="295" y2="85" stroke={data.h1 > 0 ? INK_SAGE : 'var(--border-hairline)'} strokeWidth="2" />
          <line x1="195" y1="120" x2="295" y2="85" stroke={data.h2 > 0 ? INK_SAGE : 'var(--border-hairline)'} strokeWidth="2" />
          <circle cx="50" cy="50" r="18" fill="rgba(122, 182, 232, 0.14)" stroke={INK_SLATE_BLUE} strokeWidth="2" />
          <text x="35" y="54" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">x1={data.x1}</text>
          <circle cx="50" cy="120" r="18" fill="rgba(122, 182, 232, 0.14)" stroke={INK_SLATE_BLUE} strokeWidth="2" />
          <text x="35" y="124" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">x2={data.x2}</text>
          <circle cx="185" cy="50" r="20" fill={data.h1 > 0 ? 'var(--success-soft)' : 'var(--bg-subtle)'} stroke={data.h1 > 0 ? INK_SAGE : 'var(--border-strong)'} strokeWidth="2" />
          <text x="167" y="54" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">h1={data.h1.toFixed(1)}</text>
          <circle cx="185" cy="120" r="20" fill={data.h2 > 0 ? 'var(--success-soft)' : 'var(--bg-subtle)'} stroke={data.h2 > 0 ? INK_SAGE : 'var(--border-strong)'} strokeWidth="2" />
          <text x="167" y="124" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">h2={data.h2.toFixed(1)}</text>
          <circle cx="305" cy="85" r="24" fill="var(--accent-soft)" stroke={INK_TERRACOTTA} strokeWidth="2" />
          <text x="285" y="88" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">p={data.prob.toFixed(2)}</text>
        </svg>
      );
    }

    case 'rgb': {
      return (
        <svg viewBox="0 0 340 130" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Ô màu RGB và thanh cường độ kênh">
          <rect x="16" y="20" width="85" height="85" rx="8" fill={`rgb(${data.r}, ${data.g}, ${data.b})`} stroke="var(--border-strong)" strokeWidth="2" />
          <text x="16" y="118" fontSize="10" fontFamily="monospace" fill="var(--text-muted)">rgb({data.r},{data.g},{data.b})</text>
          {[
            { label: 'R', val: data.scaled[0] ?? 0, norm: data.normalized[0] ?? 0, color: INK_CRIMSON, y: 30 },
            { label: 'G', val: data.scaled[1] ?? 0, norm: data.normalized[1] ?? 0, color: INK_SAGE, y: 60 },
            { label: 'B', val: data.scaled[2] ?? 0, norm: data.normalized[2] ?? 0, color: INK_SLATE_BLUE, y: 90 },
          ].map((c) => (
            <g key={c.label}>
              <text x="115" y={c.y + 12} fontSize="11" fontFamily="monospace" fill="var(--text-primary)">{c.label}</text>
              <rect x="135" y={c.y} width={Math.max(4, Math.round(c.val * 110))} height="14" rx="2" fill={c.color} />
              <text x="252" y={c.y + 12} fontSize="10" fontFamily="monospace" fill="var(--text-secondary)">z={c.norm.toFixed(2)}</text>
            </g>
          ))}
        </svg>
      );
    }

    case 'conv2d': {
      const outRows = data.output.length;
      const outCols = data.output[0]?.length ?? 0;
      const maxAbs = Math.max(1, ...data.output.flat().map((v) => Math.abs(v)));
      return (
        <svg viewBox="0 0 380 175" className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Bản đồ đặc trưng tích chập 2D">
          <text x="12" y="18" fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">Input 5x5 (pad={data.padding}, stride={data.stride})</text>
          {data.image.map((row, r) =>
            row.map((val, c) => (
              <g key={`in-${r}-${c}`}>
                <rect x={14 + c * 24} y={28 + r * 24} width="22" height="22" fill={val > 50 ? 'rgba(122, 182, 232, 0.22)' : 'var(--bg-subtle)'} stroke="var(--border-hairline)" />
                <text x={18 + c * 24} y={43 + r * 24} fontSize="9" fontFamily="monospace" fill="var(--text-primary)">{val}</text>
              </g>
            )),
          )}
          <text x="150" y="92" fontSize="15" fontFamily="monospace" fill="var(--text-secondary)">-&gt;</text>
          <text x="180" y="18" fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">Output ({outRows}x{outCols})</text>
          {data.output.map((row, r) =>
            row.map((val, c) => {
              const alpha = Math.min(0.68, Math.abs(val) / maxAbs).toFixed(2);
              const fill = val >= 0 ? `rgba(27, 122, 78, ${alpha})` : `rgba(201, 79, 40, ${alpha})`;
              return (
                <g key={`out-${r}-${c}`}>
                  <rect x={180 + c * 34} y={28 + r * 26} width="32" height="24" fill={fill} stroke="var(--border-hairline)" />
                  <text x={184 + c * 34} y={44 + r * 26} fontSize="9" fontFamily="monospace" fill="var(--text-primary)">{Math.round(val)}</text>
                </g>
              );
            }),
          )}
        </svg>
      );
    }

    case 'pooling': {
      return (
        <svg viewBox="0 0 340 150" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Giảm mẫu Pooling 4x4 thành 2x2">
          <text x="15" y="18" fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">Feature Map 4x4</text>
          {data.input.map((row, r) =>
            row.map((val, c) => {
              const tint = (r < 2 ? 0 : 1) === (c < 2 ? 0 : 1) ? 'rgba(122, 182, 232, 0.16)' : 'var(--success-soft)';
              return (
                <g key={`p-${r}-${c}`}>
                  <rect x={15 + c * 28} y={28 + r * 26} width="26" height="24" fill={tint} stroke="var(--border-hairline)" />
                  <text x={24 + c * 28} y={44 + r * 26} fontSize="10" fontFamily="monospace" fill="var(--text-primary)">{val}</text>
                </g>
              );
            }),
          )}
          <text x="145" y="80" fontSize="13" fontFamily="monospace" fill="var(--text-secondary)">{data.mode.toUpperCase()} -&gt;</text>
          {data.output.map((row, r) =>
            row.map((val, c) => (
              <g key={`po-${r}-${c}`}>
                <rect x={215 + c * 46} y={40 + r * 40} width="44" height="36" fill="var(--accent-soft)" stroke={INK_TERRACOTTA} />
                <text x={225 + c * 46} y={62 + r * 40} fontSize="11" fontFamily="monospace" fill="var(--text-primary)">{val}</text>
              </g>
            )),
          )}
        </svg>
      );
    }

    case 'confusion': {
      return (
        <svg viewBox="0 0 370 165" className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Ma trận nhầm lẫn và thanh Precision Recall F1">
          <text x="40" y="16" fontSize="9.5" fontFamily="monospace" fill="var(--text-muted)">Dự đoán +</text>
          <text x="108" y="16" fontSize="9.5" fontFamily="monospace" fill="var(--text-muted)">Dự đoán -</text>
          <text x="6" y="48" fontSize="9.5" fontFamily="monospace" fill="var(--text-muted)">Thực +</text>
          <text x="6" y="99" fontSize="9.5" fontFamily="monospace" fill="var(--text-muted)">Thực -</text>
          <rect x="40" y="24" width="64" height="45" fill="var(--success-soft)" stroke={INK_SAGE} />
          <text x="49" y="51" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">TP={data.tp}</text>
          <rect x="108" y="24" width="64" height="45" fill="var(--warning-soft)" stroke={INK_OCHRE} />
          <text x="117" y="51" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">FN={data.fn}</text>
          <rect x="40" y="73" width="64" height="45" fill="var(--danger-soft)" stroke={INK_CRIMSON} />
          <text x="49" y="100" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">FP={data.fp}</text>
          <rect x="108" y="73" width="64" height="45" fill="rgba(122, 182, 232, 0.14)" stroke={INK_SLATE_BLUE} />
          <text x="117" y="100" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">TN={data.tn}</text>
          {[
            { label: 'Prec', val: data.precision, y: 34, color: INK_SLATE_BLUE },
            { label: 'Rec ', val: data.recall, y: 68, color: INK_SAGE },
            { label: 'F1  ', val: data.f1, y: 102, color: INK_TERRACOTTA },
          ].map((m) => (
            <g key={m.label}>
              <text x="184" y={m.y + 11} fontSize="10" fontFamily="monospace" fill="var(--text-primary)">{m.label} {(m.val * 100).toFixed(0)}%</text>
              <rect x="248" y={m.y} width={Math.max(4, Math.round(m.val * 105))} height="14" rx="2" fill={m.color} />
            </g>
          ))}
        </svg>
      );
    }

    case 'vecsearch': {
      const originX = 40;
      const originY = 165;
      const scale = 120;
      const qx = originX + data.query[0] * scale;
      const qy = originY - data.query[1] * scale;
      return (
        <svg viewBox="0 0 320 190" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Không gian tìm kiếm vector Top-K">
          <line x1={originX} y1={originY} x2="290" y2={originY} stroke="var(--border-strong)" strokeWidth="1" />
          <line x1={originX} y1="15" x2={originX} y2={originY} stroke="var(--border-strong)" strokeWidth="1" />
          {data.items.map((it) => {
            const ix = originX + it.vec2d[0] * scale;
            const iy = originY - it.vec2d[1] * scale;
            return (
              <g key={it.id}>
                <line x1={originX} y1={originY} x2={ix} y2={iy} stroke={it.isTopK ? INK_SAGE : 'var(--border-strong)'} strokeWidth={it.isTopK ? '2.5' : '1.5'} />
                {it.isTopK && <line x1={qx} y1={qy} x2={ix} y2={iy} stroke={INK_SAGE} strokeDasharray="3 3" strokeWidth="1" />}
                <circle cx={ix} cy={iy} r="4.5" fill={it.isTopK ? INK_SAGE : 'var(--text-muted)'} />
                <text x={clampNum(ix + 6, 44, 212)} y={clampNum(iy, 20, 178)} fontSize="10" fontFamily="monospace" fill="var(--text-primary)">{it.id} ({it.similarity.toFixed(2)})</text>
              </g>
            );
          })}
          <circle cx={qx} cy={qy} r="6" fill={INK_TERRACOTTA} />
          <text x={clampNum(qx + 8, 44, 255)} y={clampNum(qy - 4, 20, 178)} fontSize="11" fontFamily="monospace" fill={INK_TERRACOTTA}>Query</text>
        </svg>
      );
    }

    case 'attention': {
      return (
        <svg viewBox="0 0 320 135" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Heatmap ma trận trọng số Attention">
          {data.keyLabels.map((kl, c) => (
            <text key={kl} x={92 + c * 70} y="22" fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">{kl}</text>
          ))}
          {data.weights.map((row, r) => (
            <g key={r}>
              <text x="16" y={54 + r * 42} fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">{data.queryLabels[r] ?? `Q${r}`}</text>
              {row.map((w, c) => (
                <g key={`${r}-${c}`}>
                  <rect x={80 + c * 70} y={32 + r * 42} width="64" height="34" rx="4" fill={`rgba(201, 79, 40, ${Math.min(0.65, Math.max(0.1, w)).toFixed(2)})`} stroke="var(--border-hairline)" />
                  <text x={92 + c * 70} y={53 + r * 42} fontSize="11" fontFamily="monospace" fill="var(--text-primary)">{w.toFixed(3)}</text>
                </g>
              ))}
            </g>
          ))}
        </svg>
      );
    }

    case 'rag': {
      const total = Math.max(1, data.totalWords);
      const barWidth = 310;
      const svgHeight = Math.max(140, 38 + data.spans.length * 20);
      return (
        <svg viewBox={`0 0 360 ${svgHeight}`} className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Biểu đồ vùng phủ và overlap các chunk RAG">
          <text x="16" y="18" fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">Tổng số từ={data.totalWords} | Chunks={data.spans.length} | Overlap={data.overlap}</text>
          {data.spans.map((sp, i) => {
            const x = 16 + (sp.start / total) * barWidth;
            const w = Math.max(8, ((sp.end - sp.start) / total) * barWidth);
            return (
              <g key={i}>
                <rect x={x} y={30 + i * 20} width={w} height="14" rx="3" fill="var(--accent-soft)" stroke={INK_TERRACOTTA} />
                <text x={clampNum(x + 4, 18, 282)} y={40 + i * 20} fontSize="9" fontFamily="monospace" fill="var(--text-primary)">C{i + 1}[{sp.start}..{sp.end - 1}]</text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'iou': {
      const maxRows = Math.max(data.gt.length, data.pred.length);
      const maxCols = Math.max(
        0,
        ...data.gt.map((r) => r.length),
        ...data.pred.map((r) => r.length),
      );
      return (
        <svg viewBox="0 0 340 165" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Lưới chồng lấn mặt nạ Ground Truth và Predicted IoU Dice">
          {Array.from({ length: maxRows }, (_, r) =>
            Array.from({ length: maxCols }, (_, c) => {
              const gtVal = data.gt[r]?.[c] ?? 0;
              const predVal = data.pred[r]?.[c] ?? 0;
              const fill =
                gtVal === 1 && predVal === 1
                  ? INK_SAGE
                  : gtVal === 1
                    ? 'var(--warning-soft)'
                    : predVal === 1
                      ? 'rgba(122, 182, 232, 0.30)'
                      : 'var(--bg-subtle)';
              return <rect key={`${r}-${c}`} x={16 + c * 22} y={18 + r * 22} width="20" height="20" fill={fill} stroke="var(--border-hairline)" />;
            }),
          )}
          <text x="165" y="34" fontSize="10" fontFamily="monospace" fill={INK_SAGE}>Giao nhau (Intersection)</text>
          <text x="165" y="50" fontSize="10" fontFamily="monospace" fill={INK_OCHRE}>Chỉ Ground Truth</text>
          <text x="165" y="66" fontSize="10" fontFamily="monospace" fill={INK_SLATE_BLUE}>Chỉ Predicted</text>
          <text x="165" y="96" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">IoU  {data.iou.toFixed(3)}</text>
          <rect x="235" y="86" width={Math.max(4, Math.round(data.iou * 90))} height="12" fill={INK_TERRACOTTA} rx="2" />
          <text x="165" y="118" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">Dice {data.dice.toFixed(3)}</text>
          <rect x="235" y="108" width={Math.max(4, Math.round(data.dice * 90))} height="12" fill={INK_SAGE} rx="2" />
        </svg>
      );
    }
  }
}

export const LabVisualizerSvg = memo(
  LabVisualizerSvgInner,
  (prev, next) => JSON.stringify(prev.data) === JSON.stringify(next.data),
);

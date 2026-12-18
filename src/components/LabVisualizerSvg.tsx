'use client';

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

// Cohesive Technical Drafting Ink Palette (Terracotta, Slate-Navy, Forest Sage, Warm Ochre)
const INK_TERRACOTTA = '#c94f28';
const INK_SLATE_BLUE = '#2f628c';
const INK_SAGE = '#1f7a52';
const INK_OCHRE = '#b86b14';
const INK_CRIMSON = '#b9382c';

export function LabVisualizerSvg({ data }: { data: LabVisualData }) {
  switch (data.kind) {
    case 'vector': {
      const originX = 160;
      const originY = 110;
      const scale = 14;
      const ax2 = originX + data.ax * scale;
      const ay2 = originY - data.ay * scale;
      const bx2 = originX + data.bx * scale;
      const by2 = originY - data.by * scale;
      const sx2 = originX + data.sum[0] * scale;
      const sy2 = originY - data.sum[1] * scale;
      return (
        <svg viewBox="0 0 320 220" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Biểu đồ Vector 2D">
          <defs>
            <marker id="arrow-a" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={INK_TERRACOTTA} />
            </marker>
            <marker id="arrow-b" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={INK_SLATE_BLUE} />
            </marker>
            <marker id="arrow-s" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={INK_SAGE} />
            </marker>
          </defs>
          <line x1="20" y1={originY} x2="300" y2={originY} stroke="var(--border-strong)" strokeWidth="1" />
          <line x1={originX} y1="15" x2={originX} y2="205" stroke="var(--border-strong)" strokeWidth="1" />
          <line x1={originX} y1={originY} x2={ax2} y2={ay2} stroke={INK_TERRACOTTA} strokeWidth="2.5" markerEnd="url(#arrow-a)" />
          <line x1={originX} y1={originY} x2={bx2} y2={by2} stroke={INK_SLATE_BLUE} strokeWidth="2.5" markerEnd="url(#arrow-b)" />
          <line x1={originX} y1={originY} x2={sx2} y2={sy2} stroke={INK_SAGE} strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arrow-s)" />
          <text x={ax2 + 4} y={ay2 - 4} fontSize="11" fill={INK_TERRACOTTA} fontFamily="monospace">A({data.ax},{data.ay})</text>
          <text x={bx2 + 4} y={by2 + 12} fontSize="11" fill={INK_SLATE_BLUE} fontFamily="monospace">B({data.bx},{data.by})</text>
          <text x="12" y="20" fontSize="11" fill="var(--text-secondary)" fontFamily="monospace">cos={data.cosine.toFixed(3)}</text>
        </svg>
      );
    }

    case 'matrix': {
      return (
        <svg viewBox="0 0 360 150" className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Biểu đồ kiểm tra kích thước nhân ma trận">
          <rect x="20" y="35" width={data.colsA * 22} height={data.rowsA * 26} rx="4" fill="#c94f2820" stroke={INK_TERRACOTTA} strokeWidth="2" />
          <text x="20" y="25" fontSize="11" fill="var(--text-primary)" fontFamily="monospace">A ({data.rowsA}x{data.colsA})</text>
          <text x="120" y="70" fontSize="16" fill="var(--text-primary)" fontFamily="monospace">@</text>
          <rect x="145" y="25" width={data.colsB * 24} height={data.rowsB * 26} rx="4" fill="#2f628c20" stroke={INK_SLATE_BLUE} strokeWidth="2" />
          <text x="145" y="18" fontSize="11" fill="var(--text-primary)" fontFamily="monospace">B ({data.rowsB}x{data.colsB})</text>
          <text x="210" y="70" fontSize="16" fill={data.valid ? 'var(--success)' : 'var(--danger)'} fontFamily="monospace">
            {data.valid ? '=' : '!='}
          </text>
          {data.valid && data.result ? (
            <g>
              <rect x="240" y="35" width={data.colsB * 44} height={data.rowsA * 28} rx="4" fill="#1f7a5218" stroke="var(--success)" strokeWidth="2" />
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
      const mapY = (y: number) => 175 - y * 15;
      const x1 = 0.5;
      const x2 = 4.5;
      const y1 = data.w * x1 + data.b;
      const y2 = data.w * x2 + data.b;
      return (
        <svg viewBox="0 0 340 200" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Đồ thị hồi quy tuyến tính và phần dư">
          <line x1="30" y1="175" x2="320" y2="175" stroke="var(--border-strong)" strokeWidth="1" />
          <line x1="35" y1="15" x2="35" y2="180" stroke="var(--border-strong)" strokeWidth="1" />
          <line x1={mapX(x1)} y1={mapY(y1)} x2={mapX(x2)} y2={mapY(y2)} stroke={INK_TERRACOTTA} strokeWidth="2.5" />
          {data.predictions.map((p) => (
            <g key={p.x}>
              <line x1={mapX(p.x)} y1={mapY(p.yTrue)} x2={mapX(p.x)} y2={mapY(p.yPred)} stroke={INK_CRIMSON} strokeWidth="1.5" strokeDasharray="3 2" />
              <circle cx={mapX(p.x)} cy={mapY(p.yTrue)} r="4.5" fill={INK_SLATE_BLUE} />
            </g>
          ))}
          <text x="45" y="25" fontSize="11" fill="var(--text-secondary)" fontFamily="monospace">
            y = {data.w}x + {data.b} | MSE={data.mse.toFixed(3)}
          </text>
        </svg>
      );
    }

    case 'gd': {
      const mapX = (x: number) => 170 + (x - data.targetX) * 16;
      const mapY = (loss: number) => Math.max(15, 175 - Math.min(loss, 50) * 3);
      const parabolaPts: string[] = [];
      for (let x = -4; x <= 10; x += 0.5) {
        const l = (x - data.targetX) * (x - data.targetX);
        parabolaPts.push(`${mapX(x).toFixed(1)},${mapY(l).toFixed(1)}`);
      }
      const tracePts = data.trace.map((row) => `${mapX(row.x).toFixed(1)},${mapY(row.loss).toFixed(1)}`).join(' ');
      const strokeColor = data.diverged ? INK_CRIMSON : INK_TERRACOTTA;
      return (
        <svg viewBox="0 0 340 200" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Quỹ đạo tối ưu Gradient Descent trên parabol">
          <polyline fill="none" stroke="var(--border-strong)" strokeWidth="1.5" points={parabolaPts.join(' ')} />
          <polyline fill="none" stroke={strokeColor} strokeWidth="2" points={tracePts} />
          {data.trace.map((row) => (
            <circle key={row.step} cx={mapX(row.x)} cy={mapY(row.loss)} r="3.5" fill={strokeColor} />
          ))}
          <text x="12" y="20" fontSize="11" fill={strokeColor} fontFamily="monospace">
            {data.diverged ? 'PHÂN KỲ (Diverged)' : 'HỘI TỤ (Converging)'} · Steps={data.trace.length - 1}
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
      return (
        <svg viewBox="0 0 330 200" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Đường biên quyết định phân loại 2D">
          <line x1="25" y1="185" x2="310" y2="185" stroke="var(--border-strong)" strokeWidth="1" />
          <line x1="25" y1="15" x2="25" y2="185" stroke="var(--border-strong)" strokeWidth="1" />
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
          <text x="35" y="24" fontSize="11" fill="var(--text-secondary)" fontFamily="monospace">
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
          <circle cx="50" cy="50" r="18" fill="#2f628c22" stroke={INK_SLATE_BLUE} strokeWidth="2" />
          <text x="35" y="54" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">x1={data.x1}</text>
          <circle cx="50" cy="120" r="18" fill="#2f628c22" stroke={INK_SLATE_BLUE} strokeWidth="2" />
          <text x="35" y="124" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">x2={data.x2}</text>
          <circle cx="185" cy="50" r="20" fill={data.h1 > 0 ? '#1f7a5230' : '#94a3b822'} stroke={data.h1 > 0 ? INK_SAGE : 'var(--border-strong)'} strokeWidth="2" />
          <text x="167" y="54" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">h1={data.h1.toFixed(1)}</text>
          <circle cx="185" cy="120" r="20" fill={data.h2 > 0 ? '#1f7a5230' : '#94a3b822'} stroke={data.h2 > 0 ? INK_SAGE : 'var(--border-strong)'} strokeWidth="2" />
          <text x="167" y="124" fontSize="10" fontFamily="monospace" fill="var(--text-primary)">h2={data.h2.toFixed(1)}</text>
          <circle cx="305" cy="85" r="24" fill="#c94f2822" stroke={INK_TERRACOTTA} strokeWidth="2" />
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
                <rect x={14 + c * 24} y={28 + r * 24} width="22" height="22" fill={val > 50 ? '#2f628c30' : '#94a3b820'} stroke="var(--border-hairline)" />
                <text x={18 + c * 24} y={43 + r * 24} fontSize="9" fontFamily="monospace" fill="var(--text-primary)">{val}</text>
              </g>
            )),
          )}
          <text x="150" y="92" fontSize="15" fontFamily="monospace" fill="var(--text-secondary)">-&gt;</text>
          <text x="180" y="18" fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">Output ({outRows}x{outCols})</text>
          {data.output.map((row, r) =>
            row.map((val, c) => {
              const alpha = Math.min(0.85, Math.abs(val) / maxAbs).toFixed(2);
              const fill = val >= 0 ? `rgba(31, 122, 82, ${alpha})` : `rgba(201, 79, 40, ${alpha})`;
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
              const tint = (r < 2 ? 0 : 1) === (c < 2 ? 0 : 1) ? '#2f628c22' : '#1f7a5222';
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
                <rect x={215 + c * 46} y={40 + r * 40} width="44" height="36" fill="#c94f2828" stroke={INK_TERRACOTTA} />
                <text x={225 + c * 46} y={62 + r * 40} fontSize="11" fontFamily="monospace" fill="var(--text-primary)">{val}</text>
              </g>
            )),
          )}
        </svg>
      );
    }

    case 'confusion': {
      return (
        <svg viewBox="0 0 360 155" className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Ma trận nhầm lẫn và thanh Precision Recall F1">
          <rect x="16" y="24" width="65" height="45" fill="#1f7a5228" stroke={INK_SAGE} />
          <text x="26" y="51" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">TP={data.tp}</text>
          <rect x="85" y="24" width="65" height="45" fill="#b9382c22" stroke={INK_CRIMSON} />
          <text x="95" y="51" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">FP={data.fp}</text>
          <rect x="16" y="73" width="65" height="45" fill="#b86b1422" stroke={INK_OCHRE} />
          <text x="26" y="100" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">FN={data.fn}</text>
          <rect x="85" y="73" width="65" height="45" fill="#2f628c22" stroke={INK_SLATE_BLUE} />
          <text x="95" y="100" fontSize="11" fontFamily="monospace" fill="var(--text-primary)">TN={data.tn}</text>
          {[
            { label: 'Prec', val: data.precision, y: 34, color: INK_SLATE_BLUE },
            { label: 'Rec ', val: data.recall, y: 68, color: INK_SAGE },
            { label: 'F1  ', val: data.f1, y: 102, color: INK_TERRACOTTA },
          ].map((m) => (
            <g key={m.label}>
              <text x="168" y={m.y + 11} fontSize="10" fontFamily="monospace" fill="var(--text-primary)">{m.label} {(m.val * 100).toFixed(0)}%</text>
              <rect x="235" y={m.y} width={Math.max(4, Math.round(m.val * 105))} height="14" rx="2" fill={m.color} />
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
                <line x1={originX} y1={originY} x2={ix} y2={iy} stroke={it.isTopK ? INK_SAGE : '#94a3b8'} strokeWidth={it.isTopK ? '2.5' : '1.5'} />
                {it.isTopK && <line x1={qx} y1={qy} x2={ix} y2={iy} stroke={INK_SAGE} strokeDasharray="3 3" strokeWidth="1" />}
                <circle cx={ix} cy={iy} r="4.5" fill={it.isTopK ? INK_SAGE : '#94a3b8'} />
                <text x={ix + 6} y={iy} fontSize="10" fontFamily="monospace" fill="var(--text-primary)">{it.id} ({it.similarity.toFixed(2)})</text>
              </g>
            );
          })}
          <circle cx={qx} cy={qy} r="6" fill={INK_TERRACOTTA} />
          <text x={qx + 8} y={qy - 4} fontSize="11" fontFamily="monospace" fill={INK_TERRACOTTA}>Query</text>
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
                  <rect x={80 + c * 70} y={32 + r * 42} width="64" height="34" rx="4" fill={`rgba(201, 79, 40, ${Math.max(0.1, w).toFixed(2)})`} stroke="var(--border-hairline)" />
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
      return (
        <svg viewBox="0 0 360 140" className="w-full max-w-lg rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Biểu đồ vùng phủ và overlap các chunk RAG">
          <text x="16" y="18" fontSize="11" fontFamily="monospace" fill="var(--text-secondary)">Tổng số từ={data.totalWords} | Chunks={data.spans.length} | Overlap={data.overlap}</text>
          {data.spans.slice(0, 5).map((sp, i) => {
            const x = 16 + (sp.start / total) * barWidth;
            const w = Math.max(8, ((sp.end - sp.start) / total) * barWidth);
            return (
              <g key={i}>
                <rect x={x} y={30 + i * 20} width={w} height="14" rx="3" fill="#c94f2833" stroke={INK_TERRACOTTA} />
                <text x={x + 4} y={40 + i * 20} fontSize="9" fontFamily="monospace" fill="var(--text-primary)">C{i + 1}[{sp.start}..{sp.end - 1}]</text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'iou': {
      return (
        <svg viewBox="0 0 340 165" className="w-full max-w-md rounded-md border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }} role="img" aria-label="Lưới chồng lấn mặt nạ Ground Truth và Predicted IoU Dice">
          {data.gt.map((row, r) =>
            row.map((gtVal, c) => {
              const predVal = data.pred[r]?.[c] ?? 0;
              const fill =
                gtVal === 1 && predVal === 1
                  ? INK_SAGE
                  : gtVal === 1
                    ? '#b86b1455'
                    : predVal === 1
                      ? '#2f628c55'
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

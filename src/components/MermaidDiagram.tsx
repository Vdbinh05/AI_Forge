'use client';

import { memo, useId } from 'react';
import {
  layoutMermaidFlowchart,
  parseMermaidFlowchart,
  type PositionedFlowchartNode,
} from '@/lib/diagrams/mermaidFlowchart';

function renderNodeShape(node: PositionedFlowchartNode) {
  const { x, y, width, height, shape } = node;
  if (shape === 'diamond') {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const points = `${cx},${y} ${x + width},${cy} ${cx},${y + height} ${x},${cy}`;
    return (
      <polygon
        points={points}
        fill="var(--bg-surface)"
        stroke="var(--accent)"
        strokeWidth={1.5}
      />
    );
  }
  if (shape === 'circle') {
    const r = Math.min(width, height) / 2;
    return (
      <circle
        cx={x + width / 2}
        cy={y + height / 2}
        r={r}
        fill="var(--bg-surface)"
        stroke="var(--accent)"
        strokeWidth={1.5}
      />
    );
  }
  if (shape === 'cylinder') {
    const rx = width / 2;
    const ry = 7;
    return (
      <g>
        <path
          d={`M ${x} ${y + ry} L ${x} ${y + height - ry} A ${rx} ${ry} 0 0 0 ${x + width} ${y + height - ry} L ${x + width} ${y + ry} Z`}
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        <ellipse
          cx={x + rx}
          cy={y + ry}
          rx={rx}
          ry={ry}
          fill="var(--accent-soft)"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
      </g>
    );
  }
  const radius = shape === 'round' ? Math.min(18, height / 2) : 6;
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={radius}
      ry={radius}
      fill="var(--bg-surface)"
      stroke="var(--border-strong)"
      strokeWidth={1.5}
    />
  );
}

export const MermaidDiagram = memo(function MermaidDiagram({ code }: { code: string }) {
  const rawUid = useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const arrowEndId = `mermaid-arrow-end-${safeUid}`;
  const arrowStartId = `mermaid-arrow-start-${safeUid}`;

  const graph = parseMermaidFlowchart(code);
  const layout = graph ? layoutMermaidFlowchart(graph) : null;

  if (!layout) {
    return (
      <figure
        aria-label="Sơ đồ luồng Mermaid"
        className="rounded-md border p-3 my-2 space-y-1.5"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <figcaption className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
          Sơ đồ dạng văn bản Mermaid DSL (chưa hỗ trợ dựng SVG cho loại biểu đồ này)
        </figcaption>
        <pre
          role="region"
          aria-label="Mã nguồn Mermaid DSL"
          tabIndex={0}
          className="rounded border p-2.5 font-mono text-xs whitespace-pre overflow-x-auto m-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <code>{code}</code>
        </pre>
      </figure>
    );
  }

  const accessibleSummary = `Sơ đồ luồng kiến trúc (${layout.direction}) gồm ${layout.nodes.length} khối và ${layout.edges.length} kết nối: ${layout.nodes
    .slice(0, 6)
    .map((n) => n.label.replace(/\n+/g, ' '))
    .join(' → ')}${layout.nodes.length > 6 ? '…' : ''}`;

  return (
    <figure
      aria-label="Sơ đồ luồng kiến trúc"
      className="rounded-md border p-3 my-2 space-y-2"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <figcaption
        className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold"
        style={{ color: 'var(--accent)' }}
      >
        <span>Sơ đồ luồng kiến trúc (Trực quan hóa tự động)</span>
        {layout.width > 560 && (
          <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
            ↔ Kéo ngang để xem trọn sơ đồ →
          </span>
        )}
      </figcaption>

      <div
        className="overflow-x-auto rounded border p-2"
        tabIndex={0}
        role="region"
        aria-label="Sơ đồ SVG"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          width={layout.width}
          height={layout.height}
          role="img"
          aria-label={accessibleSummary}
          className="block max-w-none mx-auto"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          <title>{accessibleSummary}</title>
          <defs>
            <marker
              id={arrowEndId}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--accent)" />
            </marker>
            <marker
              id={arrowStartId}
              viewBox="0 0 10 10"
              refX="1.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 9 1.5 L 1.5 5 L 9 8.5 z" fill="var(--accent)" />
            </marker>
          </defs>

          {layout.subgraphs.map((sg) => (
            <g key={sg.id}>
              <rect
                x={sg.x}
                y={sg.y}
                width={sg.width}
                height={sg.height}
                rx={8}
                fill="var(--accent-soft)"
                fillOpacity={0.35}
                stroke="var(--border-strong)"
                strokeWidth={1.2}
                strokeDasharray="5 3"
              />
              <text
                x={sg.x + 10}
                y={sg.y + 17}
                fontSize={11}
                fontWeight={600}
                fill="var(--accent)"
              >
                {sg.title}
              </text>
            </g>
          ))}

          {layout.edges.map((edge, idx) => (
            <g key={`${edge.from}-${edge.to}-${idx}`}>
              <path
                d={edge.pathD}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={edge.style === 'thick' ? 2.4 : 1.5}
                strokeDasharray={edge.style === 'dashed' ? '5 4' : undefined}
                markerEnd={edge.undirected ? undefined : `url(#${arrowEndId})`}
                markerStart={edge.bidirectional ? `url(#${arrowStartId})` : undefined}
              />
              {edge.labelLines.length > 0 && (
                <g>
                  <rect
                    x={edge.labelX - edge.labelWidth / 2}
                    y={edge.labelY - edge.labelHeight / 2}
                    width={edge.labelWidth}
                    height={edge.labelHeight}
                    rx={4}
                    fill="var(--bg-subtle)"
                    stroke="var(--border-hairline)"
                    strokeWidth={1}
                  />
                  <text
                    x={edge.labelX}
                    y={edge.labelY - ((edge.labelLines.length - 1) * 15) / 2 + 4}
                    textAnchor="middle"
                    fontSize={10.5}
                    fill="var(--text-secondary)"
                  >
                    {edge.labelLines.map((line, lIdx) => (
                      <tspan
                        key={lIdx}
                        x={edge.labelX}
                        dy={lIdx === 0 ? 0 : 15}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              )}
            </g>
          ))}

          {layout.nodes.map((node) => {
            const cx = node.x + node.width / 2;
            const cy = node.y + node.height / 2;
            const lineHeight = 19;
            const firstBaseline = cy - ((node.lines.length - 1) * lineHeight) / 2 + 4;
            return (
              <g key={node.id}>
                {renderNodeShape(node)}
                <text
                  x={cx}
                  y={firstBaseline}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={500}
                  fill="var(--text-primary)"
                >
                  {node.lines.map((line, lIdx) => (
                    <tspan key={lIdx} x={cx} dy={lIdx === 0 ? 0 : lineHeight}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <details className="text-xs">
        <summary className="cursor-pointer font-medium" style={{ color: 'var(--text-muted)' }}>
          Xem mã nguồn Mermaid DSL
        </summary>
        <pre
          className="mt-2 rounded border p-2.5 font-mono text-[11px] whitespace-pre overflow-x-auto m-0"
          style={{
            backgroundColor: 'var(--bg-code)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          <code>{code}</code>
        </pre>
      </details>
    </figure>
  );
});

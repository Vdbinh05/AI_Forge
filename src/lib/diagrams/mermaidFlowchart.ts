import { restoreVietnameseFlowchartLabels } from './vietnameseDiagramLabels';

export type FlowchartDirection = 'LR' | 'RL' | 'TD' | 'TB';
export type FlowchartNodeShape = 'rect' | 'round' | 'diamond' | 'circle' | 'cylinder';
export type FlowchartEdgeStyle = 'solid' | 'dashed' | 'thick';

export interface FlowchartNode {
  id: string;
  label: string;
  shape: FlowchartNodeShape;
  subgraphId?: string;
}

export interface FlowchartSubgraph {
  id: string;
  title: string;
  direction?: FlowchartDirection;
  nodeIds: string[];
}

export interface FlowchartEdge {
  from: string;
  to: string;
  label?: string;
  style: FlowchartEdgeStyle;
  bidirectional?: boolean;
  undirected?: boolean;
}

export interface MermaidFlowchartGraph {
  direction: FlowchartDirection;
  nodes: Map<string, FlowchartNode>;
  edges: FlowchartEdge[];
  subgraphs: FlowchartSubgraph[];
}

export interface PositionedFlowchartNode extends FlowchartNode {
  x: number;
  y: number;
  width: number;
  height: number;
  lines: string[];
  layer: number;
}

export interface PositionedSubgraph {
  id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PositionedFlowchartEdge extends FlowchartEdge {
  pathD: string;
  labelX: number;
  labelY: number;
  labelLines: string[];
  labelWidth: number;
  labelHeight: number;
  isBackEdge: boolean;
}

export interface MermaidLayout {
  direction: FlowchartDirection;
  width: number;
  height: number;
  nodes: PositionedFlowchartNode[];
  edges: PositionedFlowchartEdge[];
  subgraphs: PositionedSubgraph[];
}

function decodeLabelText(raw: string): string {
  let text = raw.trim();
  if (
    (text.startsWith('"') && text.endsWith('"') && text.length >= 2) ||
    (text.startsWith("'") && text.endsWith("'") && text.length >= 2)
  ) {
    text = text.slice(1, -1);
  }
  return text
    .replace(/\\"/g, '"')
    .replace(/\\n/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function stripTrailingSemicolonAndComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  let end = line.length;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '\\') {
      i += 1;
      continue;
    }
    if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (!inSingle && !inDouble && ch === '%' && line[i + 1] === '%') {
      end = i;
      break;
    }
  }
  return line.slice(0, end).trim().replace(/;+\s*$/, '').trim();
}

function parseSubgraphHeader(
  rawRest: string,
  index: number,
): { id: string; title: string } {
  const rest = rawRest.trim();
  if (rest.startsWith('"') && rest.endsWith('"') && rest.length >= 2) {
    return { id: `subgraph_${index}`, title: decodeLabelText(rest) };
  }
  const bracketMatch = rest.match(/^([\p{L}\p{N}_.-]+)\s*\[([\s\S]+)\]$/u);
  if (bracketMatch) {
    return {
      id: bracketMatch[1]!,
      title: decodeLabelText(bracketMatch[2]!),
    };
  }
  const spaceQuoteMatch = rest.match(/^([\p{L}\p{N}_.-]+)\s+(.+)$/u);
  if (spaceQuoteMatch) {
    return {
      id: spaceQuoteMatch[1]!,
      title: decodeLabelText(spaceQuoteMatch[2]!),
    };
  }
  return { id: rest || `subgraph_${index}`, title: decodeLabelText(rest || `Group ${index}`) };
}

function findMatchingDelim(
  line: string,
  startIdx: number,
  openDelim: string,
  closeDelim: string,
): number {
  let i = startIdx + openDelim.length;
  let depth = 1;
  let inDouble = false;
  const openChar = openDelim[openDelim.length - 1]!;
  const closeChar = closeDelim[0]!;

  while (i < line.length) {
    const ch = line[i]!;
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"') {
      inDouble = !inDouble;
      i += 1;
      continue;
    }
    if (!inDouble) {
      if (line.startsWith(closeDelim, i)) {
        depth -= 1;
        if (depth === 0) return i;
        i += closeDelim.length;
        continue;
      }
      if (openDelim.length === 1 && ch === openChar) {
        depth += 1;
      } else if (closeDelim.length === 2 && ch === closeChar && line[i + 1] === closeDelim[1]) {
        depth -= 1;
        if (depth === 0) return i;
      }
    }
    i += 1;
  }
  return -1;
}

interface ParsedNodeToken {
  id: string;
  label?: string;
  shape?: FlowchartNodeShape;
  nextIndex: number;
}

function skipSpaces(line: string, idx: number): number {
  let i = idx;
  while (i < line.length && /\s/.test(line[i]!)) i += 1;
  return i;
}

function parseNodeToken(line: string, startIdx: number): ParsedNodeToken | null {
  const i = skipSpaces(line, startIdx);
  const rest = line.slice(i);
  const idMatch = rest.match(/^([\p{L}\p{N}_.-]+)/u);
  if (!idMatch) return null;

  const id = idMatch[1]!;
  let pos = i + id.length;

  const delimSpecs: Array<{ open: string; close: string; shape: FlowchartNodeShape }> = [
    { open: '((', close: '))', shape: 'circle' },
    { open: '[(', close: ')]', shape: 'cylinder' },
    { open: '[[', close: ']]', shape: 'rect' },
    { open: '[', close: ']', shape: 'rect' },
    { open: '(', close: ')', shape: 'round' },
    { open: '{', close: '}', shape: 'diamond' },
  ];

  for (const spec of delimSpecs) {
    if (line.startsWith(spec.open, pos)) {
      const closeIdx = findMatchingDelim(line, pos, spec.open, spec.close);
      if (closeIdx !== -1) {
        const inner = line.slice(pos + spec.open.length, closeIdx);
        pos = closeIdx + spec.close.length;
        // Skip optional Mermaid class shorthand :::className
        const classMatch = line.slice(pos).match(/^:::[\p{L}\p{N}_-]+/u);
        if (classMatch) pos += classMatch[0].length;
        return {
          id,
          label: decodeLabelText(inner) || id,
          shape: spec.shape,
          nextIndex: pos,
        };
      }
    }
  }

  const classMatch = line.slice(pos).match(/^:::[\p{L}\p{N}_-]+/u);
  if (classMatch) pos += classMatch[0].length;

  return { id, nextIndex: pos };
}

interface ParsedEdgeOp {
  style: FlowchartEdgeStyle;
  bidirectional?: boolean;
  undirected?: boolean;
  label?: string;
  nextIndex: number;
}

function parsePipeLabel(line: string, startIdx: number): { label?: string; nextIndex: number } {
  const i = skipSpaces(line, startIdx);
  if (line[i] !== '|') return { nextIndex: startIdx };

  let j = i + 1;
  let inDouble = false;
  while (j < line.length) {
    const ch = line[j]!;
    if (ch === '\\') {
      j += 2;
      continue;
    }
    if (ch === '"') {
      inDouble = !inDouble;
      j += 1;
      continue;
    }
    if (ch === '|' && !inDouble) {
      const raw = line.slice(i + 1, j);
      return {
        label: decodeLabelText(raw),
        nextIndex: j + 1,
      };
    }
    j += 1;
  }
  return { nextIndex: startIdx };
}

function parseEdgeOperator(line: string, startIdx: number): ParsedEdgeOp | null {
  const i = skipSpaces(line, startIdx);
  if (i >= line.length) return null;

  const fixedOps: Array<{
    op: string;
    style: FlowchartEdgeStyle;
    bidirectional?: boolean;
    undirected?: boolean;
  }> = [
    { op: '<-.->', style: 'dashed', bidirectional: true },
    { op: '<-->', style: 'solid', bidirectional: true },
    { op: '<==>', style: 'thick', bidirectional: true },
    { op: '-.->', style: 'dashed' },
    { op: '==>', style: 'thick' },
    { op: '-->', style: 'solid' },
    { op: '---', style: 'solid', undirected: true },
  ];

  for (const spec of fixedOps) {
    if (line.startsWith(spec.op, i)) {
      const afterOp = i + spec.op.length;
      const pipe = parsePipeLabel(line, afterOp);
      return {
        style: spec.style,
        bidirectional: spec.bidirectional,
        undirected: spec.undirected,
        label: pipe.label,
        nextIndex: pipe.nextIndex,
      };
    }
  }

  // Inline text edge syntax: -- label --> or -. label .->
  const dashArrowMatch = line.slice(i).match(/^--\s+([^->\n]+?)\s+-->/);
  if (dashArrowMatch) {
    return {
      style: 'solid',
      label: decodeLabelText(dashArrowMatch[1]!),
      nextIndex: i + dashArrowMatch[0].length,
    };
  }
  const dotArrowMatch = line.slice(i).match(/^-\.\s+([^.\n]+?)\s+\.->/);
  if (dotArrowMatch) {
    return {
      style: 'dashed',
      label: decodeLabelText(dotArrowMatch[1]!),
      nextIndex: i + dotArrowMatch[0].length,
    };
  }

  return null;
}

const DIRECTIVE_LINE_RE =
  /^(?:style|classDef|class|linkStyle|click|accTitle|accDescr|end)\b/i;

export function parseMermaidFlowchart(source: string): MermaidFlowchartGraph | null {
  if (typeof source !== 'string' || source.trim().length === 0) return null;

  const rawLines = source.split(/\r?\n/);
  let direction: FlowchartDirection | null = null;
  const nodes = new Map<string, FlowchartNode>();
  const edges: FlowchartEdge[] = [];
  const subgraphs: FlowchartSubgraph[] = [];
  const subgraphStack: FlowchartSubgraph[] = [];

  const registerNode = (tok: ParsedNodeToken): string => {
    const activeSubgraph = subgraphStack[subgraphStack.length - 1];
    const existing = nodes.get(tok.id);
    if (!existing) {
      const created: FlowchartNode = {
        id: tok.id,
        label: tok.label ?? tok.id,
        shape: tok.shape ?? 'rect',
        subgraphId: activeSubgraph?.id,
      };
      nodes.set(tok.id, created);
      if (activeSubgraph && !activeSubgraph.nodeIds.includes(tok.id)) {
        activeSubgraph.nodeIds.push(tok.id);
      }
    } else {
      if (tok.label !== undefined) existing.label = tok.label;
      if (tok.shape !== undefined) existing.shape = tok.shape;
      if (!existing.subgraphId && activeSubgraph) {
        existing.subgraphId = activeSubgraph.id;
        if (!activeSubgraph.nodeIds.includes(tok.id)) {
          activeSubgraph.nodeIds.push(tok.id);
        }
      }
    }
    return tok.id;
  };

  for (const rawLine of rawLines) {
    const line = stripTrailingSemicolonAndComment(rawLine);
    if (!line) continue;

    if (direction === null) {
      const headerMatch = line.match(/^(?:flowchart|graph)\s+(LR|RL|TD|TB)\b/i);
      if (!headerMatch) {
        return null;
      }
      direction = headerMatch[1]!.toUpperCase() as FlowchartDirection;
      continue;
    }

    if (/^subgraph\b/i.test(line)) {
      const rest = line.replace(/^subgraph\b\s*/i, '');
      const parsed = parseSubgraphHeader(rest, subgraphs.length + 1);
      const sg: FlowchartSubgraph = {
        id: parsed.id,
        title: parsed.title,
        nodeIds: [],
      };
      subgraphs.push(sg);
      subgraphStack.push(sg);
      continue;
    }

    if (/^end$/i.test(line)) {
      if (subgraphStack.length > 0) subgraphStack.pop();
      continue;
    }

    const dirMatch = line.match(/^direction\s+(LR|RL|TD|TB)$/i);
    if (dirMatch) {
      const sg = subgraphStack[subgraphStack.length - 1];
      if (sg) sg.direction = dirMatch[1]!.toUpperCase() as FlowchartDirection;
      continue;
    }

    if (DIRECTIVE_LINE_RE.test(line)) {
      continue;
    }

    // Statement line: parse node group(s) connected by edge operators
    let pos = 0;
    const parseNodeGroup = (): string[] => {
      const ids: string[] = [];
      const first = parseNodeToken(line, pos);
      if (!first) return ids;
      ids.push(registerNode(first));
      pos = first.nextIndex;
      while (true) {
        const nextSpace = skipSpaces(line, pos);
        if (line[nextSpace] === '&') {
          pos = nextSpace + 1;
          const extra = parseNodeToken(line, pos);
          if (!extra) break;
          ids.push(registerNode(extra));
          pos = extra.nextIndex;
        } else {
          break;
        }
      }
      return ids;
    };

    let sources = parseNodeGroup();
    if (sources.length === 0) continue;

    while (pos < line.length) {
      const edgeOp = parseEdgeOperator(line, pos);
      if (!edgeOp) break;
      pos = edgeOp.nextIndex;
      const targets = parseNodeGroup();
      if (targets.length === 0) break;

      for (const from of sources) {
        for (const to of targets) {
          edges.push({
            from,
            to,
            label: edgeOp.label || undefined,
            style: edgeOp.style,
            bidirectional: edgeOp.bidirectional,
            undirected: edgeOp.undirected,
          });
        }
      }
      sources = targets;
    }
  }

  if (direction === null || nodes.size === 0) return null;

  const nonEmptySubgraphs = subgraphs.filter((sg) => sg.nodeIds.length > 0);
  restoreVietnameseFlowchartLabels(nodes.values(), edges, nonEmptySubgraphs);

  return {
    direction,
    nodes,
    edges,
    subgraphs: nonEmptySubgraphs,
  };
}

function wrapTextLines(text: string, maxCharsPerLine = 28): string[] {
  const paragraphs = text.split('\n');
  const out: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      if (out.length > 0) out.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current += ` ${word}`;
      } else {
        out.push(current);
        current = word;
      }
    }
    if (current) out.push(current);
  }

  return out.length > 0 ? out : [text];
}

function measureEdgeLabelBox(label?: string): {
  labelLines: string[];
  labelWidth: number;
  labelHeight: number;
} {
  const labelLines = label ? wrapTextLines(label, 22) : [];
  const labelMaxLen = labelLines.length > 0 ? Math.max(...labelLines.map((l) => l.length)) : 0;
  const labelWidth = labelLines.length > 0 ? Math.round(labelMaxLen * 6.9 + 16) : 0;
  const labelHeight = labelLines.length > 0 ? Math.round(labelLines.length * 15 + 8) : 0;
  return { labelLines, labelWidth, labelHeight };
}

export function layoutMermaidFlowchart(graph: MermaidFlowchartGraph): MermaidLayout {
  const nodeIds = Array.from(graph.nodes.keys());
  const adj = new Map<string, string[]>();
  for (const id of nodeIds) adj.set(id, []);

  // Deterministic cycle breaking via DFS state (0=unvisited, 1=visiting, 2=visited)
  const state = new Map<string, 0 | 1 | 2>();
  for (const id of nodeIds) state.set(id, 0);

  const edgeByPair = new Map<string, string[]>();
  for (const e of graph.edges) {
    if (e.from === e.to) continue;
    const list = edgeByPair.get(e.from) ?? [];
    list.push(e.to);
    edgeByPair.set(e.from, list);
  }

  const backEdgeKeys = new Set<string>();
  const dfs = (u: string) => {
    state.set(u, 1);
    for (const v of edgeByPair.get(u) ?? []) {
      const vState = state.get(v) ?? 0;
      if (vState === 1) {
        backEdgeKeys.add(`${u}-->${v}`);
      } else if (vState === 0) {
        dfs(v);
      }
    }
    state.set(u, 2);
  };
  for (const id of nodeIds) {
    if (state.get(id) === 0) dfs(id);
  }

  const dagEdges: Array<{ from: string; to: string }> = [];
  const inDegree = new Map<string, number>();
  const preds = new Map<string, string[]>();
  for (const id of nodeIds) {
    inDegree.set(id, 0);
    preds.set(id, []);
  }
  for (const e of graph.edges) {
    if (e.from === e.to) continue;
    if (backEdgeKeys.has(`${e.from}-->${e.to}`)) continue;
    dagEdges.push({ from: e.from, to: e.to });
    adj.get(e.from)!.push(e.to);
    preds.get(e.to)!.push(e.from);
    inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1);
  }

  // Topological longest-path layer assignment
  const queue: string[] = [];
  const layerMap = new Map<string, number>();
  for (const id of nodeIds) {
    layerMap.set(id, 0);
    if ((inDegree.get(id) ?? 0) === 0) queue.push(id);
  }
  while (queue.length > 0) {
    const u = queue.shift()!;
    const uLayer = layerMap.get(u) ?? 0;
    for (const v of adj.get(u) ?? []) {
      layerMap.set(v, Math.max(layerMap.get(v) ?? 0, uLayer + 1));
      const nextDeg = (inDegree.get(v) ?? 0) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }

  const maxLayer = Math.max(0, ...layerMap.values());
  const layers: string[][] = Array.from({ length: maxLayer + 1 }, () => []);
  for (const id of nodeIds) {
    layers[layerMap.get(id) ?? 0]!.push(id);
  }

  // Barycenter heuristic pass to minimize edge crossings within layers
  const orderIndex = new Map<string, number>();
  for (let l = 0; l < layers.length; l += 1) {
    if (l > 0) {
      layers[l]!.sort((a, b) => {
        const pa = preds.get(a) ?? [];
        const pb = preds.get(b) ?? [];
        const avgA =
          pa.length > 0
            ? pa.reduce((acc, p) => acc + (orderIndex.get(p) ?? 0), 0) / pa.length
            : Number.MAX_SAFE_INTEGER;
        const avgB =
          pb.length > 0
            ? pb.reduce((acc, p) => acc + (orderIndex.get(p) ?? 0), 0) / pb.length
            : Number.MAX_SAFE_INTEGER;
        if (avgA !== avgB) return avgA - avgB;
        return nodeIds.indexOf(a) - nodeIds.indexOf(b);
      });
    }
    layers[l]!.forEach((id, idx) => orderIndex.set(id, idx));
  }

  // Measure each node's wrapped text box
  const nodeBoxes = new Map<
    string,
    { lines: string[]; width: number; height: number; layer: number }
  >();
  for (const id of nodeIds) {
    const node = graph.nodes.get(id)!;
    const lines = wrapTextLines(node.label, node.shape === 'diamond' ? 22 : 28);
    const maxLineLen = Math.max(4, ...lines.map((l) => l.length));
    const charW = 7.7;
    const hPad = node.shape === 'diamond' ? 58 : node.shape === 'circle' ? 38 : 32;
    const vPad = node.shape === 'diamond' ? 36 : node.shape === 'cylinder' ? 30 : 22;
    const lineHeight = 19;
    const rawW = Math.round(maxLineLen * charW + hPad);
    const rawH = Math.round(lines.length * lineHeight + vPad);
    const width = Math.max(node.shape === 'circle' ? 68 : 112, rawW);
    const height = node.shape === 'circle' ? Math.max(width, rawH) : Math.max(44, rawH);
    nodeBoxes.set(id, { lines, width, height, layer: layerMap.get(id) ?? 0 });
  }

  const isHorizontal = graph.direction === 'LR' || graph.direction === 'RL';
  const hasSubgraphs = graph.subgraphs.length > 0;
  const outerPadX = 32;
  const outerPadY = hasSubgraphs ? 48 : 30;
  const layerGap = isHorizontal ? 68 : 54;
  const crossGap = isHorizontal ? 32 : 34;

  const layerPrimarySize = layers.map((ids) =>
    Math.max(
      0,
      ...ids.map((id) =>
        isHorizontal ? nodeBoxes.get(id)!.width : nodeBoxes.get(id)!.height,
      ),
    ),
  );
  const layerCrossSize = layers.map((ids) => {
    if (ids.length === 0) return 0;
    const sum = ids.reduce(
      (acc, id) =>
        acc + (isHorizontal ? nodeBoxes.get(id)!.height : nodeBoxes.get(id)!.width),
      0,
    );
    return sum + crossGap * (ids.length - 1);
  });

  const maxCrossSize = Math.max(120, ...layerCrossSize);
  const orderedLayerIndices =
    graph.direction === 'RL'
      ? layers.map((_, idx) => layers.length - 1 - idx)
      : layers.map((_, idx) => idx);

  const orderedStepByLayer = new Map<number, number>();
  orderedLayerIndices.forEach((lIdx, stepIdx) => orderedStepByLayer.set(lIdx, stepIdx));

  // Dynamically widen inter-layer gaps so wide/multi-line edge labels never collide with node borders
  const gapAfterStep: number[] = Array.from(
    { length: Math.max(0, orderedLayerIndices.length - 1) },
    () => layerGap,
  );
  for (const edge of graph.edges) {
    if (!edge.label) continue;
    if (backEdgeKeys.has(`${edge.from}-->${edge.to}`) || edge.from === edge.to) continue;
    const uStep = orderedStepByLayer.get(layerMap.get(edge.from) ?? 0);
    const vStep = orderedStepByLayer.get(layerMap.get(edge.to) ?? 0);
    if (uStep === undefined || vStep === undefined || uStep === vStep) continue;
    const { labelWidth, labelHeight } = measureEdgeLabelBox(edge.label);
    const requiredSpan = (isHorizontal ? labelWidth : labelHeight) + 36;
    const minStep = Math.min(uStep, vStep);
    const maxStep = Math.max(uStep, vStep);
    if (maxStep - minStep === 1) {
      gapAfterStep[minStep] = Math.max(gapAfterStep[minStep] ?? layerGap, requiredSpan);
    } else {
      let existingSpan = 0;
      for (let s = minStep; s < maxStep; s += 1) {
        existingSpan += gapAfterStep[s] ?? layerGap;
        if (s > minStep) {
          existingSpan += layerPrimarySize[orderedLayerIndices[s]!] ?? 0;
        }
      }
      if (existingSpan < requiredSpan) {
        gapAfterStep[minStep] = (gapAfterStep[minStep] ?? layerGap) + (requiredSpan - existingSpan);
      }
    }
  }

  const layerPrimaryOffset = new Map<number, number>();
  let cursorPrimary = isHorizontal ? outerPadX : outerPadY;
  for (let stepIdx = 0; stepIdx < orderedLayerIndices.length; stepIdx += 1) {
    const lIdx = orderedLayerIndices[stepIdx]!;
    layerPrimaryOffset.set(lIdx, cursorPrimary);
    cursorPrimary += (layerPrimarySize[lIdx] ?? 0) + (gapAfterStep[stepIdx] ?? layerGap);
  }

  const positionedNodeMap = new Map<string, PositionedFlowchartNode>();
  for (let lIdx = 0; lIdx < layers.length; lIdx += 1) {
    const ids = layers[lIdx]!;
    const crossStart =
      (isHorizontal ? outerPadY : outerPadX) +
      Math.max(0, (maxCrossSize - (layerCrossSize[lIdx] ?? 0)) / 2);
    let cursorCross = crossStart;
    const pBase = layerPrimaryOffset.get(lIdx) ?? outerPadX;
    const pSize = layerPrimarySize[lIdx] ?? 0;

    for (const id of ids) {
      const node = graph.nodes.get(id)!;
      const box = nodeBoxes.get(id)!;
      const x = isHorizontal
        ? pBase + (pSize - box.width) / 2
        : cursorCross;
      const y = isHorizontal
        ? cursorCross
        : pBase + (pSize - box.height) / 2;

      positionedNodeMap.set(id, {
        ...node,
        x: Math.round(x),
        y: Math.round(y),
        width: box.width,
        height: box.height,
        lines: box.lines,
        layer: box.layer,
      });

      cursorCross += (isHorizontal ? box.height : box.width) + crossGap;
    }
  }

  // Compute subgraph bounding boxes
  const positionedSubgraphs: PositionedSubgraph[] = [];
  for (const sg of graph.subgraphs) {
    const members = sg.nodeIds
      .map((id) => positionedNodeMap.get(id))
      .filter((n): n is PositionedFlowchartNode => Boolean(n));
    if (members.length === 0) continue;
    const minX = Math.min(...members.map((m) => m.x)) - 14;
    const minY = Math.min(...members.map((m) => m.y)) - 30;
    const maxX = Math.max(...members.map((m) => m.x + m.width)) + 14;
    const maxY = Math.max(...members.map((m) => m.y + m.height)) + 14;
    positionedSubgraphs.push({
      id: sg.id,
      title: sg.title,
      x: Math.max(8, Math.round(minX)),
      y: Math.max(8, Math.round(minY)),
      width: Math.round(maxX - Math.max(8, minX)),
      height: Math.round(maxY - Math.max(8, minY)),
    });
  }

  // Route edges with clean Bezier curves and back-edge loops
  const positionedEdges: PositionedFlowchartEdge[] = [];
  let backEdgeCounter = 0;

  for (const edge of graph.edges) {
    const fromNode = positionedNodeMap.get(edge.from);
    const toNode = positionedNodeMap.get(edge.to);
    if (!fromNode || !toNode) continue;

    const isBack = backEdgeKeys.has(`${edge.from}-->${edge.to}`) || edge.from === edge.to;

    let sx: number;
    let sy: number;
    let tx: number;
    let ty: number;
    let pathD: string;
    let labelX: number;
    let labelY: number;

    if (isBack) {
      backEdgeCounter += 1;
      const offset = 28 + (backEdgeCounter % 3) * 18;
      if (isHorizontal) {
        sx = fromNode.x + fromNode.width / 2;
        sy = fromNode.y + fromNode.height;
        tx = toNode.x + toNode.width / 2;
        ty = toNode.y + toNode.height;
        const bottomY = Math.max(sy, ty) + offset;
        pathD = `M ${sx} ${sy} C ${sx} ${bottomY}, ${tx} ${bottomY}, ${tx} ${ty}`;
        labelX = (sx + tx) / 2;
        labelY = bottomY - 6;
      } else {
        sx = fromNode.x + fromNode.width;
        sy = fromNode.y + fromNode.height / 2;
        tx = toNode.x + toNode.width;
        ty = toNode.y + toNode.height / 2;
        const rightX = Math.max(sx, tx) + offset;
        pathD = `M ${sx} ${sy} C ${rightX} ${sy}, ${rightX} ${ty}, ${tx} ${ty}`;
        labelX = rightX - 6;
        labelY = (sy + ty) / 2;
      }
    } else if (isHorizontal) {
      const goesRight =
        graph.direction === 'RL'
          ? toNode.x + toNode.width / 2 < fromNode.x + fromNode.width / 2
          : toNode.x + toNode.width / 2 >= fromNode.x + fromNode.width / 2;
      if (graph.direction === 'RL' && goesRight) {
        sx = fromNode.x;
        sy = fromNode.y + fromNode.height / 2;
        tx = toNode.x + toNode.width;
        ty = toNode.y + toNode.height / 2;
      } else if (goesRight) {
        sx = fromNode.x + fromNode.width;
        sy = fromNode.y + fromNode.height / 2;
        tx = toNode.x;
        ty = toNode.y + toNode.height / 2;
      } else {
        sx = fromNode.x + fromNode.width / 2;
        sy = fromNode.y + fromNode.height;
        tx = toNode.x + toNode.width / 2;
        ty = toNode.y;
      }
      const dx = (tx - sx) * 0.5;
      pathD =
        Math.abs(tx - sx) > 12
          ? `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`
          : `M ${sx} ${sy} L ${tx} ${ty}`;
      labelX = (sx + tx) / 2;
      labelY = (sy + ty) / 2;
    } else {
      const goesDown = toNode.y + toNode.height / 2 >= fromNode.y + fromNode.height / 2;
      if (goesDown) {
        sx = fromNode.x + fromNode.width / 2;
        sy = fromNode.y + fromNode.height;
        tx = toNode.x + toNode.width / 2;
        ty = toNode.y;
      } else {
        sx = fromNode.x + fromNode.width;
        sy = fromNode.y + fromNode.height / 2;
        tx = toNode.x;
        ty = toNode.y + toNode.height / 2;
      }
      const dy = (ty - sy) * 0.5;
      pathD =
        Math.abs(ty - sy) > 12
          ? `M ${sx} ${sy} C ${sx} ${sy + dy}, ${tx} ${ty - dy}, ${tx} ${ty}`
          : `M ${sx} ${sy} L ${tx} ${ty}`;
      labelX = (sx + tx) / 2;
      labelY = (sy + ty) / 2;
    }

    const { labelLines, labelWidth, labelHeight } = measureEdgeLabelBox(edge.label);

    positionedEdges.push({
      ...edge,
      pathD,
      labelX: Math.round(labelX),
      labelY: Math.round(labelY),
      labelLines,
      labelWidth,
      labelHeight,
      isBackEdge: isBack,
    });
  }

  const allNodes = Array.from(positionedNodeMap.values());
  const maxNodeX = Math.max(0, ...allNodes.map((n) => n.x + n.width));
  const maxNodeY = Math.max(0, ...allNodes.map((n) => n.y + n.height));
  const maxSgX = Math.max(0, ...positionedSubgraphs.map((s) => s.x + s.width));
  const maxSgY = Math.max(0, ...positionedSubgraphs.map((s) => s.y + s.height));
  const maxLabelX = Math.max(
    0,
    ...positionedEdges.map((e) => e.labelX + e.labelWidth / 2),
  );
  const maxLabelY = Math.max(
    0,
    ...positionedEdges.map((e) => e.labelY + e.labelHeight / 2 + (e.isBackEdge ? 14 : 0)),
  );

  const width = Math.max(240, Math.round(Math.max(maxNodeX, maxSgX, maxLabelX) + outerPadX));
  const height = Math.max(120, Math.round(Math.max(maxNodeY, maxSgY, maxLabelY) + 32));

  return {
    direction: graph.direction,
    width,
    height,
    nodes: allNodes,
    edges: positionedEdges,
    subgraphs: positionedSubgraphs,
  };
}

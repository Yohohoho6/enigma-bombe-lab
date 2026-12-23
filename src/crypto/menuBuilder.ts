import { charToIndex, indexToChar } from './constants';
import type { CribAlignment, CribAlignmentPair, MenuEdge, MenuGraph, MenuLoop } from './types';

export function sanitizeAlpha(text: string): string {
  return text.toUpperCase().replace(/[^A-Z]/g, '');
}

export function validateCribAlignment(
  rawCiphertext: string,
  rawCrib: string,
  offset: number,
): CribAlignment {
  const ciphertext = sanitizeAlpha(rawCiphertext);
  const crib = sanitizeAlpha(rawCrib);

  if (
    !crib.length ||
    !ciphertext.length ||
    offset < 0 ||
    offset + crib.length > ciphertext.length
  ) {
    return {
      offset,
      valid: false,
      clashes: [],
      pairs: [],
    };
  }

  const pairs: CribAlignmentPair[] = [];
  const clashes: number[] = [];

  for (let i = 0; i < crib.length; i++) {
    const cipherChar = ciphertext[offset + i] as string;
    const cribChar = crib[i] as string;
    const clash = cipherChar === cribChar;
    if (clash) {
      clashes.push(i);
    }
    pairs.push({
      index: offset + i,
      cipherChar,
      cribChar,
      clash,
    });
  }

  return {
    offset,
    valid: clashes.length === 0,
    clashes,
    pairs,
  };
}

export function findValidCribOffsets(
  rawCiphertext: string,
  rawCrib: string,
): CribAlignment[] {
  const ciphertext = sanitizeAlpha(rawCiphertext);
  const crib = sanitizeAlpha(rawCrib);

  if (!crib.length || crib.length > ciphertext.length) {
    return [];
  }

  const validAlignments: CribAlignment[] = [];
  const maxOffset = ciphertext.length - crib.length;

  for (let offset = 0; offset <= maxOffset; offset++) {
    const alignment = validateCribAlignment(ciphertext, crib, offset);
    if (alignment.valid) {
      validAlignments.push(alignment);
    }
  }

  return validAlignments;
}

function canonicalLoopKey(edgeIndices: number[]): string {
  const sorted = [...edgeIndices].sort((a, b) => a - b);
  return sorted.join(',');
}

function detectLoops(nodes: number[], edges: MenuEdge[]): MenuLoop[] {
  const adj: Map<number, { neighbor: number; edgeIndex: number }[]> = new Map();
  for (const node of nodes) {
    adj.set(node, []);
  }
  edges.forEach((edge, idx) => {
    adj.get(edge.from)?.push({ neighbor: edge.to, edgeIndex: idx });
    adj.get(edge.to)?.push({ neighbor: edge.from, edgeIndex: idx });
  });

  const loops: MenuLoop[] = [];
  const seenEdgeSets = new Set<string>();
  const maxLoops = 24;

  for (let i = 0; i < edges.length && loops.length < maxLoops; i++) {
    for (let j = i + 1; j < edges.length && loops.length < maxLoops; j++) {
      const e1 = edges[i] as MenuEdge;
      const e2 = edges[j] as MenuEdge;
      const sameEndpoints =
        (e1.from === e2.from && e1.to === e2.to) ||
        (e1.from === e2.to && e1.to === e2.from);
      if (sameEndpoints) {
        const key = canonicalLoopKey([i, j]);
        if (!seenEdgeSets.has(key)) {
          seenEdgeSets.add(key);
          const loopNodes = [e1.from, e1.to];
          loops.push({
            nodes: loopNodes,
            letters: loopNodes.map(indexToChar),
            edgeIndices: [i, j],
          });
        }
      }
    }
  }

  const maxDepth = 8;

  for (const startNode of nodes) {
    if (loops.length >= maxLoops) break;

    const visitedNodes = new Set<number>([startNode]);
    const pathNodes: number[] = [startNode];
    const pathEdges: number[] = [];

    const dfs = (current: number) => {
      if (loops.length >= maxLoops) return;
      const neighbors = adj.get(current) ?? [];

      for (const { neighbor, edgeIndex } of neighbors) {
        if (loops.length >= maxLoops) return;
        if (pathEdges.includes(edgeIndex)) continue;

        if (neighbor === startNode && pathEdges.length >= 2) {
          const cycleEdges = [...pathEdges, edgeIndex];
          const key = canonicalLoopKey(cycleEdges);
          if (!seenEdgeSets.has(key)) {
            seenEdgeSets.add(key);
            loops.push({
              nodes: [...pathNodes],
              letters: pathNodes.map(indexToChar),
              edgeIndices: cycleEdges,
            });
          }
          continue;
        }

        if (
          neighbor > startNode &&
          !visitedNodes.has(neighbor) &&
          pathNodes.length < maxDepth
        ) {
          visitedNodes.add(neighbor);
          pathNodes.push(neighbor);
          pathEdges.push(edgeIndex);
          dfs(neighbor);
          pathEdges.pop();
          pathNodes.pop();
          visitedNodes.delete(neighbor);
        }
      }
    };

    dfs(startNode);
  }

  return loops;
}

export function buildMenuGraph(
  rawCiphertext: string,
  rawCrib: string,
  offset: number,
): MenuGraph {
  const ciphertext = sanitizeAlpha(rawCiphertext);
  const crib = sanitizeAlpha(rawCrib);
  const alignment = validateCribAlignment(ciphertext, crib, offset);

  if (!alignment.valid) {
    throw new Error(
      `Invalid crib alignment at offset ${offset} (${alignment.clashes.length} self-encryption clashes)`,
    );
  }

  const nodeSet = new Set<number>();
  const edges: MenuEdge[] = [];
  const adjacency: Record<number, number[]> = {};
  const degrees: Record<number, number> = {};

  for (let i = 0; i < crib.length; i++) {
    const fromChar = crib[i] as string;
    const toChar = ciphertext[offset + i] as string;
    const from = charToIndex(fromChar);
    const to = charToIndex(toChar);

    nodeSet.add(from);
    nodeSet.add(to);

    const edgeIndex = edges.length;
    edges.push({
      from,
      to,
      fromChar,
      toChar,
      stepOffset: offset + i + 1,
      cribIndex: i,
    });

    if (!adjacency[from]) adjacency[from] = [];
    if (!adjacency[to]) adjacency[to] = [];
    adjacency[from].push(edgeIndex);
    adjacency[to].push(edgeIndex);

    degrees[from] = (degrees[from] ?? 0) + 1;
    degrees[to] = (degrees[to] ?? 0) + 1;
  }

  const nodes = Array.from(nodeSet).sort((a, b) => a - b);
  const nodeLetters = nodes.map(indexToChar);
  const loops = detectLoops(nodes, edges);

  const loopParticipation: Record<number, number> = {};
  for (const loop of loops) {
    for (const node of loop.nodes) {
      loopParticipation[node] = (loopParticipation[node] ?? 0) + 1;
    }
  }

  let testRegister = nodes[0] as number;
  let bestScore = -1;

  for (const node of nodes) {
    const deg = degrees[node] ?? 0;
    const loopCount = loopParticipation[node] ?? 0;
    const score = deg * 100 + loopCount * 10;
    if (score > bestScore) {
      bestScore = score;
      testRegister = node;
    }
  }

  return {
    ciphertext,
    crib,
    offset,
    nodes,
    nodeLetters,
    edges,
    adjacency,
    degrees,
    loops,
    testRegister,
    testRegisterLetter: indexToChar(testRegister),
  };
}

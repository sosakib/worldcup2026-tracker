import { describe, it, expect } from 'vitest';
import {
  sideOf,
  r32MatchNumbersForSide,
  buildBracketTree,
  treeConnectorPath,
} from './bracketTreeLayout';

describe('sideOf / r32MatchNumbersForSide', () => {
  it('splits all 16 R32 matches into two disjoint 8-match halves', () => {
    const left = r32MatchNumbersForSide('left');
    const right = r32MatchNumbersForSide('right');
    expect(left).toHaveLength(8);
    expect(right).toHaveLength(8);
    expect(new Set([...left, ...right]).size).toBe(16); // no overlap
    expect(left).toEqual([...left].sort((a, b) => a - b)); // ascending
  });

  it('assigns the known Germany/Paraguay match (74) to the left half via match 89 -> 97 -> 101', () => {
    expect(sideOf(74)).toBe('left');
    expect(sideOf(89)).toBe('left');
    expect(sideOf(97)).toBe('left');
    expect(sideOf(101)).toBe('left');
  });

  it('assigns match 76 to the right half via 91 -> 99 -> 102', () => {
    expect(sideOf(76)).toBe('right');
    expect(sideOf(91)).toBe('right');
    expect(sideOf(99)).toBe('right');
    expect(sideOf(102)).toBe('right');
  });
});

describe('buildBracketTree', () => {
  const left = r32MatchNumbersForSide('left');
  const right = r32MatchNumbersForSide('right');
  const tree = buildBracketTree(left, right);

  it('places left leaves at negative x and right leaves at positive x', () => {
    expect(tree.leafPos(left[0], 'home').x).toBeLessThan(0);
    expect(tree.leafPos(right[0], 'home').x).toBeGreaterThan(0);
  });

  it('tapers each round closer to the center than the last', () => {
    const r32 = Math.abs(tree.nodePos(left[0]).x);
    const r16 = Math.abs(tree.nodePos(89).x);
    const qf = Math.abs(tree.nodePos(97).x);
    const sf = Math.abs(tree.nodePos(101).x);
    expect(r32).toBeGreaterThan(r16);
    expect(r16).toBeGreaterThan(qf);
    expect(qf).toBeGreaterThan(sf);
    expect(sf).toBeGreaterThan(0);
  });

  it('places the Final at the exact horizontal center', () => {
    expect(tree.nodePos(104).x).toBe(0);
  });

  it('places the third-place play-off centered BELOW the Final', () => {
    const final = tree.nodePos(104);
    const third = tree.nodePos(103);
    expect(third.x).toBe(0);
    expect(third.y).toBeGreaterThan(final.y);
    // Stays inside the canvas (waist area), never off the bottom edge
    expect(third.y).toBeLessThan(390);
  });

  it('every node position is finite (no leftover default 0,0 gaps for real matches)', () => {
    for (const n of [...left, ...right, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 104]) {
      const p = tree.nodePos(n);
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }
  });
});

describe('treeConnectorPath', () => {
  it('produces a cubic bezier starting and ending at the given points', () => {
    const d = treeConnectorPath({ x: -100, y: 0 }, { x: 0, y: 40 });
    expect(d.startsWith('M -100 0')).toBe(true);
    expect(d.endsWith('0 40')).toBe(true);
  });
});

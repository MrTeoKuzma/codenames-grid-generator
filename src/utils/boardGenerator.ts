import type {BoardState, StartingPreference, Team, TileMark, TileRole} from '../types/game';

const GRID_SIZE = 5;
const TOTAL_TILES = GRID_SIZE * GRID_SIZE; // 25
const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // excludes ambiguous 0/O/1/I
const CODE_LENGTH = 4;

/**
 * Deterministic PRNG (Mulberry32) so any phone entering the same board code
 * generates the exact same 5×5 layout offline.
 */
function createPRNG(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashCodeSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function generateRandomSeedToken(): string {
  let token = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    const idx = Math.floor(Math.random() * CODE_ALPHABET.length);
    token += CODE_ALPHABET[idx];
  }
  return token;
}

export function buildBoardCode(startingTeam: Team, seedToken: string): string {
  const prefix = startingTeam === 'red' ? 'R' : 'B';
  return `${prefix}-${seedToken.toUpperCase()}`;
}

export function parseBoardCode(raw: string): {startingTeam: Team; seedToken: string} | null {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const match = cleaned.match(/^([RB])-?([A-Z0-9]{2,8})$/);
  if (!match) return null;
  return {
    startingTeam: match[1] === 'R' ? 'red' : 'blue',
    seedToken: match[2],
  };
}

export function generateBoardFromSeed(startingTeam: Team, seedToken: string): BoardState {
  const normalizedToken = seedToken.toUpperCase();
  const code = buildBoardCode(startingTeam, normalizedToken);
  const rand = createPRNG(hashCodeSeed(code));

  const roles: TileRole[] = [
    ...Array<TileRole>(startingTeam === 'red' ? 9 : 8).fill('red'),
    ...Array<TileRole>(startingTeam === 'blue' ? 9 : 8).fill('blue'),
    ...Array<TileRole>(7).fill('bystander'),
    'assassin',
  ];

  // Fisher-Yates shuffle using seeded PRNG
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }

  return {
    code,
    startingTeam,
    roles,
    marks: Array<TileMark>(TOTAL_TILES).fill('unmarked'),
    rotation: 0,
  };
}

export function generateNewBoard(preference: StartingPreference = 'random'): BoardState {
  const startingTeam: Team =
    preference === 'random' ? (Math.random() < 0.5 ? 'red' : 'blue') : preference;
  return generateBoardFromSeed(startingTeam, generateRandomSeedToken());
}

/**
 * Maps a visual grid index (after clockwise rotation) back to the base
 * unrotated array index so marks and roles stay locked together when rotating.
 */
export function getBaseIndexForDisplay(displayIndex: number, rotation: 0 | 1 | 2 | 3): number {
  const r = Math.floor(displayIndex / GRID_SIZE);
  const c = displayIndex % GRID_SIZE;
  const max = GRID_SIZE - 1;

  let baseR = r;
  let baseC = c;

  if (rotation === 1) {
    // Clockwise 90°: display(r, c) comes from base(max - c, r)
    baseR = max - c;
    baseC = r;
  } else if (rotation === 2) {
    // 180°: display(r, c) comes from base(max - r, max - c)
    baseR = max - r;
    baseC = max - c;
  } else if (rotation === 3) {
    // Clockwise 270°: display(r, c) comes from base(c, max - r)
    baseR = c;
    baseC = max - r;
  }

  return baseR * GRID_SIZE + baseC;
}

export function nextCycleMark(current: TileMark): TileMark {
  switch (current) {
    case 'unmarked':
      return 'correct';
    case 'correct':
      return 'wrong';
    case 'wrong':
      return 'flag';
    case 'flag':
      return 'unmarked';
  }
}

export interface BoardSummary {
  redTotal: number;
  blueTotal: number;
  redRemaining: number;
  blueRemaining: number;
  bystandersRemaining: number;
  assassinHit: boolean;
  winner: Team | null;
  flaggedCount: number;
}

export function computeBoardSummary(board: BoardState): BoardSummary {
  let redTotal = 0;
  let blueTotal = 0;
  let redRemaining = 0;
  let blueRemaining = 0;
  let bystandersRemaining = 0;
  let assassinHit = false;
  let flaggedCount = 0;

  for (let i = 0; i < board.roles.length; i++) {
    const role = board.roles[i];
    const mark = board.marks[i];
    const isRevealed = mark === 'correct' || mark === 'wrong';

    if (mark === 'flag') flaggedCount++;

    if (role === 'red') {
      redTotal++;
      if (!isRevealed) redRemaining++;
    } else if (role === 'blue') {
      blueTotal++;
      if (!isRevealed) blueRemaining++;
    } else if (role === 'bystander') {
      if (!isRevealed) bystandersRemaining++;
    } else if (role === 'assassin') {
      if (isRevealed) assassinHit = true;
    }
  }

  let winner: Team | null = null;
  if (!assassinHit) {
    if (redRemaining === 0) winner = 'red';
    else if (blueRemaining === 0) winner = 'blue';
  }

  return {
    redTotal,
    blueTotal,
    redRemaining,
    blueRemaining,
    bystandersRemaining,
    assassinHit,
    winner,
    flaggedCount,
  };
}

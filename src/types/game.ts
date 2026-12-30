export type Team = 'red' | 'blue';

export type TileRole = 'red' | 'blue' | 'bystander' | 'assassin';

export type TileMark = 'unmarked' | 'correct' | 'wrong' | 'flag';

export type MarkTool = 'cycle' | 'correct' | 'wrong' | 'flag' | 'clear';

export type StartingPreference = 'random' | 'red' | 'blue';

export interface BoardState {
  /** Human-readable share code encoding starting team + seed (e.g. R-4821) */
  code: string;
  startingTeam: Team;
  /** Length 25 array in row-major order (base unrotated orientation) */
  roles: TileRole[];
  /** Length 25 array in row-major order matching roles */
  marks: TileMark[];
  /** Quarter turns clockwise: 0, 1 (90°), 2 (180°), 3 (270°) */
  rotation: 0 | 1 | 2 | 3;
}

export interface PersistedAppState {
  board: BoardState;
  history: TileMark[][];
  markTool: MarkTool;
  startingPreference: StartingPreference;
  soundEnabled: boolean;
  theme: 'light' | 'dark';
  colorblindSymbols: boolean;
}

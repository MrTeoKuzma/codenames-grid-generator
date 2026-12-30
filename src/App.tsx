import {
  Check,
  Eraser,
  Eye,
  EyeOff,
  Flag,
  Hash,
  Moon,
  RefreshCw,
  RotateCw,
  Shuffle,
  Skull,
  Sun,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BoardCodeModal} from './components/BoardCodeModal';
import {KeycardGrid} from './components/KeycardGrid';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import type {
  BoardState,
  MarkTool,
  PersistedAppState,
  StartingPreference,
  Team,
  TileMark,
} from './types/game';
import {
  computeBoardSummary,
  generateBoardFromSeed,
  generateNewBoard,
  nextCycleMark,
} from './utils/boardGenerator';
import {
  playAssassinSound,
  playMarkSound,
  playShuffleSound,
  playWinSound,
  triggerHaptic,
} from './utils/sound';

const STORAGE_KEY = 'keycard_codenames_state_v1';
const MAX_HISTORY = 40;

const TOOL_OPTIONS: Array<{
  id: MarkTool;
  label: string;
  shortLabel: string;
  icon: typeof RefreshCw;
}> = [
  {id: 'cycle', label: 'Cycle', shortLabel: 'Cycle', icon: RefreshCw},
  {id: 'correct', label: 'Correct', shortLabel: 'Check', icon: Check},
  {id: 'wrong', label: 'Wrong', shortLabel: 'Miss', icon: X},
  {id: 'flag', label: 'Flag', shortLabel: 'Flag', icon: Flag},
  {id: 'clear', label: 'Erase', shortLabel: 'Erase', icon: Eraser},
];

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function loadInitialState(): PersistedAppState {
  const fallback: PersistedAppState = {
    board: generateNewBoard('random'),
    history: [],
    markTool: 'cycle',
    startingPreference: 'random',
    soundEnabled: true,
    theme: getInitialTheme(),
    colorblindSymbols: true,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (
      !parsed.board ||
      !Array.isArray(parsed.board.roles) ||
      parsed.board.roles.length !== 25 ||
      !Array.isArray(parsed.board.marks) ||
      parsed.board.marks.length !== 25
    ) {
      return fallback;
    }

    return {
      board: {
        ...parsed.board,
        rotation: ([0, 1, 2, 3].includes(parsed.board.rotation)
          ? parsed.board.rotation
          : 0) as 0 | 1 | 2 | 3,
      },
      history: Array.isArray(parsed.history) ? parsed.history.slice(-MAX_HISTORY) : [],
      markTool:
        parsed.markTool && ['cycle', 'correct', 'wrong', 'flag', 'clear'].includes(parsed.markTool)
          ? parsed.markTool
          : 'cycle',
      startingPreference:
        parsed.startingPreference && ['random', 'red', 'blue'].includes(parsed.startingPreference)
          ? parsed.startingPreference
          : 'random',
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : getInitialTheme(),
      colorblindSymbols:
        typeof parsed.colorblindSymbols === 'boolean' ? parsed.colorblindSymbols : true,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialRef = useRef<PersistedAppState | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadInitialState();
  }

  const [board, setBoard] = useState<BoardState>(initialRef.current.board);
  const [history, setHistory] = useState<TileMark[][]>(initialRef.current.history);
  const [previousBoard, setPreviousBoard] = useState<BoardState | null>(null);
  const [markTool, setMarkTool] = useState<MarkTool>(initialRef.current.markTool);
  const [startingPreference, setStartingPreference] = useState<StartingPreference>(
    initialRef.current.startingPreference,
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialRef.current.soundEnabled);
  const [theme, setTheme] = useState<'light' | 'dark'>(initialRef.current.theme);
  const [colorblindSymbols, setColorblindSymbols] = useState<boolean>(
    initialRef.current.colorblindSymbols,
  );
  const [isHidden, setIsHidden] = useState(false);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);

  const summary = useMemo(() => computeBoardSummary(board), [board]);
  const hasAnyMark = useMemo(() => board.marks.some((m) => m !== 'unmarked'), [board.marks]);

  // Sync theme class and browser status bar color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#12151A' : '#F4F2EC');
    }
  }, [theme]);

  // Persist state locally for instant resume & offline play
  useEffect(() => {
    const payload: PersistedAppState = {
      board,
      history,
      markTool,
      startingPreference,
      soundEnabled,
      theme,
      colorblindSymbols,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota or storage restriction errors
    }
  }, [board, history, markTool, startingPreference, soundEnabled, theme, colorblindSymbols]);

  const handleTileTap = useCallback(
    (baseIndex: number) => {
      const currentMark = board.marks[baseIndex];
      let nextMark: TileMark = currentMark;

      if (markTool === 'cycle') {
        nextMark = nextCycleMark(currentMark);
      } else if (markTool === 'clear') {
        nextMark = 'unmarked';
      } else {
        // Direct brush mode: tapping a tile that already has the active mark clears it
        nextMark = currentMark === markTool ? 'unmarked' : markTool;
      }

      if (nextMark === currentMark) return;

      const updatedMarks = [...board.marks];
      updatedMarks[baseIndex] = nextMark;
      const nextBoard = {...board, marks: updatedMarks};
      const nextSummary = computeBoardSummary(nextBoard);

      setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), board.marks]);
      setPreviousBoard(null);
      setBoard(nextBoard);

      // Audio & tactile feedback
      const tileRole = board.roles[baseIndex];
      if (nextSummary.assassinHit && !summary.assassinHit) {
        playAssassinSound(soundEnabled);
        triggerHaptic([30, 40, 60]);
      } else if (nextSummary.winner && !summary.winner) {
        playWinSound(soundEnabled);
        triggerHaptic([15, 30, 20]);
      } else {
        playMarkSound(nextMark, soundEnabled);
        triggerHaptic(tileRole === 'assassin' ? 25 : 10);
      }
    },
    [board, markTool, soundEnabled, summary.assassinHit, summary.winner],
  );

  const handleNewBoard = useCallback(
    (overridePref?: StartingPreference) => {
      const pref = overridePref ?? startingPreference;
      setPreviousBoard(board);
      setHistory([]);
      setBoard(generateNewBoard(pref));
      setIsHidden(false);
      playShuffleSound(soundEnabled);
      triggerHaptic(14);
    },
    [board, startingPreference, soundEnabled],
  );

  const handleLoadCode = useCallback(
    (team: Team, seedToken: string) => {
      setPreviousBoard(board);
      setHistory([]);
      setBoard(generateBoardFromSeed(team, seedToken));
      setIsHidden(false);
      playShuffleSound(soundEnabled);
      triggerHaptic(14);
    },
    [board, soundEnabled],
  );

  const handleRotate = useCallback(() => {
    setBoard((prev) => ({
      ...prev,
      rotation: ((prev.rotation + 1) % 4) as 0 | 1 | 2 | 3,
    }));
    triggerHaptic(8);
  }, []);

  const handleClearMarks = useCallback(() => {
    if (!hasAnyMark) return;
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), board.marks]);
    setPreviousBoard(null);
    setBoard((prev) => ({
      ...prev,
      marks: Array<TileMark>(25).fill('unmarked'),
    }));
    playMarkSound('unmarked', soundEnabled);
    triggerHaptic(10);
  }, [board.marks, hasAnyMark, soundEnabled]);

  const handleUndo = useCallback(() => {
    if (history.length > 0) {
      const previousMarks = history[history.length - 1];
      setHistory((prev) => prev.slice(0, -1));
      setBoard((prev) => ({...prev, marks: previousMarks}));
      triggerHaptic(8);
      return;
    }
    if (previousBoard) {
      setBoard(previousBoard);
      setPreviousBoard(null);
      triggerHaptic(8);
    }
  }, [history, previousBoard]);

  const canUndo = history.length > 0 || previousBoard !== null;

  return (
    <div className="min-h-dvh bg-[#F4F2EC] text-[#181A1F] transition-colors dark:bg-[#12151A] dark:text-[#F2F1ED]">
      {/* Compact Sticky Header (<= 56px height) */}
      <header className="sticky top-0 z-30 border-b border-[#E4E0D6] bg-[#F4F2EC]/95 backdrop-blur-md pt-safe dark:border-[#242934] dark:bg-[#12151A]/95">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <h1 className="font-display text-lg font-bold tracking-tight text-[#181A1F] whitespace-nowrap shrink-0 dark:text-white">
            Keycard
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setIsCodeModalOpen(true)}
              aria-label="Board code and rules"
              title="Board code and rules"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#4B505B] transition-colors hover:bg-black/6 hover:text-[#181A1F] dark:text-[#9CA3B0] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Hash className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              title={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#4B505B] transition-colors hover:bg-black/6 hover:text-[#181A1F] dark:text-[#9CA3B0] dark:hover:bg-white/10 dark:hover:text-white"
            >
              {soundEnabled ? (
                <Volume2 className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              title={theme === 'light' ? 'Dark theme' : 'Light theme'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#4B505B] transition-colors hover:bg-black/6 hover:text-[#181A1F] dark:text-[#9CA3B0] dark:hover:bg-white/10 dark:hover:text-white"
            >
              {theme === 'light' ? (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-4 pb-safe sm:px-6 sm:py-7 lg:py-10">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,540px)_minmax(280px,1fr)] lg:gap-10">
          {/* Left / Primary Column: Score strip + 5×5 Keycard Grid */}
          <section className="flex flex-col gap-3.5 sm:gap-4" aria-label="Game board">
            {/* Clean Unboxed Remaining Agent Strip */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-baseline gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#C83232]" aria-hidden="true" />
                <span className="text-sm font-medium text-[#5C616B] dark:text-[#9CA3B0]">Red</span>
                <span className="font-mono text-2xl font-semibold tabular-nums text-[#C83232] dark:text-[#EE6262]">
                  {summary.redRemaining}
                </span>
                <span className="text-xs text-[#7D828D] tabular-nums dark:text-[#78808F]">
                  / {summary.redTotal}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#5C616B] dark:text-[#9CA3B0]">
                <Skull className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="whitespace-nowrap">
                  {summary.assassinHit ? 'Assassin hit' : `${board.startingTeam === 'red' ? 'Red' : 'Blue'} starts`}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-xs text-[#7D828D] tabular-nums dark:text-[#78808F]">
                  / {summary.blueTotal}
                </span>
                <span className="font-mono text-2xl font-semibold tabular-nums text-[#1D62B5] dark:text-[#5B9EF2]">
                  {summary.blueRemaining}
                </span>
                <span className="text-sm font-medium text-[#5C616B] dark:text-[#9CA3B0]">Blue</span>
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#1D62B5]" aria-hidden="true" />
              </div>
            </div>

            {/* Outcome Banner (only shown on win or assassin trigger) */}
            {(summary.assassinHit || summary.winner) && (
              <div
                role="status"
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                  summary.assassinHit
                    ? 'border-[#181A1F]/20 bg-[#181A1F] text-[#F4F2EC] dark:border-[#3A4150] dark:bg-[#232833]'
                    : summary.winner === 'red'
                      ? 'border-[#C83232]/25 bg-[#C83232]/10 text-[#9E1F1F] dark:border-[#EE6262]/30 dark:bg-[#C83232]/20 dark:text-[#FFD4D4]'
                      : 'border-[#1D62B5]/25 bg-[#1D62B5]/10 text-[#144785] dark:border-[#5B9EF2]/30 dark:bg-[#1D62B5]/20 dark:text-[#D5E7FF]'
                }`}
              >
                <span className="font-semibold">
                  {summary.assassinHit
                    ? 'Assassin hit — game over'
                    : summary.winner === 'red'
                      ? 'Red team found all agents'
                      : 'Blue team found all agents'}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold underline underline-offset-2 hover:opacity-80 whitespace-nowrap"
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNewBoard()}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                      summary.assassinHit
                        ? 'bg-[#F4F2EC] text-[#181A1F]'
                        : 'bg-[#181A1F] text-white dark:bg-[#F4F2EC] dark:text-[#181A1F]'
                    }`}
                  >
                    New board
                  </button>
                </div>
              </div>
            )}

            {/* 5×5 Keycard Grid */}
            <KeycardGrid
              board={board}
              isHidden={isHidden}
              showSymbols={colorblindSymbols}
              onTileTap={handleTileTap}
              onReveal={() => setIsHidden(false)}
            />

            {/* Quick Quiet Metadata Line Below Board */}
            <div className="flex items-center justify-between px-1 text-xs text-[#6B707B] dark:text-[#8E96A4]">
              <button
                type="button"
                onClick={() => setIsCodeModalOpen(true)}
                className="font-mono hover:text-[#181A1F] hover:underline underline-offset-2 dark:hover:text-white"
              >
                Code {board.code}
              </button>
              <span className="tabular-nums">
                {summary.bystandersRemaining} bystanders left
                {summary.flaggedCount > 0 ? ` · ${summary.flaggedCount} flagged` : ''}
              </span>
            </div>
          </section>

          {/* Right / Bottom Thumb-Zone Controls */}
          <aside className="flex flex-col gap-5 lg:pt-11" aria-label="Board controls">
            {/* Mark Mode Segmented Control */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#5C616B] dark:text-[#9CA3B0]">
                  Tap action
                </span>
                <span className="text-xs text-[#7D828D] dark:text-[#78808F]">
                  {markTool === 'cycle'
                    ? 'Cycles check → miss → flag'
                    : markTool === 'clear'
                      ? 'Tap to clear mark'
                      : `Tap to toggle ${markTool}`}
                </span>
              </div>

              <div
                className="grid grid-cols-5 gap-1 rounded-xl bg-[#E8E4DA] p-1 dark:bg-[#1E232D]"
                role="radiogroup"
                aria-label="Tap mark mode"
              >
                {TOOL_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = markTool === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setMarkTool(option.id);
                        triggerHaptic(6);
                      }}
                      className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#181A1F] shadow-sm dark:bg-[#2E3543] dark:text-white'
                          : 'text-[#5C616B] hover:text-[#181A1F] dark:text-[#9CA3B0] dark:hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                      <span>{option.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary & Quick Board Actions */}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleNewBoard()}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#181A1F] px-5 py-3 text-sm font-semibold text-[#F4F2EC] shadow-sm transition-all hover:bg-[#2A2E38] active:scale-[0.98] dark:bg-[#F4F2EC] dark:text-[#181A1F] dark:hover:bg-[#E2DFD7]"
              >
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                <span>New board</span>
              </button>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={handleRotate}
                  className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-[#DDD8CC] bg-white px-2 py-2 text-[11px] font-medium text-[#181A1F] transition-colors hover:bg-[#FAF9F5] active:scale-[0.97] dark:border-[#2C323E] dark:bg-[#1B1F27] dark:text-[#E5E7EB] dark:hover:bg-[#232833]"
                >
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">Rotate</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsHidden((prev) => !prev)}
                  className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-[#DDD8CC] bg-white px-2 py-2 text-[11px] font-medium text-[#181A1F] transition-colors hover:bg-[#FAF9F5] active:scale-[0.97] dark:border-[#2C323E] dark:bg-[#1B1F27] dark:text-[#E5E7EB] dark:hover:bg-[#232833]"
                >
                  {isHidden ? (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="whitespace-nowrap">{isHidden ? 'Show' : 'Hide'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo}
                  className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-[#DDD8CC] bg-white px-2 py-2 text-[11px] font-medium text-[#181A1F] transition-colors hover:bg-[#FAF9F5] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C323E] dark:bg-[#1B1F27] dark:text-[#E5E7EB] dark:hover:bg-[#232833]"
                >
                  <Undo2 className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">Undo</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearMarks}
                  disabled={!hasAnyMark}
                  className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-[#DDD8CC] bg-white px-2 py-2 text-[11px] font-medium text-[#181A1F] transition-colors hover:bg-[#FAF9F5] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C323E] dark:bg-[#1B1F27] dark:text-[#E5E7EB] dark:hover:bg-[#232833]"
                >
                  <Eraser className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">Reset</span>
                </button>
              </div>
            </div>

            {/* Starting Team Preference */}
            <div className="border-t border-[#E4E0D6] pt-4 dark:border-[#242934]">
              <div className="mb-2 text-xs font-semibold text-[#5C616B] dark:text-[#9CA3B0]">
                Starting team for next board
              </div>
              <div
                className="grid grid-cols-3 gap-1 rounded-xl bg-[#E8E4DA] p-1 dark:bg-[#1E232D]"
                role="radiogroup"
                aria-label="Starting team preference"
              >
                {(
                  [
                    {id: 'random', label: 'Random'},
                    {id: 'red', label: 'Red (9)'},
                    {id: 'blue', label: 'Blue (9)'},
                  ] as const
                ).map((opt) => {
                  const active = startingPreference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setStartingPreference(opt.id)}
                      className={`min-h-[40px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#181A1F] shadow-sm dark:bg-[#2E3543] dark:text-white'
                          : 'text-[#5C616B] hover:text-[#181A1F] dark:text-[#9CA3B0] dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Clean toggle row for colorblind corner symbols & code dialog */}
              <div className="mt-4 flex items-center justify-between text-xs text-[#5C616B] dark:text-[#9CA3B0]">
                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 select-none">
                  <input
                    type="checkbox"
                    checked={colorblindSymbols}
                    onChange={(e) => setColorblindSymbols(e.target.checked)}
                    className="h-4 w-4 rounded border-[#C4B89D] accent-[#181A1F] dark:accent-[#F4F2EC]"
                  />
                  <span>Corner symbols for contrast</span>
                </label>

                <button
                  type="button"
                  onClick={() => setIsCodeModalOpen(true)}
                  className="font-medium text-[#181A1F] underline underline-offset-2 hover:opacity-75 whitespace-nowrap dark:text-[#E5E7EB]"
                >
                  Share / rules
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <BoardCodeModal
        isOpen={isCodeModalOpen}
        currentCode={board.code}
        startingTeam={board.startingTeam}
        onClose={() => setIsCodeModalOpen(false)}
        onLoadCode={handleLoadCode}
      />

      <OfflineIndicator />
    </div>
  );
}

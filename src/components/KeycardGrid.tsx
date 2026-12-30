import {Check, Eye, Flag, Skull, X} from 'lucide-react';
import type {BoardState, TileMark, TileRole} from '../types/game';
import {getBaseIndexForDisplay} from '../utils/boardGenerator';

interface KeycardGridProps {
  board: BoardState;
  isHidden: boolean;
  showSymbols: boolean;
  onTileTap: (baseIndex: number) => void;
  onReveal: () => void;
}

const ROLE_SURFACE: Record<TileRole, string> = {
  red: 'bg-[#C83232] text-white border-[#A52424] dark:bg-[#C93A3A] dark:border-[#9E2828]',
  blue: 'bg-[#1D62B5] text-white border-[#154A8A] dark:bg-[#266FC7] dark:border-[#1B5399]',
  bystander:
    'bg-[#DDD4BE] text-[#3E372A] border-[#C4B89D] dark:bg-[#6E675B] dark:text-[#F4F0E8] dark:border-[#595349]',
  assassin:
    'bg-[#1B1E24] text-[#F4F2EC] border-[#0E1014] dark:bg-[#0D0F13] dark:text-[#F4F2EC] dark:border-[#373D4A]',
};

const ROLE_LABEL: Record<TileRole, string> = {
  red: 'Red agent',
  blue: 'Blue agent',
  bystander: 'Bystander',
  assassin: 'Assassin',
};

const MARK_LABEL: Record<TileMark, string> = {
  unmarked: 'unmarked',
  correct: 'marked correct',
  wrong: 'marked wrong',
  flag: 'flagged',
};

function CornerRoleGlyph({role}: {role: TileRole}) {
  if (role === 'red') {
    return (
      <span
        className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-white/45 sm:h-3 sm:w-3"
        aria-hidden="true"
      />
    );
  }
  if (role === 'blue') {
    return (
      <span
        className="h-2.5 w-2.5 rounded-full border-2 border-white/55 sm:h-3 sm:w-3"
        aria-hidden="true"
      />
    );
  }
  if (role === 'bystander') {
    return (
      <span
        className="h-[3px] w-3 rounded-full bg-[#3E372A]/35 dark:bg-[#F4F0E8]/45 sm:w-3.5"
        aria-hidden="true"
      />
    );
  }
  return <Skull className="h-3.5 w-3.5 text-[#F4F2EC]/70 sm:h-4 sm:w-4" aria-hidden="true" />;
}

export function KeycardGrid({
  board,
  isHidden,
  showSymbols,
  onTileTap,
  onReveal,
}: KeycardGridProps) {
  const edgeBarColor =
    board.startingTeam === 'red'
      ? 'bg-[#C83232] dark:bg-[#D94343]'
      : 'bg-[#1D62B5] dark:bg-[#317CE0]';

  return (
    <div className="relative mx-auto w-full select-none">
      {/* Matte outer key card frame with classic starting-team edge indicators */}
      <div className="relative rounded-2xl bg-white p-4 shadow-[0_6px_28px_rgba(24,26,31,0.08)] border border-[#E2DED4] sm:rounded-3xl sm:p-5 dark:bg-[#1B1F27] dark:border-[#2C323E] dark:shadow-[0_10px_32px_rgba(0,0,0,0.42)]">
        {/* Four starting-team edge lights */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 left-1/2 h-1.5 w-16 -translate-x-1/2 rounded-full transition-colors duration-200 sm:top-2 sm:w-20 ${edgeBarColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 left-1/2 h-1.5 w-16 -translate-x-1/2 rounded-full transition-colors duration-200 sm:bottom-2 sm:w-20 ${edgeBarColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-1.5 top-1/2 h-16 w-1.5 -translate-y-1/2 rounded-full transition-colors duration-200 sm:left-2 sm:h-20 ${edgeBarColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute right-1.5 top-1/2 h-16 w-1.5 -translate-y-1/2 rounded-full transition-colors duration-200 sm:right-2 sm:h-20 ${edgeBarColor}`}
        />

        {/* 5×5 Interactive Grid */}
        <div
          className="grid grid-cols-5 gap-2 sm:gap-2.5"
          role="grid"
          aria-label={`Codenames 5 by 5 key card, ${board.startingTeam} starts`}
        >
          {Array.from({length: 25}, (_, displayIndex) => {
            const baseIndex = getBaseIndexForDisplay(displayIndex, board.rotation);
            const role = board.roles[baseIndex];
            const mark = board.marks[baseIndex];
            const row = Math.floor(displayIndex / 5) + 1;
            const col = (displayIndex % 5) + 1;

            const isCorrect = mark === 'correct';
            const isWrong = mark === 'wrong';
            const isFlag = mark === 'flag';
            const isLightSurface = role === 'bystander';

            return (
              <button
                key={`${board.code}-${displayIndex}`}
                type="button"
                role="gridcell"
                onClick={() => onTileTap(baseIndex)}
                aria-label={`Row ${row}, column ${col}: ${ROLE_LABEL[role]}, ${MARK_LABEL[mark]}`}
                className={[
                  'group relative aspect-square w-full overflow-hidden rounded-xl border transition-[transform,opacity,box-shadow] duration-150 active:scale-[0.93] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#181A1F] dark:focus-visible:ring-[#F4F2EC] dark:focus-visible:ring-offset-[#1B1F27] sm:rounded-2xl',
                  ROLE_SURFACE[role],
                  isCorrect ? 'opacity-45 shadow-none' : 'shadow-[0_2px_0_rgba(0,0,0,0.16)]',
                  isWrong ? 'opacity-65 shadow-none' : '',
                  isWrong ? (isLightSurface ? 'hatch-wrong-light' : 'hatch-wrong') : '',
                  isFlag ? 'ring-3 ring-amber-400 ring-offset-1 ring-offset-white dark:ring-offset-[#1B1F27]' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {/* Unmarked corner accessibility emblem */}
                {showSymbols && mark === 'unmarked' && (
                  <span className="pointer-events-none absolute top-1.5 left-1.5 flex items-center justify-center sm:top-2 sm:left-2">
                    <CornerRoleGlyph role={role} />
                  </span>
                )}

                {/* Center Assassin skull when unmarked so it stands out immediately */}
                {role === 'assassin' && mark === 'unmarked' && (
                  <span className="pointer-events-none flex h-full w-full items-center justify-center">
                    <Skull
                      className="h-6 w-6 text-[#F4F2EC]/85 sm:h-8 sm:w-8"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                )}

                {/* Mark Overlay: Correct */}
                {isCorrect && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full sm:h-10 sm:w-10 ${
                        isLightSurface
                          ? 'bg-[#3E372A]/85 text-[#F4F2EC]'
                          : 'bg-white/95 text-[#181A1F]'
                      }`}
                    >
                      <Check className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={3} aria-hidden="true" />
                    </span>
                  </span>
                )}

                {/* Mark Overlay: Wrong */}
                {isWrong && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full sm:h-10 sm:w-10 ${
                        isLightSurface
                          ? 'bg-[#181A1F] text-white'
                          : 'bg-[#181A1F]/90 text-white border border-white/40'
                      }`}
                    >
                      <X className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={3} aria-hidden="true" />
                    </span>
                  </span>
                )}

                {/* Mark Overlay: Flag / Plan Clue */}
                {isFlag && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-[#181A1F] shadow-sm sm:h-9 sm:w-9">
                      <Flag className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Privacy Shield Overlay for Spymasters */}
        {isHidden && (
          <button
            type="button"
            onClick={onReveal}
            aria-label="Reveal key card"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#181A1F] px-6 text-center text-[#F4F2EC] transition-opacity duration-200 sm:rounded-3xl dark:bg-[#0D1015]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
              <Eye className="h-6 w-6 text-[#F4F2EC]" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold tracking-tight">Keycard hidden</p>
              <p className="mt-1 text-sm text-[#B2B7C2]">Tap anywhere to reveal</p>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}

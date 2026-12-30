import {Check, Copy, X} from 'lucide-react';
import {type FormEvent, useState} from 'react';
import {parseBoardCode} from '../utils/boardGenerator';
import type {Team} from '../types/game';

interface BoardCodeModalProps {
  isOpen: boolean;
  currentCode: string;
  startingTeam: Team;
  onClose: () => void;
  onLoadCode: (startingTeam: Team, seedToken: string) => void;
}

export function BoardCodeModal({
  isOpen,
  currentCode,
  startingTeam,
  onClose,
  onLoadCode,
}: BoardCodeModalProps) {
  const [inputCode, setInputCode] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback: ignore silently if clipboard API unavailable
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseBoardCode(inputCode);
    if (!parsed) {
      setError('Enter a valid code starting with R or B (for example, R-482K).');
      return;
    }
    setError('');
    onLoadCode(parsed.startingTeam, parsed.seedToken);
    setInputCode('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-code-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl dark:bg-[#1B1F27] dark:text-[#F4F2EC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="board-code-title"
              className="font-display text-lg font-bold text-[#181A1F] dark:text-white"
            >
              Board code &amp; rules
            </h2>
            <p className="mt-1 text-sm text-[#5C616B] dark:text-[#9CA3B0]">
              Share this code so another phone generates the exact same grid offline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5C616B] hover:bg-black/5 dark:text-[#9CA3B0] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Code */}
        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#E2DED4] bg-[#F8F6F2] px-4 py-3 dark:border-[#2C323E] dark:bg-[#13161C]">
          <div>
            <div className="text-xs text-[#5C616B] dark:text-[#9CA3B0]">
              Current board · {startingTeam === 'red' ? 'Red' : 'Blue'} starts
            </div>
            <div className="mt-0.5 font-mono text-xl font-semibold tracking-wider text-[#181A1F] dark:text-white">
              {currentCode}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181A1F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2B2F39] whitespace-nowrap shrink-0 dark:bg-[#F4F2EC] dark:text-[#181A1F] dark:hover:bg-[#E2DFD7]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Load Code Form */}
        <form onSubmit={handleSubmit} className="mt-5">
          <label
            htmlFor="seed-input"
            className="block text-sm font-medium text-[#181A1F] dark:text-[#E5E7EB]"
          >
            Load a friend&apos;s code
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="seed-input"
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value.toUpperCase());
                if (error) setError('');
              }}
              placeholder="e.g. R-7K2M"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className="min-h-[44px] flex-1 rounded-xl border border-[#D4CFC3] bg-white px-3.5 font-mono text-sm text-[#181A1F] placeholder:text-[#8E939E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#181A1F] dark:border-[#343B49] dark:bg-[#13161C] dark:text-white dark:focus-visible:ring-[#F4F2EC]"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#181A1F] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2B2F39] whitespace-nowrap shrink-0 dark:bg-[#F4F2EC] dark:text-[#181A1F] dark:hover:bg-[#E2DFD7]"
            >
              Load
            </button>
          </div>
          {error && <p className="mt-2 text-xs text-[#C83232] dark:text-[#F06D6D]">{error}</p>}
        </form>

        {/* Official Codenames Key Rules Summary */}
        <div className="mt-6 border-t border-[#E6E2D8] pt-4 text-xs leading-relaxed text-[#5C616B] dark:border-[#2C323E] dark:text-[#9CA3B0]">
          <p className="font-semibold text-[#181A1F] dark:text-[#E5E7EB]">
            Standard 5×5 key card rules
          </p>
          <p className="mt-1.5">
            9 tiles for the starting team (shown by the colored edge bars), 8 for the opposing team,
            7 innocent bystanders, and 1 black assassin.
          </p>
          <p className="mt-1.5">
            In <strong>Cycle</strong> mode, tap any square to move through unmarked, correct (✓),
            wrong (✕), and flagged. Or pick a specific mark tool below the grid.
          </p>
        </div>
      </div>
    </div>
  );
}

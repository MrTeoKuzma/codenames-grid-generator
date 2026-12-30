import {Download, Share, PlusSquare, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181A1F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2B2F39] active:scale-[0.98] whitespace-nowrap shrink-0 dark:bg-[#F4F2EC] dark:text-[#181A1F] dark:hover:bg-[#E2DFD7]"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181A1F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2B2F39] active:scale-[0.98] whitespace-nowrap shrink-0 dark:bg-[#F4F2EC] dark:text-[#181A1F] dark:hover:bg-[#E2DFD7]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl dark:bg-[#1C2028] dark:text-[#F4F2EC]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="ios-install-title"
                    className="font-display text-lg font-bold text-[#181A1F] dark:text-white"
                  >
                    Add to Home Screen
                  </h2>
                  <p className="mt-1 text-sm text-[#5C616B] dark:text-[#9CA3B0]">
                    Install Keycard on your iPhone or iPad for instant offline access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5C616B] hover:bg-black/5 dark:text-[#9CA3B0] dark:hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <ol className="mt-5 space-y-3 text-sm text-[#181A1F] dark:text-[#E5E7EB]">
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F2EC] text-[#181A1F] dark:bg-[#272C36] dark:text-white">
                    <Share className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F2EC] text-[#181A1F] dark:bg-[#272C36] dark:text-white">
                    <PlusSquare className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    Scroll down and select <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#181A1F] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2B2F39] dark:bg-[#F4F2EC] dark:text-[#181A1F] dark:hover:bg-[#E2DFD7]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

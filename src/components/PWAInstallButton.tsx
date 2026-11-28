import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
  alwaysShowGuideFallback?: boolean;
}

export function PWAInstallButton({
  variant = 'compact',
  alwaysShowGuideFallback = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress automatically when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  // In compact header mode, render when browser supports prompt, on iOS, or when fallback is explicitly requested
  if (!isInstallable && !isIOS && !alwaysShowGuideFallback) {
    return null;
  }

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Install Hunter's System App"
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#22D3EE]/50 bg-[#102636] px-2.5 text-xs font-semibold text-[#67E8F9] transition-colors hover:bg-[#163449]"
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Install</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#22D3EE]/45 bg-[#102636] px-3.5 py-2.5 text-xs font-semibold text-[#67E8F9] transition-colors hover:border-[#22D3EE]/75 hover:bg-[#153349]"
        >
          <span className="flex items-center gap-2">
            <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isInstallable ? 'Install HunterOS App' : 'Install to Home Screen'}</span>
          </span>
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#22D3EE]/40 bg-[#0B121C] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                  Standalone App Install
                </p>
                <h3
                  id="pwa-install-guide-title"
                  className="font-display mt-1 text-base font-bold text-white"
                >
                  {isIOS ? 'Install on iPhone / iPad' : 'Install on Android Chrome'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowGuide(false)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#9FB0C2] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
                <li>
                  1. Tap the <strong className="text-white">Share</strong> button in Safari.
                </li>
                <li>
                  2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                </li>
                <li>
                  3. Open <strong className="text-[#67E8F9]">HunterOS</strong> from your home screen
                  for full-screen mode without browser bars.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
                <li>
                  1. Open this app directly in <strong className="text-white">Google Chrome</strong>{' '}
                  (not inside an embedded preview frame).
                </li>
                <li>
                  2. Tap the <strong className="text-white">⋮ Menu</strong> in the top-right corner
                  and choose <strong className="text-white">Install app</strong> or{' '}
                  <strong className="text-white">Add to Home screen</strong>.
                </li>
                <li>
                  3. Launch <strong className="text-[#67E8F9]">HunterOS</strong> from your home
                  screen — it runs full-screen with offline support.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full cursor-pointer rounded-lg border border-[#22D3EE]/50 bg-[#12293A] py-2 text-xs font-semibold text-[#67E8F9] hover:bg-[#19384F]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

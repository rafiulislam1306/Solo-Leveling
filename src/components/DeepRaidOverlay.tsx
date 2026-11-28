import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Coins, ShieldAlert, Sparkles, Sun, Swords } from 'lucide-react';
import { DAILY_CORE_CONSTANTS, calculateDeepRaidGold } from '../logic/dailyCoreEngine';
import { formatCountdownMMSS, getRemainingSecondsFromTimer } from '../logic/systemOsEngine';
import {
  WakeLockSentinelLike,
  acquireScreenWakeLock,
  releaseScreenWakeLock,
} from '../logic/backgroundRuntime';
import { CircularProgressRing, SystemButton, SystemDivider } from './SystemComponents';
import dungeonPortalImg from '../assets/images/dungeon_gate_portal_1795812025664.jpg';

interface DeepRaidOverlayProps {
  startedAt: number;
  durationMinutes: number;
  dungeonTitle: string | null;
  activeFloorTitle?: string | null;
  intFocusMultiplier?: number;
  goldRushActive?: boolean;
  wakeLockEnabled?: boolean;
  onCompleteRaid: (focusedMinutes: number) => void;
  onConfirmBailout: (elapsedMinutes: number, reason: string) => void;
}

const MIN_HONEST_LOG_MINUTES = 15;

export function DeepRaidOverlay({
  startedAt,
  durationMinutes,
  dungeonTitle,
  activeFloorTitle = null,
  intFocusMultiplier = 1,
  goldRushActive = false,
  wakeLockEnabled = true,
  onCompleteRaid,
  onConfirmBailout,
}: DeepRaidOverlayProps) {
  const targetSeconds = Math.max(60, Math.round(durationMinutes * 60));
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [movementAlert, setMovementAlert] = useState(false);
  const [showBailout, setShowBailout] = useState(false);
  const [bailoutCountdown, setBailoutCountdown] = useState<number>(
    DAILY_CORE_CONSTANTS.BAILOUT_COUNTDOWN_SECONDS,
  );
  const [bailoutReason, setBailoutReason] = useState('');
  const [completedTriggered, setCompletedTriggered] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Keep screen awake during active Deep Raid (re-acquires cleanly when tab returns)
  useEffect(() => {
    if (!wakeLockEnabled) {
      setWakeLockActive(false);
      return;
    }
    let cancelled = false;
    const requestLock = async () => {
      const sentinel = await acquireScreenWakeLock();
      if (cancelled) {
        await releaseScreenWakeLock(sentinel);
        return;
      }
      wakeLockRef.current = sentinel;
      setWakeLockActive(Boolean(sentinel));
      sentinel?.addEventListener?.('release', () => {
        if (!cancelled) setWakeLockActive(false);
      });
    };

    void requestLock();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      void releaseScreenWakeLock(wakeLockRef.current);
      wakeLockRef.current = null;
    };
  }, [wakeLockEnabled]);

  const remainingSeconds = getRemainingSecondsFromTimer(startedAt, targetSeconds, nowMs);
  const elapsedSeconds = Math.max(0, targetSeconds - remainingSeconds);
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);

  useEffect(() => {
    if (remainingSeconds === 0 && !completedTriggered) {
      setCompletedTriggered(true);
      onCompleteRaid(durationMinutes);
    }
  }, [remainingSeconds, completedTriggered, durationMinutes, onCompleteRaid]);

  useEffect(() => {
    const triggerWarning = () => setMovementAlert(true);
    const handleVisibility = () => {
      if (document.hidden) triggerWarning();
    };
    window.addEventListener('blur', triggerWarning);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', triggerWarning);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!showBailout || bailoutCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setBailoutCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showBailout, bailoutCountdown]);

  const effectiveGoldMult = intFocusMultiplier * (goldRushActive ? 2 : 1);
  const goldMintedSoFar = Math.round(calculateDeepRaidGold(elapsedMinutes) * effectiveGoldMult);
  const fullRaidFocusGold = Math.round(
    calculateDeepRaidGold(durationMinutes) * effectiveGoldMult,
  );
  const fullRaidTotalGold = DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD + fullRaidFocusGold;
  const progress = targetSeconds > 0 ? elapsedSeconds / targetSeconds : 0;
  const canFinishEarlyHonest = elapsedMinutes >= MIN_HONEST_LOG_MINUTES;

  const openBailout = () => {
    setBailoutCountdown(DAILY_CORE_CONSTANTS.BAILOUT_COUNTDOWN_SECONDS);
    setBailoutReason('');
    setShowBailout(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dungeon Raid Focus Lock"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#05080E] p-5 transition-colors ${
        movementAlert ? 'ring-4 ring-inset ring-[#EF4444]' : ''
      }`}
    >
      {/* Cinematic Dungeon Gate Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src={dungeonPortalImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-28"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080E]/88 via-[#05080E]/80 to-[#05080E]" />
      </div>

      <div className="rpg-panel rpg-panel-cyan relative z-10 flex w-full max-w-md flex-col gap-5 rounded-xl p-6 sm:p-7">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-[#22D3EE]">
            Dungeon Raid Focus Lock · {durationMinutes}m
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-white">
            {dungeonTitle ? dungeonTitle : 'Deep Focus Isolation'}
          </h2>
          {activeFloorTitle && (
            <p className="mt-1.5 rounded-lg border border-[#22D3EE]/25 bg-[#0A1622] px-3 py-1.5 text-xs text-[#CBD5E1]">
              <span className="font-semibold text-[#67E8F9]">Current Floor:</span> {activeFloorTitle}
            </p>
          )}
          {goldRushActive && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#FDE047]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gold Rush Elixir Active · 2x Focus Gold</span>
            </p>
          )}
          {wakeLockActive && (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#67E8F9]/90">
              <Sun className="h-3 w-3" aria-hidden="true" />
              <span>Screen Wake Lock Active</span>
            </p>
          )}
        </div>

        {movementAlert && (
          <div
            role="alert"
            className="flex flex-col items-center gap-2 rounded-lg border border-[#EF4444]/45 bg-[#230E13] p-3 text-center"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FCA5A5]">
              <AlertTriangle className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
              <span>Tab switch detected. Return to your Raid, Hunter.</span>
            </div>
            <button
              type="button"
              onClick={() => setMovementAlert(false)}
              className="cursor-pointer text-xs font-semibold text-white underline underline-offset-4"
            >
              Resume Focus Lock
            </button>
          </div>
        )}

        {/* Centerpiece Circular Countdown (Timestamp-persisted across refreshes) */}
        <div className="flex flex-col items-center py-1">
          <CircularProgressRing
            progress={progress}
            size={212}
            strokeWidth={8}
            tone={movementAlert ? 'red' : 'cyan'}
          >
            <span className="tabular-num font-display text-4xl font-bold tracking-tight text-white">
              {formatCountdownMMSS(remainingSeconds)}
            </span>
            <span className="tabular-num mt-1.5 text-xs text-[#9FB0C2]">
              {elapsedMinutes} / {durationMinutes} min elapsed
            </span>
          </CircularProgressRing>
        </div>

        {/* Live Gold Minting Readout */}
        <div className="grid grid-cols-2 border-y border-white/[0.08] py-3.5 text-center">
          <div>
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#9FB0C2]">
              <Coins className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
              <span>Minted ({effectiveGoldMult}x)</span>
            </div>
            <p className="tabular-num font-display mt-1 text-2xl font-bold text-[#FDE047]">
              +{goldMintedSoFar} G
            </p>
          </div>

          <div className="border-l border-white/[0.08]">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#9FB0C2]">
              <Swords className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span>Full Clear Loot</span>
            </div>
            <p className="tabular-num font-display mt-1 text-2xl font-bold text-[#34D399]">
              +{fullRaidTotalGold} G
            </p>
          </div>
        </div>

        {!showBailout ? (
          <div className="flex flex-col gap-2.5">
            {canFinishEarlyHonest ? (
              <SystemButton
                glowTone="green"
                variant="solid"
                onClick={() => onCompleteRaid(elapsedMinutes)}
                className="w-full"
              >
                Finish &amp; Claim {elapsedMinutes}m Focus
              </SystemButton>
            ) : (
              <p className="text-center text-[11px] text-[#677B8E]">
                Timer persists even if you refresh or lock your screen. Honest finish unlocks after{' '}
                {MIN_HONEST_LOG_MINUTES}m elapsed (or completes automatically at 00:00).
              </p>
            )}

            <SystemButton glowTone="red" onClick={openBailout} className="w-full">
              Emergency Bailout
            </SystemButton>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-lg border border-[#EF4444]/40 bg-[#1B0C10] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FCA5A5]">
              <ShieldAlert className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
              <span>Emergency Bailout Protocol</span>
            </div>
            <p className="text-xs leading-relaxed text-[#9FB0C2]">
              Aborting early forfeits Focus Gold and logs a habit-leakage entry. Wait 10 seconds and
              state your real reason.
            </p>

            <SystemDivider glowTone="red" />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bailout-reason-input" className="text-xs font-medium text-white">
                Emergency Reason (Required)
              </label>
              <input
                id="bailout-reason-input"
                type="text"
                value={bailoutReason}
                onChange={(e) => setBailoutReason(e.target.value)}
                placeholder="e.g., Urgent family call"
                className="w-full rounded-lg border border-[#EF4444]/40 bg-[#070B11] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#EF4444] focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              <SystemButton
                glowTone="cyan"
                variant="solid"
                onClick={() => setShowBailout(false)}
                className="flex-1"
              >
                Stay in Raid
              </SystemButton>
              <SystemButton
                glowTone="red"
                disabled={bailoutCountdown > 0 || bailoutReason.trim().length < 3}
                onClick={() => onConfirmBailout(elapsedMinutes, bailoutReason)}
                className="flex-1"
              >
                {bailoutCountdown > 0 ? `Locked (${bailoutCountdown}s)` : 'Confirm Bailout'}
              </SystemButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

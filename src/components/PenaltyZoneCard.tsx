import { useEffect, useState } from 'react';
import { AlertTriangle, Clock, Shield, ShieldCheck } from 'lucide-react';
import { PenaltyZoneState, SurvivalOption } from '../types/system';
import { PENALTY_CONSTANTS, getSurvivalDeadlineStatus } from '../logic/penaltyEngine';
import { formatCountdownMMSS, getRemainingSecondsFromTimer } from '../logic/systemOsEngine';
import {
  SystemButton,
  SystemCard,
  SystemDivider,
  SystemProgressBar,
} from './SystemComponents';

interface PenaltyZoneCardProps {
  penaltyZone: PenaltyZoneState;
  currentGold: number;
  morningBootWindowLabel: string;
  survivalSquatTarget: number;
  survivalMeditationSeconds: number;
  vitDetoxSpeedBonusPercent: number;
  vitAvailableShields: number;
  ironWillCharges: number;
  meditationTimer: { startedAt: number; durationSeconds: number } | null;
  onAddSquats: (delta: number) => void;
  onStartMeditationTimer: () => void;
  onCancelMeditationTimer: () => void;
  onCompleteSurvival: (option: SurvivalOption) => void;
  onDeployVitShield: () => void;
  onDeployIronWill: () => void;
}

export function PenaltyZoneCard({
  penaltyZone,
  currentGold,
  morningBootWindowLabel,
  survivalSquatTarget,
  survivalMeditationSeconds,
  vitDetoxSpeedBonusPercent,
  vitAvailableShields,
  ironWillCharges,
  meditationTimer,
  onAddSquats,
  onStartMeditationTimer,
  onCancelMeditationTimer,
  onCompleteSurvival,
  onDeployVitShield,
  onDeployIronWill,
}: PenaltyZoneCardProps) {
  const [selectedOption, setSelectedOption] = useState<SurvivalOption>('SQUATS');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [medAutoCompleted, setMedAutoCompleted] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const medRemainingSec = meditationTimer
    ? getRemainingSecondsFromTimer(
        meditationTimer.startedAt,
        meditationTimer.durationSeconds,
        nowMs,
      )
    : survivalMeditationSeconds;

  useEffect(() => {
    if (meditationTimer && medRemainingSec === 0 && !medAutoCompleted && penaltyZone.isActive) {
      setMedAutoCompleted(true);
      onCompleteSurvival('MEDITATION');
    }
  }, [meditationTimer, medRemainingSec, medAutoCompleted, penaltyZone.isActive, onCompleteSurvival]);

  if (!penaltyZone.isActive) {
    return null;
  }

  const deadline = getSurvivalDeadlineStatus(new Date(nowMs));
  const squatsTarget = survivalSquatTarget;
  const squatsDone = Math.min(squatsTarget, penaltyZone.survivalSquatsDone);
  const strSavedReps = Math.max(0, PENALTY_CONSTANTS.SURVIVAL_SQUATS_TARGET - squatsTarget);
  const medTargetSec = meditationTimer?.durationSeconds ?? survivalMeditationSeconds;
  const meditationProgress =
    medTargetSec > 0 ? (medTargetSec - medRemainingSec) / medTargetSec : 0;

  const handleSquatIncrement = (delta: number) => {
    const next = Math.min(squatsTarget, squatsDone + delta);
    onAddSquats(delta);
    if (next >= squatsTarget) {
      onCompleteSurvival('SQUATS');
    }
  };

  return (
    <SystemCard glowTone="red">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-[#EF4444]" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#FCA5A5]">
                Layer 3 · Critical Sanction
              </p>
              <h2 className="font-display mt-0.5 text-xl font-bold text-white">
                Penalty Zone Active
              </h2>
              <p className="mt-1 text-xs text-[#9FB0C2]">
                Triggered by {penaltyZone.failedQuestCount} incomplete Mandatory Core quest
                {penaltyZone.failedQuestCount === 1 ? '' : 's'} ({penaltyZone.sourceFailedDate})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FCA5A5]">
            <Clock className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
            <span className="tabular-num">
              {deadline.isPastNoon
                ? 'Past 12:00 PM Deadline'
                : `Noon Deadline: ${formatCountdownMMSS(deadline.remainingSeconds)}`}
            </span>
          </div>
        </div>

        <SystemDivider glowTone="red" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold text-[#FCA5A5]">Sanction P1 · Gold Debt</p>
            <p className="tabular-num mt-1 text-base font-semibold text-white">
              -{penaltyZone.goldPenaltyApplied} G Applied
            </p>
            <p className="mt-0.5 text-xs text-[#9FB0C2]">
              {currentGold < 0
                ? `In Gold Debt (${currentGold} G) — Shop & Vault Frozen`
                : `Current Balance: ${currentGold} G`}
            </p>
          </div>

          <div className="sm:border-l sm:border-white/[0.08] sm:pl-4">
            <p className="text-[11px] font-semibold text-[#FCA5A5]">Sanction P2 · Extended Lockout</p>
            <p className="mt-1 text-base font-semibold text-white">Morning Boot: 3 Hours</p>
            <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">{morningBootWindowLabel}</p>
          </div>
        </div>

        {/* Shield / Iron Will Redemption Options */}
        {ironWillCharges > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EAB308]/40 bg-[#231B0A]/90 px-4 py-3">
            <div className="flex items-start gap-2.5 text-xs">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#FDE047]">
                  Iron Will Charge Ready ({ironWillCharges})
                </p>
                <p className="mt-0.5 text-[#9FB0C2]">
                  Consume 1 Iron Will to absorb this Penalty Zone, refund +{penaltyZone.goldPenaltyApplied} G &amp; restore SEN.
                </p>
              </div>
            </div>
            <SystemButton glowTone="gold" variant="solid" onClick={onDeployIronWill}>
              Activate Iron Will
            </SystemButton>
          </div>
        )}

        {vitAvailableShields > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#22D3EE]/35 bg-[#0B1C29]/90 px-4 py-3">
            <div className="flex items-start gap-2.5 text-xs">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#67E8F9]">
                  VIT Streak Shield Ready ({vitAvailableShields})
                </p>
                <p className="mt-0.5 text-[#9FB0C2]">
                  Absorb this Penalty Zone, refund +{penaltyZone.goldPenaltyApplied} G &amp; restore SEN.
                </p>
              </div>
            </div>
            <SystemButton glowTone="cyan" variant="solid" onClick={onDeployVitShield}>
              Deploy VIT Shield
            </SystemButton>
          </div>
        )}

        {/* Sanction P3: Honest Survival Quest Redemption */}
        <div className="border-t border-white/[0.08] pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#FDE047]">
              Sanction P3: Survival Quest Redemption
            </h3>
            <p className="text-xs text-[#9FB0C2]">
              Clear for{' '}
              <span className="tabular-num font-semibold text-[#34D399]">
                +{PENALTY_CONSTANTS.SURVIVAL_GOLD_WIPE} G
              </span>{' '}
              wipe, lift 3h lock &amp; restore{' '}
              <span className="tabular-num font-semibold text-[#67E8F9]">
                +{penaltyZone.decayedSen} SEN
              </span>
            </p>
          </div>

          <div
            className="mt-3.5 grid grid-cols-2 rounded-lg border border-white/[0.08] bg-[#0B111A] p-1"
            role="tablist"
            aria-label="Survival quest options"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedOption === 'SQUATS'}
              onClick={() => setSelectedOption('SQUATS')}
              className={`cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-all ${
                selectedOption === 'SQUATS'
                  ? 'bg-[#291F0B] text-[#FDE047]'
                  : 'text-[#9FB0C2] hover:text-white'
              }`}
            >
              Option A: {squatsTarget} Squats
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedOption === 'MEDITATION'}
              onClick={() => setSelectedOption('MEDITATION')}
              className={`cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-all ${
                selectedOption === 'MEDITATION'
                  ? 'bg-[#0F2436] text-[#67E8F9]'
                  : 'text-[#9FB0C2] hover:text-white'
              }`}
            >
              Option B: {Math.round(survivalMeditationSeconds / 60)}m Meditation
            </button>
          </div>

          {selectedOption === 'SQUATS' ? (
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#E6EEF5]">
                  Bodyweight Squats
                  {strSavedReps > 0 && (
                    <span className="ml-2 font-medium text-[#34D399]">
                      (STR Perk: -{strSavedReps})
                    </span>
                  )}
                </span>
                <span className="tabular-num font-semibold text-[#FDE047]">
                  {squatsDone} / {squatsTarget}
                </span>
              </div>
              <SystemProgressBar
                progress={squatsDone / squatsTarget}
                barTone="gold"
                label="Survival squats progress"
              />
              <div className="flex flex-wrap gap-2">
                <SystemButton
                  glowTone="gold"
                  onClick={() => handleSquatIncrement(10)}
                  className="flex-1"
                >
                  +10 Squats
                </SystemButton>
                <SystemButton
                  glowTone="gold"
                  onClick={() => handleSquatIncrement(25)}
                  className="flex-1"
                >
                  +25 Squats
                </SystemButton>
              </div>
              <p className="text-[11px] text-[#9FB0C2]">
                Log your sets honestly until reaching {squatsTarget} squats—sanctions lift automatically
                upon completion.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#E6EEF5]">
                  Deep Breathing / Meditation
                  {vitDetoxSpeedBonusPercent > 0 && (
                    <span className="ml-2 font-medium text-[#34D399]">
                      (VIT Perk: -{vitDetoxSpeedBonusPercent}%)
                    </span>
                  )}
                </span>
                <span className="tabular-num font-semibold text-[#67E8F9]">
                  {formatCountdownMMSS(medRemainingSec)}
                </span>
              </div>
              <SystemProgressBar
                progress={meditationProgress}
                barTone="cyan"
                label="Survival meditation progress"
              />
              <div className="flex flex-wrap gap-2">
                {!meditationTimer ? (
                  <SystemButton
                    glowTone="cyan"
                    variant="solid"
                    onClick={onStartMeditationTimer}
                    className="w-full"
                  >
                    Start {Math.round(survivalMeditationSeconds / 60)}m Autonomic Reset Timer
                  </SystemButton>
                ) : (
                  <SystemButton
                    glowTone="gray"
                    onClick={onCancelMeditationTimer}
                    className="w-full"
                  >
                    Abort Meditation Timer
                  </SystemButton>
                )}
              </div>
              <p className="text-[11px] text-[#9FB0C2]">
                Timer persists across refreshes and automatically lifts sanctions when it reaches 00:00.
              </p>
            </div>
          )}
        </div>
      </div>
    </SystemCard>
  );
}

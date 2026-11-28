import { useEffect, useState } from 'react';
import { Coffee, PauseCircle, ShieldCheck, Swords } from 'lucide-react';
import { SpiralActionTaken, SpiralTrigger } from '../types/system';
import { SPIRAL_TRIGGER_LABELS } from '../logic/adaptiveCoachEngine';
import { SystemButton, SystemDialog } from './SystemComponents';

interface PauseSpiralModalProps {
  missionTitle: string;
  onSelectExit: (trigger: SpiralTrigger, action: SpiralActionTaken) => void;
  onDismiss: () => void;
}

const TRIGGER_OPTIONS: readonly SpiralTrigger[] = [
  'OVERWHELMED',
  'BORED_SCROLL',
  'EXHAUSTED',
  'ARGUMENT_STRESS',
  'MONEY_WORRY',
  'NO_PLAN',
] as const;

export function PauseSpiralModal({
  missionTitle,
  onSelectExit,
  onDismiss,
}: PauseSpiralModalProps) {
  const [selectedTrigger, setSelectedTrigger] = useState<SpiralTrigger>('OVERWHELMED');
  const [breathSeconds, setBreathSeconds] = useState<number>(10);

  useEffect(() => {
    if (breathSeconds <= 0) return;
    const id = window.setInterval(() => {
      setBreathSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathSeconds]);

  return (
    <SystemDialog
      title="Pause Spiral — 10-Second Reset"
      subtitle="No guilt. Name what is pulling you, then pick one clean next move."
      onDismiss={onDismiss}
    >
      <div className="flex flex-col gap-4">
        {/* Calm 10-Second Breathing Anchor */}
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#22D3EE]/30 bg-[#0A1824] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <PauseCircle className="h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-white">
                {breathSeconds > 0
                  ? 'Slow breath in… long breath out.'
                  : 'Good. You broke the autopilot loop.'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#9FB0C2]">
                {breathSeconds > 0
                  ? 'You do not have to fix your whole life right now—just the next 10 minutes.'
                  : 'Choose whether to take a bounded break or win 5 small minutes.'}
              </p>
            </div>
          </div>
          <span className="tabular-num shrink-0 rounded-md border border-[#22D3EE]/35 bg-[#102536] px-2.5 py-1 text-xs font-bold text-[#67E8F9]">
            {breathSeconds > 0 ? `${breathSeconds}s` : 'Ready'}
          </span>
        </div>

        {/* Step 1: Name the Trigger */}
        <fieldset className="flex flex-col gap-2">
          <legend className="text-xs font-semibold text-[#CBD5E1]">
            1. What is pulling you off track right now?
          </legend>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {TRIGGER_OPTIONS.map((trigger) => {
              const active = selectedTrigger === trigger;
              return (
                <button
                  key={trigger}
                  type="button"
                  onClick={() => setSelectedTrigger(trigger)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#22D3EE]/70 bg-[#153142] text-[#67E8F9]'
                      : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:border-white/25 hover:text-white'
                  }`}
                >
                  {SPIRAL_TRIGGER_LABELS[trigger]}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Step 2: Pick One Guilt-Free Exit */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-[#CBD5E1]">
            2. Choose one bounded exit (stops the 3 AM scroll trap):
          </p>

          <SystemButton
            glowTone="cyan"
            variant="solid"
            onClick={() => onSelectExit(selectedTrigger, 'MICRO_WIN_5M')}
            className="w-full !whitespace-normal px-3.5 py-3 text-left"
          >
            <span className="flex w-full min-w-0 items-center justify-between gap-2.5">
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <Swords className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                  5-Min Micro-Win ({missionTitle.split('—')[0].trim()})
                </span>
              </span>
              <span className="tabular-num shrink-0 rounded bg-black/15 px-1.5 py-0.5 text-[11px] font-bold">
                5m
              </span>
            </span>
          </SystemButton>

          <SystemButton
            glowTone="gold"
            onClick={() => onSelectExit(selectedTrigger, 'COOLDOWN_15M')}
            className="w-full !whitespace-normal px-3.5 py-3 text-left"
          >
            <span className="flex w-full min-w-0 items-center justify-between gap-2.5">
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <Coffee className="h-4 w-4 shrink-0 text-[#FDE047]" aria-hidden="true" />
                <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                  15m Guilt-Free Cool-Down
                </span>
              </span>
              <span className="tabular-num shrink-0 rounded bg-[#EAB308]/15 px-1.5 py-0.5 text-[11px] font-bold text-[#FDE047]">
                15m
              </span>
            </span>
          </SystemButton>

          <SystemButton
            glowTone="green"
            onClick={() => onSelectExit(selectedTrigger, 'STEP_AWAY')}
            className="w-full !whitespace-normal px-3.5 py-3 text-left"
          >
            <span className="flex w-full min-w-0 items-center justify-between gap-2.5">
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
                <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                  Put Phone Down &amp; Step Away
                </span>
              </span>
              <span className="shrink-0 rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[11px] font-bold text-[#34D399]">
                Reset
              </span>
            </span>
          </SystemButton>
        </div>
      </div>
    </SystemDialog>
  );
}

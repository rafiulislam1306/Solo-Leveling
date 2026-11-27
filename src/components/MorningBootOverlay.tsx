import { CheckCircle2, PhoneCall, ShieldCheck } from 'lucide-react';
import {
  ComputedHydration,
  ComputedSchedule,
  DailyCoreRecord,
  HunterProfile,
} from '../types/system';
import { getSunlightTargetMinutes } from '../logic/dailyCoreEngine';
import { SystemButton, SystemDivider } from './SystemComponents';

interface MorningBootOverlayProps {
  profile: HunterProfile;
  record: DailyCoreRecord;
  hydration: ComputedHydration;
  schedule: ComputedSchedule;
  caffeineCountdownLabel: string;
  onCompleteSunlight: () => void;
  onLogMorningHydration: () => void;
  onOpenCalisthenics: () => void;
  onCompleteMorningBoot: () => void;
  onExitPreview: () => void;
}

export function MorningBootOverlay({
  profile,
  record,
  hydration,
  schedule,
  caffeineCountdownLabel,
  onCompleteSunlight,
  onLogMorningHydration,
  onOpenCalisthenics,
  onCompleteMorningBoot,
  onExitPreview,
}: MorningBootOverlayProps) {
  const sunMins = getSunlightTargetMinutes(record.c1SkyCondition);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="System OS Morning Boot Mode"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#04070E]/96 p-4 backdrop-blur-xl"
    >
      <div className="flex w-full max-w-md flex-col gap-5 rounded-2xl border border-white/[0.1] bg-[#0C121D] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Notification Shield Active</span>
          </div>
          <h2 className="font-display mt-1.5 text-2xl font-semibold text-white">
            Morning Boot Mode
          </h2>
          <p className="tabular-num mt-1 text-xs text-[#94A3B8]">
            {schedule.morningBootHours}-hour screen-free window: {schedule.wakeUp} –{' '}
            {schedule.morningBootEnd}
          </p>
        </div>

        <SystemDivider glowTone="gray" />

        {/* Morning Non-Negotiables Only */}
        <div className="divide-y divide-white/[0.06]">
          <div className="flex items-center justify-between gap-3 py-3 first:pt-0">
            <div>
              <p className="text-sm font-semibold text-white">C1 · Morning Sunlight</p>
              <p className="text-xs text-[#94A3B8]">
                {sunMins} min direct outdoor light before 9:00 AM
              </p>
            </div>
            <SystemButton
              glowTone={record.c1Completed ? 'green' : 'cyan'}
              disabled={record.c1Completed}
              onClick={onCompleteSunlight}
              className="min-h-[34px] px-3 py-1.5"
            >
              {record.c1Completed ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Done</span>
                </>
              ) : (
                'Log'
              )}
            </SystemButton>
          </div>

          <div className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="text-sm font-semibold text-white">C2 · Morning Hydration</p>
              <p className="tabular-num text-xs text-[#94A3B8]">
                {record.c2WaterMl} / {hydration.morningTargetMl} ml + mineral salt
              </p>
            </div>
            <SystemButton
              glowTone={record.c2Completed ? 'green' : 'cyan'}
              disabled={record.c2Completed}
              onClick={onLogMorningHydration}
              className="min-h-[34px] px-3 py-1.5"
            >
              {record.c2Completed ? 'Done' : 'Drink 20%'}
            </SystemButton>
          </div>

          <div className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="text-sm font-semibold text-white">C3 · Caffeine Buffer</p>
              <p className="tabular-num text-xs text-[#94A3B8]">
                Unlocks at {schedule.caffeineUnlock} (+90m)
              </p>
            </div>
            <span className="tabular-num shrink-0 text-xs font-semibold text-[#F59E0B]">
              {caffeineCountdownLabel}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 py-3 last:pb-0">
            <div>
              <p className="text-sm font-semibold text-white">
                P1 · Calisthenics (Day {record.p1Day})
              </p>
              <p className="text-xs text-[#94A3B8]">10-min guided bodyweight activation</p>
            </div>
            <SystemButton
              glowTone={record.p1Completed ? 'green' : 'cyan'}
              disabled={record.p1Completed}
              onClick={onOpenCalisthenics}
              className="min-h-[34px] px-3 py-1.5"
            >
              {record.p1Completed ? 'Done' : 'Start'}
            </SystemButton>
          </div>
        </div>

        {/* Emergency Contacts Whitelist */}
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Emergency Whitelist (Bypasses Shield)</span>
          </div>
          {profile.emergencyContacts.length > 0 ? (
            <ul className="mt-2 divide-y divide-white/[0.05] text-xs">
              {profile.emergencyContacts.map((c) => (
                <li key={c.id} className="flex justify-between py-1.5 text-[#CBD5E1]">
                  <span className="font-medium text-white">{c.name}</span>
                  <span className="tabular-num text-[#94A3B8]">{c.contact}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-[#64748B]">
              No emergency contacts added yet. Configure in Status → Calibrate.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <SystemButton
            glowTone="green"
            variant="solid"
            onClick={onCompleteMorningBoot}
            className="w-full"
          >
            {record.f2Completed
              ? 'Exit Morning Boot HUD'
              : 'Complete Morning Boot (+10 G · +1 SEN)'}
          </SystemButton>
          {!record.f2Completed && (
            <button
              type="button"
              onClick={onExitPreview}
              className="cursor-pointer py-1 text-center text-xs text-[#94A3B8] transition-colors hover:text-white"
            >
              Minimize Boot HUD
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

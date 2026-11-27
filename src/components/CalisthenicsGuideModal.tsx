import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { CalisthenicsDay, CalisthenicsExercise } from '../types/system';
import { SystemButton, SystemDialog, SystemDivider, SystemProgressBar } from './SystemComponents';

interface CalisthenicsGuideModalProps {
  day: CalisthenicsDay;
  exercises: CalisthenicsExercise[];
  strStat: number;
  restDurationSeconds?: number;
  onDismiss: () => void;
  onCompleteRoutine: () => void;
}

export function CalisthenicsGuideModal({
  day,
  exercises,
  strStat,
  restDurationSeconds = 30,
  onDismiss,
  onCompleteRoutine,
}: CalisthenicsGuideModalProps) {
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [setNumber, setSetNumber] = useState(1);
  const [restSeconds, setRestSeconds] = useState(0);
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [isHoldRunning, setIsHoldRunning] = useState(false);

  const effectiveRest = Math.max(15, Math.round(restDurationSeconds));
  const currentExercise = exercises[exerciseIndex];
  const totalSets = exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const completedSetsBeforeCurrent =
    exercises.slice(0, exerciseIndex).reduce((sum, ex) => sum + ex.sets, 0) + (setNumber - 1);

  useEffect(() => {
    if (restSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRestSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restSeconds]);

  useEffect(() => {
    if (!isHoldRunning) return;
    const timer = window.setInterval(() => {
      setHoldSeconds((prev) => {
        if (prev <= 1) {
          setIsHoldRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isHoldRunning]);

  const handleStartHold = () => {
    setHoldSeconds(currentExercise.targetAmount);
    setIsHoldRunning(true);
  };

  const handleCompleteSet = () => {
    setIsHoldRunning(false);
    setHoldSeconds(0);

    if (setNumber < currentExercise.sets) {
      setSetNumber(setNumber + 1);
      setRestSeconds(effectiveRest);
      return;
    }

    if (exerciseIndex < exercises.length - 1) {
      setExerciseIndex(exerciseIndex + 1);
      setSetNumber(1);
      setRestSeconds(effectiveRest);
      return;
    }

    onCompleteRoutine();
  };

  const strBonus = Math.max(0, Math.floor(strStat) - 10);
  const agiRestSaved = Math.max(0, 30 - effectiveRest);

  return (
    <SystemDialog
      title={`Calisthenics · Day ${day}`}
      subtitle={
        day === 'A'
          ? `Strength & Posture · STR ${strStat} (+${strBonus} scaling) · Rest ${effectiveRest}s`
          : `Core Stability & Spine Decompression · STR ${strStat} (+${strBonus} scaling) · Rest ${effectiveRest}s`
      }
      onDismiss={onDismiss}
    >
      <div className="flex flex-col gap-5">
        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-[#9FB0C2]">
            <span>
              Routine Progress
              {agiRestSaved > 0 && (
                <span className="ml-1.5 font-medium text-[#34D399]">
                  (AGI Perk: -{agiRestSaved}s rest)
                </span>
              )}
            </span>
            <span className="tabular-num font-medium text-white">
              Set {completedSetsBeforeCurrent + 1} of {totalSets}
            </span>
          </div>
          <SystemProgressBar
            progress={totalSets > 0 ? completedSetsBeforeCurrent / totalSets : 0}
            barTone="green"
            label="Workout progress"
          />
        </div>

        {/* Active Exercise Focus Panel */}
        <div className="rounded-xl border border-[#22D3EE]/30 bg-[#0A131E] p-5 text-center">
          <p className="tabular-num text-xs font-medium text-[#9FB0C2]">
            Exercise {exerciseIndex + 1}/{exercises.length} · Set {setNumber}/{currentExercise.sets}
          </p>
          <h3 className="font-display mt-1.5 text-2xl font-bold text-white">
            {currentExercise.name}
          </h3>
          <p className="tabular-num font-display mt-2 text-4xl font-bold text-[#67E8F9]">
            {currentExercise.targetAmount} {currentExercise.unit}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#9FB0C2]">
            {currentExercise.focusNote}
          </p>

          {currentExercise.unit === 'sec' && (
            <div className="mt-4 flex flex-col items-center">
              {isHoldRunning || holdSeconds > 0 ? (
                <div className="tabular-num inline-flex items-center gap-2 rounded-lg border border-[#10B981]/40 bg-[#0E241E] px-4 py-2 text-lg font-semibold text-[#6EE7B7]">
                  <Timer className="h-4 w-4" aria-hidden="true" />
                  <span>{holdSeconds}s</span>
                </div>
              ) : (
                <SystemButton glowTone="gold" onClick={handleStartHold}>
                  Start {currentExercise.targetAmount}s Hold Timer
                </SystemButton>
              )}
            </div>
          )}

          {restSeconds > 0 && (
            <div className="mt-4 flex items-center justify-center gap-3 rounded-lg border border-[#EAB308]/35 bg-[#221B0A] px-3.5 py-2 text-xs text-[#FDE047]">
              <span className="tabular-num">Rest cooldown: {restSeconds}s</span>
              <button
                type="button"
                onClick={() => setRestSeconds(0)}
                className="cursor-pointer font-semibold text-white underline underline-offset-4"
              >
                Skip
              </button>
            </div>
          )}
        </div>

        {/* Upcoming Overview */}
        <div>
          <SystemDivider glowTone="gray" className="mb-3" />
          <div className="divide-y divide-white/[0.06] text-xs">
            {exercises.map((ex, idx) => (
              <div
                key={ex.id}
                className={`flex items-center justify-between py-2 ${
                  idx === exerciseIndex
                    ? 'font-semibold text-[#67E8F9]'
                    : idx < exerciseIndex
                      ? 'text-[#34D399] line-through opacity-70'
                      : 'text-[#9FB0C2]'
                }`}
              >
                <span>{ex.name}</span>
                <span className="tabular-num">
                  {ex.sets} × {ex.targetAmount} {ex.unit}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <SystemButton glowTone="gray" onClick={onDismiss}>
            Abort
          </SystemButton>
          <SystemButton glowTone="cyan" variant="solid" onClick={handleCompleteSet}>
            {exerciseIndex === exercises.length - 1 && setNumber === currentExercise.sets
              ? 'Finish Routine (+STR)'
              : 'Complete Set'}
          </SystemButton>
        </div>
      </div>
    </SystemDialog>
  );
}

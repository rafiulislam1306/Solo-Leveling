import React, { useState } from 'react';
import { Award, Brain, HeartPulse } from 'lucide-react';
import { BiomarkerAssessment } from '../types/system';
import { evaluateBiomarkerRanks } from '../logic/rankAndPerksEngine';
import {
  SystemButton,
  SystemCard,
  SystemDialog,
  SystemDivider,
} from './SystemComponents';

interface BiomarkerRankCardProps {
  biomarkers: BiomarkerAssessment;
  onSaveBiomarkers: (next: BiomarkerAssessment) => void;
}

export function BiomarkerRankCard({
  biomarkers,
  onSaveBiomarkers,
}: BiomarkerRankCardProps) {
  const [showDialog, setShowDialog] = useState(false);
  const [rhrInput, setRhrInput] = useState(
    biomarkers.restingHeartRateBpm !== null ? String(biomarkers.restingHeartRateBpm) : '',
  );
  const [vo2Input, setVo2Input] = useState(
    biomarkers.vo2Max !== null ? String(biomarkers.vo2Max) : '',
  );
  const [plankInput, setPlankInput] = useState(
    biomarkers.maxPlankSeconds !== null ? String(biomarkers.maxPlankSeconds) : '',
  );
  const [focusInput, setFocusInput] = useState(String(biomarkers.bestFocusMinutes));

  const evaluation = evaluateBiomarkerRanks(biomarkers);

  const openEditor = () => {
    setRhrInput(
      biomarkers.restingHeartRateBpm !== null ? String(biomarkers.restingHeartRateBpm) : '',
    );
    setVo2Input(biomarkers.vo2Max !== null ? String(biomarkers.vo2Max) : '');
    setPlankInput(
      biomarkers.maxPlankSeconds !== null ? String(biomarkers.maxPlankSeconds) : '',
    );
    setFocusInput(String(biomarkers.bestFocusMinutes));
    setShowDialog(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parseNullable = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const n = Number(trimmed);
      return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
    };
    const parsedFocus = Math.max(0, Math.round(Number(focusInput) || 0));

    onSaveBiomarkers({
      restingHeartRateBpm: parseNullable(rhrInput),
      vo2Max: parseNullable(vo2Input),
      maxPlankSeconds: parseNullable(plankInput),
      bestFocusMinutes: parsedFocus,
      lastUpdatedDate: new Date().toISOString().slice(0, 10),
    });
    setShowDialog(false);
  };

  return (
    <>
      <SystemCard glowTone="cyan">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Rank Assessments [R]
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Physical [R2] &amp; cognitive [R3] biomarker benchmarks
            </p>
          </div>
          <SystemButton glowTone="cyan" onClick={openEditor} className="min-h-[34px] px-3 py-1.5">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Assess</span>
          </SystemButton>
        </div>

        <div className="my-4">
          <SystemDivider glowTone="gray" />
        </div>

        {/* Physical vs Cognitive Rank Split */}
        <div className="grid grid-cols-2 gap-4 pb-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8]">
              <HeartPulse className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>[R2] Physical Rank</span>
            </div>
            <p className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-[#38BDF8]">
              {evaluation.physicalRank}
            </p>
          </div>

          <div className="border-l border-white/[0.06] pl-4">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8]">
              <Brain className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>[R3] Cognitive Rank</span>
            </div>
            <p className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-[#F59E0B]">
              {evaluation.cognitiveRank}
            </p>
          </div>
        </div>

        {/* Hairline 2x2 Biomarker Metrics */}
        <div className="grid grid-cols-2 border-t border-white/[0.06] pt-3 text-xs">
          <div className="border-b border-r border-white/[0.06] pb-3 pr-3">
            <p className="text-[11px] text-[#94A3B8]">Resting Heart Rate</p>
            <p className="tabular-num mt-1 text-sm font-semibold text-white">
              {biomarkers.restingHeartRateBpm !== null
                ? `${biomarkers.restingHeartRateBpm} bpm`
                : 'Not logged'}
              {evaluation.rhrRank && (
                <span className="ml-1.5 text-[11px] font-medium text-[#38BDF8]">
                  {evaluation.rhrRank}
                </span>
              )}
            </p>
            <p className="tabular-num mt-0.5 text-[10px] text-[#64748B]">E:&gt;75 · C:65-70 · S:&lt;50</p>
          </div>

          <div className="border-b border-white/[0.06] pb-3 pl-3">
            <p className="text-[11px] text-[#94A3B8]">VO2 Max</p>
            <p className="tabular-num mt-1 text-sm font-semibold text-white">
              {biomarkers.vo2Max !== null ? `${biomarkers.vo2Max}` : 'Not logged'}
              {evaluation.vo2Rank && (
                <span className="ml-1.5 text-[11px] font-medium text-[#38BDF8]">
                  {evaluation.vo2Rank}
                </span>
              )}
            </p>
            <p className="tabular-num mt-0.5 text-[10px] text-[#64748B]">E:&lt;35 · C:40-45 · S:&gt;55</p>
          </div>

          <div className="border-r border-white/[0.06] pr-3 pt-3">
            <p className="text-[11px] text-[#94A3B8]">Max Plank Hold</p>
            <p className="tabular-num mt-1 text-sm font-semibold text-white">
              {biomarkers.maxPlankSeconds !== null
                ? `${biomarkers.maxPlankSeconds}s`
                : 'Not logged'}
              {evaluation.plankRank && (
                <span className="ml-1.5 text-[11px] font-medium text-[#38BDF8]">
                  {evaluation.plankRank}
                </span>
              )}
            </p>
            <p className="tabular-num mt-0.5 text-[10px] text-[#64748B]">E:&lt;60s · C:150s · S:300s+</p>
          </div>

          <div className="pl-3 pt-3">
            <p className="text-[11px] text-[#94A3B8]">Phone-Free Focus</p>
            <p className="tabular-num mt-1 text-sm font-semibold text-white">
              {biomarkers.bestFocusMinutes} min
              <span className="ml-1.5 text-[11px] font-medium text-[#F59E0B]">
                {evaluation.cognitiveRank}
              </span>
            </p>
            <p className="tabular-num mt-0.5 text-[10px] text-[#64748B]">E:&lt;20m · S:90m Raid</p>
          </div>
        </div>
      </SystemCard>

      {showDialog && (
        <SystemDialog
          title="Log Biomarkers [R]"
          subtitle="Update real-world benchmarks to evaluate your Physical and Cognitive ranks"
          onDismiss={() => setShowDialog(false)}
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bio-rhr" className="text-xs font-medium text-[#CBD5E1]">
                Resting Heart Rate (BPM)
              </label>
              <input
                id="bio-rhr"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 68 (E: >75, C: 65-70, S: <50)"
                value={rhrInput}
                onChange={(e) => setRhrInput(e.target.value.replace(/\D/g, ''))}
                className="tabular-num w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bio-vo2" className="text-xs font-medium text-[#CBD5E1]">
                VO2 Max
              </label>
              <input
                id="bio-vo2"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 42 (E: <35, C: 40-45, S: >55)"
                value={vo2Input}
                onChange={(e) => setVo2Input(e.target.value.replace(/\D/g, ''))}
                className="tabular-num w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bio-plank" className="text-xs font-medium text-[#CBD5E1]">
                Max Plank Hold (Seconds)
              </label>
              <input
                id="bio-plank"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 150 (E: <60s, C: 150s, S: 300s+)"
                value={plankInput}
                onChange={(e) => setPlankInput(e.target.value.replace(/\D/g, ''))}
                className="tabular-num w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bio-focus" className="text-xs font-medium text-[#CBD5E1]">
                Longest Phone-Free Focus Block (Minutes)
              </label>
              <input
                id="bio-focus"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 90 (E: <20m, S: 90m)"
                value={focusInput}
                onChange={(e) => setFocusInput(e.target.value.replace(/\D/g, ''))}
                className="tabular-num w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div className="mt-2 flex justify-end gap-2">
              <SystemButton glowTone="gray" onClick={() => setShowDialog(false)}>
                Cancel
              </SystemButton>
              <SystemButton type="submit" glowTone="cyan" variant="solid">
                Save Assessment
              </SystemButton>
            </div>
          </form>
        </SystemDialog>
      )}
    </>
  );
}

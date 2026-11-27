import React, { useState } from 'react';
import { PrayerCalculationMethod, PrayerLocationSettings } from '../types/system';
import { DEFAULT_PRAYER_SETTINGS, PRAYER_METHOD_LABELS } from '../logic/prayerTimeCalculator';
import { SystemButton, SystemDialog } from './SystemComponents';

interface IbadahSettingsDialogProps {
  settings: PrayerLocationSettings;
  onDismiss: () => void;
  onSave: (next: PrayerLocationSettings) => void;
}

export function IbadahSettingsDialog({
  settings,
  onDismiss,
  onSave,
}: IbadahSettingsDialogProps) {
  const [cityLabel, setCityLabel] = useState(settings.cityLabel);
  const [latitude, setLatitude] = useState(String(settings.latitude));
  const [longitude, setLongitude] = useState(String(settings.longitude));
  const [method, setMethod] = useState<PrayerCalculationMethod>(settings.method);
  const [error, setError] = useState<string | null>(null);

  const handleResetDefault = () => {
    setCityLabel(DEFAULT_PRAYER_SETTINGS.cityLabel);
    setLatitude(String(DEFAULT_PRAYER_SETTINGS.latitude));
    setLongitude(String(DEFAULT_PRAYER_SETTINGS.longitude));
    setMethod(DEFAULT_PRAYER_SETTINGS.method);
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedCity = cityLabel.trim();
    const parsedLat = Number(latitude);
    const parsedLng = Number(longitude);

    if (!trimmedCity) {
      setError('Location label is required.');
      return;
    }
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setError('Latitude must be a number between -90 and 90.');
      return;
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setError('Longitude must be a number between -180 and 180.');
      return;
    }

    onSave({
      cityLabel: trimmedCity,
      latitude: parsedLat,
      longitude: parsedLng,
      method,
    });
  };

  const inputClass =
    'w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3.5 py-2.5 text-sm text-white focus:border-[#F59E0B] focus:outline-none';

  return (
    <SystemDialog
      title="Ibadah Prayer Location"
      subtitle="Configure coordinates and calculation method for daily Salah timings"
      onDismiss={onDismiss}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ibadah-city-input" className="text-xs font-medium text-[#CBD5E1]">
            Location Name
          </label>
          <input
            id="ibadah-city-input"
            type="text"
            value={cityLabel}
            onChange={(e) => {
              setCityLabel(e.target.value);
              setError(null);
            }}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ibadah-lat-input" className="text-xs font-medium text-[#CBD5E1]">
              Latitude
            </label>
            <input
              id="ibadah-lat-input"
              type="text"
              inputMode="decimal"
              value={latitude}
              onChange={(e) => {
                setLatitude(e.target.value);
                setError(null);
              }}
              className={`tabular-num ${inputClass}`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ibadah-lng-input" className="text-xs font-medium text-[#CBD5E1]">
              Longitude
            </label>
            <input
              id="ibadah-lng-input"
              type="text"
              inputMode="decimal"
              value={longitude}
              onChange={(e) => {
                setLongitude(e.target.value);
                setError(null);
              }}
              className={`tabular-num ${inputClass}`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ibadah-method-select" className="text-xs font-medium text-[#CBD5E1]">
            Calculation Method
          </label>
          <select
            id="ibadah-method-select"
            value={method}
            onChange={(e) => setMethod(e.target.value as PrayerCalculationMethod)}
            className={inputClass}
          >
            {(Object.keys(PRAYER_METHOD_LABELS) as PrayerCalculationMethod[]).map((key) => (
              <option key={key} value={key} className="bg-[#0C121D] text-white">
                {PRAYER_METHOD_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#FDA4AF]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleResetDefault}
            className="cursor-pointer text-xs font-medium text-[#7DD3FC] underline-offset-4 hover:underline"
          >
            Reset to Rangpur Default
          </button>

          <div className="flex gap-2">
            <SystemButton glowTone="gray" onClick={onDismiss}>
              Cancel
            </SystemButton>
            <SystemButton type="submit" glowTone="gold" variant="solid">
              Save Location
            </SystemButton>
          </div>
        </div>
      </form>
    </SystemDialog>
  );
}

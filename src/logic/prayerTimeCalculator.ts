import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import {
  PrayerCalculationMethod,
  PrayerLocationSettings,
  PrayerName,
} from '../types/system';

// Exact default from blueprint & PrayerTimeCalculator.kt: Rangpur, Bangladesh (Karachi 18°)
export const DEFAULT_PRAYER_SETTINGS: PrayerLocationSettings = {
  cityLabel: 'Rangpur, Bangladesh',
  latitude: 25.7439,
  longitude: 89.2752,
  method: 'KARACHI',
};

export const PRAYER_METHOD_LABELS: Record<PrayerCalculationMethod, string> = {
  KARACHI: 'Karachi (18°)',
  MUSLIM_WORLD_LEAGUE: 'Muslim World League',
  EGYPTIAN: 'Egyptian General Authority',
  UMM_AL_QURA: 'Umm al-Qura (Makkah)',
  NORTH_AMERICA: 'ISNA (North America)',
  SINGAPORE: 'Singapore',
};

function getCalculationParameters(method: PrayerCalculationMethod) {
  switch (method) {
    case 'KARACHI':
      return CalculationMethod.Karachi();
    case 'MUSLIM_WORLD_LEAGUE':
      return CalculationMethod.MuslimWorldLeague();
    case 'EGYPTIAN':
      return CalculationMethod.Egyptian();
    case 'UMM_AL_QURA':
      return CalculationMethod.UmmAlQura();
    case 'NORTH_AMERICA':
      return CalculationMethod.NorthAmerica();
    case 'SINGAPORE':
      return CalculationMethod.Singapore();
  }
}

export function formatPrayerTime(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getFormattedPrayerTimes(
  date: Date = new Date(),
  settings: PrayerLocationSettings = DEFAULT_PRAYER_SETTINGS,
): Record<PrayerName, string> {
  const safeLat = Number.isFinite(settings.latitude)
    ? Math.max(-90, Math.min(90, settings.latitude))
    : DEFAULT_PRAYER_SETTINGS.latitude;
  const safeLng = Number.isFinite(settings.longitude)
    ? Math.max(-180, Math.min(180, settings.longitude))
    : DEFAULT_PRAYER_SETTINGS.longitude;

  const coordinates = new Coordinates(safeLat, safeLng);
  const params = getCalculationParameters(settings.method);
  const times = new PrayerTimes(coordinates, date, params);

  return {
    Fajr: formatPrayerTime(times.fajr),
    Dhuhr: formatPrayerTime(times.dhuhr),
    Asr: formatPrayerTime(times.asr),
    Maghrib: formatPrayerTime(times.maghrib),
    Isha: formatPrayerTime(times.isha),
  };
}

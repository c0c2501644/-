import { ShelterSimulationResult, SimulationParameters } from '../types/simulation';
import { calculateHaversineMeters } from './simulationEngine';

/**
 * 一般の利用者向けの表示ラベル。推計ロジックは simulationEngine のまま使い、
 * ここでは「どう見せるか」だけを決める。色やデザインはあとで差し替える前提。
 */
export type CrowdLevel = 'available' | 'crowded' | 'full' | 'excluded' | 'unknown';

export function getCrowdLevel(result: ShelterSimulationResult): CrowdLevel {
  if (!result.isCandidateInMode) return 'excluded';
  if (result.occupancyRate === null) return 'unknown';
  if (result.occupancyRate < 80) return 'available';
  if (result.occupancyRate < 100) return 'crowded';
  return 'full';
}

export const CROWD_META: Record<
  CrowdLevel,
  { label: string; pinText: string; color: string; badgeClass: string }
> = {
  available: {
    label: '空きあり',
    pinText: '空き',
    color: '#15803d',
    badgeClass: 'bg-green-100 text-green-900',
  },
  crowded: {
    label: '混雑',
    pinText: '混雑',
    color: '#b45309',
    badgeClass: 'bg-amber-100 text-amber-900',
  },
  full: {
    label: '満員のおそれ',
    pinText: '満員',
    color: '#b91c1c',
    badgeClass: 'bg-red-100 text-red-900',
  },
  excluded: {
    label: 'この災害では使えない可能性',
    pinText: '×',
    color: '#64748b',
    badgeClass: 'bg-slate-200 text-slate-700',
  },
  unknown: {
    label: '不明',
    pinText: '?',
    color: '#64748b',
    badgeClass: 'bg-slate-200 text-slate-700',
  },
};

export type DisasterType = 'earthquake' | 'flood';

export function walkingMinutesTo(
  from: { lat: number; lng: number },
  result: ShelterSimulationResult,
  params: SimulationParameters
): number {
  const straight = calculateHaversineMeters(
    from.lat,
    from.lng,
    result.shelter.lat,
    result.shelter.lng
  );
  const walking = straight * params.roadDetourFactor;
  return Math.max(1, Math.ceil(walking / params.walkingSpeedMetersPerMin));
}

/**
 * Google マップの徒歩経路のリンク。
 * 端末の現在地(GPS)から探しているときは、出発地を URL に入れない。
 * Google マップが自分で現在地を出発地にするので、利用者の座標を URL で渡さずに済む。
 */
export function googleMapsWalkingUrl(
  from: { lat: number; lng: number; isDeviceLocation?: boolean },
  to: { lat: number; lng: number }
): string {
  const q = new URLSearchParams({ api: '1' });
  if (!from.isDeviceLocation) q.set('origin', `${from.lat},${from.lng}`);
  q.set('destination', `${to.lat},${to.lng}`);
  q.set('travelmode', 'walking');
  return `https://www.google.com/maps/dir/?${q.toString()}`;
}

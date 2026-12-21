import {
  GmapTestRoute,
  OccupancyLevel,
  OfficialShelter,
  RecommendedShelter,
  ScenarioConditionKey,
  ShelterSimulationResult,
  SimulationParameters,
  SimulationSummary,
} from '../types/simulation';
import { T11_DATA } from '../data/hachiojiData';

const EARTH_RADIUS_M = 6371000;

export function calculateHaversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_M * c);
}

export function isShelterCandidateForCondition(
  shelter: OfficialShelter,
  conditionKey: ScenarioConditionKey
): boolean {
  switch (conditionKey) {
    case '基準_指定20施設':
      return true;
    case '洪水○_指定避難所':
      return shelter.cityFloodSymbol === '○' && shelter.windFloodDesignated;
    case '洪水○_一時屋内プラン1':
      return shelter.cityFloodSymbol === '○' && shelter.windFloodPlan1;
    case '洪水○_一時屋内プラン2':
      return shelter.cityFloodSymbol === '○' && shelter.windFloodPlan2;
  }
}

export function getOccupancyLevel(
  occupancyRate: number | null,
  isCandidate: boolean
): OccupancyLevel {
  if (!isCandidate || occupancyRate === null) return 'excluded';
  if (occupancyRate < 80) return 'available';
  if (occupancyRate < 100) return 'crowded';
  return 'full';
}

export function getOccupancyMeta(level: OccupancyLevel): {
  label: string;
  shortLabel: string;
  hex: string;
  badgeClass: string;
  textClass: string;
} {
  switch (level) {
    case 'available':
      return {
        label: '80%未満（試算余力あり）',
        shortLabel: '余力あり',
        hex: '#15803d',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        textClass: 'text-emerald-700',
      };
    case 'crowded':
      return {
        label: '80〜99%（試算混雑注意）',
        shortLabel: '混雑注意',
        hex: '#b45309',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        textClass: 'text-amber-700',
      };
    case 'full':
      return {
        label: '100%以上（試算定員超過）',
        shortLabel: '定員超過',
        hex: '#b91c1c',
        badgeClass: 'bg-red-50 text-red-800 border-red-200',
        textClass: 'text-red-700',
      };
    case 'excluded':
      return {
        label: '当該比較条件の候補外',
        shortLabel: '候補外',
        hex: '#64748b',
        badgeClass: 'bg-slate-100 text-slate-600 border-slate-300',
        textClass: 'text-slate-500',
      };
  }
}

/**
 * 実績判定文字列をUI区分に正規化
 * 「対象資料に記載なし」を「未開設・閉鎖・0人」と同一視しない
 */
export function getOpeningStatusBadge(status: string | undefined): {
  kind: 'opened' | 'supplemented' | 'unlisted' | 'unknown';
  shortLabel: string;
  className: string;
} {
  if (!status) {
    return {
      kind: 'unknown',
      shortLabel: '記録未確認',
      className: 'text-slate-500',
    };
  }
  if (status.includes('市資料で開設確認')) {
    return {
      kind: 'opened',
      shortLabel: '開設確認',
      className: 'text-blue-700 font-semibold',
    };
  }
  if (status.includes('補足')) {
    return {
      kind: 'supplemented',
      shortLabel: '開設補足',
      className: 'text-sky-700 font-semibold',
    };
  }
  if (status.includes('記載なし')) {
    return {
      kind: 'unlisted',
      shortLabel: '資料記載なし',
      className: 'text-slate-500',
    };
  }
  return {
    kind: 'unknown',
    shortLabel: status,
    className: 'text-slate-600',
  };
}

/**
 * RESAS 2025年11月平日13時台の実配分データ + 比較条件に基づくシミュレーション
 * 施設別実備蓄数量は未確認のため、個別持ち日数は計算せず「未確認」と明示
 */
export function runT11Simulation(
  conditionKey: ScenarioConditionKey,
  selectedEventId: string,
  params: SimulationParameters
): {
  shelterResults: ShelterSimulationResult[];
  summary: SimulationSummary;
} {
  const condSummary = T11_DATA.resasSummaries.find(
    (s) => s.conditionKey === conditionKey
  );
  const allocMap = new Map<
    string,
    { pop: number; meshes: number; unallocGroups: number }
  >();
  for (const row of T11_DATA.resasAllocations) {
    if (row.conditionKey === conditionKey) {
      allocMap.set(row.commonId, {
        pop: row.allocatableStayPop,
        meshes: row.meshCount,
        unallocGroups: row.unallocatedGroupCount,
      });
    }
  }

  const shelterResults: ShelterSimulationResult[] = T11_DATA.shelters.map(
    (shelter) => {
      const isCandidateInMode = isShelterCandidateForCondition(
        shelter,
        conditionKey
      );
      const alloc = allocMap.get(shelter.commonId);
      const allocatableStayPop = isCandidateInMode ? (alloc?.pop ?? 0) : 0;
      const assignedMeshCount = isCandidateInMode ? (alloc?.meshes ?? 0) : 0;
      const unallocatedGroupCount = isCandidateInMode
        ? (alloc?.unallocGroups ?? 0)
        : 0;

      const selectedEventRecord =
        shelter.history.find((h) => h.eventId === selectedEventId) ?? null;

      if (!isCandidateInMode) {
        return {
          shelter,
          isCandidateInMode: false,
          allocatableStayPop: 0,
          assignedMeshCount: 0,
          unallocatedGroupCount: 0,
          estimatedEvacuees: 0,
          occupancyRate: null,
          occupancyLevel: 'excluded',
          remainingCapacity: null,
          stockpileStatusText: '未確認',
          selectedEventRecord,
        };
      }

      const estimatedEvacuees = Math.round(
        allocatableStayPop * params.hypotheticalEvacuationRate
      );
      const occupancyRate =
        shelter.capacity > 0
          ? Math.round((estimatedEvacuees / shelter.capacity) * 1000) / 10
          : null;
      const occupancyLevel = getOccupancyLevel(occupancyRate, true);
      const remainingCapacity = shelter.capacity - estimatedEvacuees;

      return {
        shelter,
        isCandidateInMode: true,
        allocatableStayPop,
        assignedMeshCount,
        unallocatedGroupCount,
        estimatedEvacuees,
        occupancyRate,
        occupancyLevel,
        remainingCapacity,
        stockpileStatusText: '未確認',
        selectedEventRecord,
      };
    }
  );

  const active = shelterResults.filter((r) => r.isCandidateInMode);
  const summary: SimulationSummary = {
    conditionKey,
    candidateCount: condSummary?.candidateCount ?? active.length,
    excludedCount: shelterResults.length - active.length,
    allocatableMeshes: condSummary?.allocatableMeshes ?? 0,
    allocatableStayPop:
      condSummary?.allocatablePop ??
      active.reduce((s, r) => s + r.allocatableStayPop, 0),
    unallocatableStayPop: condSummary?.unallocatablePop ?? 0,
    splitMeshes: condSummary?.splitMeshes ?? 0,
    excludedOtherMeshes: condSummary?.excludedOtherMeshes ?? 0,
    totalEstimatedEvacuees: active.reduce((s, r) => s + r.estimatedEvacuees, 0),
    totalCandidateCapacity: active.reduce((s, r) => s + r.shelter.capacity, 0),
    availableCount: active.filter((r) => r.occupancyLevel === 'available')
      .length,
    crowdedCount: active.filter((r) => r.occupancyLevel === 'crowded').length,
    fullCount: active.filter((r) => r.occupancyLevel === 'full').length,
  };

  return { shelterResults, summary };
}

function findMatchingGmapTest(
  originLat: number,
  originLng: number,
  commonId: string
): GmapTestRoute | null {
  for (const r of T11_DATA.gmapTestRoutes) {
    if (r.commonId !== commonId) continue;
    const dist = calculateHaversineMeters(
      originLat,
      originLng,
      r.originLat,
      r.originLng
    );
    if (dist <= 30) return r;
  }
  return null;
}

export function getRecommendedShelters(
  originLat: number,
  originLng: number,
  shelterResults: ShelterSimulationResult[],
  params: SimulationParameters,
  maxWalkMinutes = 5,
  limit = 3
): {
  recommended: RecommendedShelter[];
  nearestAlternative: RecommendedShelter | null;
} {
  const candidates: RecommendedShelter[] = [];
  const allAvailable: RecommendedShelter[] = [];

  for (const result of shelterResults) {
    if (!result.isCandidateInMode) continue;
    if (result.occupancyRate === null || result.occupancyRate >= 80) continue;

    const straightDistanceMeters = calculateHaversineMeters(
      originLat,
      originLng,
      result.shelter.lat,
      result.shelter.lng
    );
    const walkingDistanceMeters = Math.round(
      straightDistanceMeters * params.roadDetourFactor
    );
    const walkingMinutes = Math.max(
      1,
      Math.ceil(walkingDistanceMeters / params.walkingSpeedMetersPerMin)
    );
    const gmapTestMatch = findMatchingGmapTest(
      originLat,
      originLng,
      result.shelter.commonId
    );

    const entry: RecommendedShelter = {
      shelterResult: result,
      straightDistanceMeters,
      walkingDistanceMeters,
      walkingMinutes,
      gmapTestMatch,
    };

    allAvailable.push(entry);
    const effectiveMin = gmapTestMatch
      ? gmapTestMatch.displayMinutes
      : walkingMinutes;
    if (effectiveMin <= maxWalkMinutes) {
      candidates.push(entry);
    }
  }

  candidates.sort((a, b) => a.walkingDistanceMeters - b.walkingDistanceMeters);
  allAvailable.sort(
    (a, b) => a.walkingDistanceMeters - b.walkingDistanceMeters
  );

  return {
    recommended: candidates.slice(0, limit),
    nearestAlternative: allAvailable.length > 0 ? allAvailable[0] : null,
  };
}

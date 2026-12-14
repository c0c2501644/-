import {
  AreaAssignmentResult,
  AreaStayData,
  DisasterType,
  OccupancyLevel,
  RecommendedShelter,
  ShelterMaster,
  ShelterSimulationResult,
  SimulationParameters,
  SimulationSummary,
  TimeSlotId,
} from '../types/simulation';

const EARTH_RADIUS_M = 6371000;

/**
 * Haversine法による2点間の直線距離（m）
 */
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

/**
 * 充足率から判定区分を決定（80%未満=緑、80%以上100%未満=黄、100%以上=赤）
 */
export function getOccupancyLevel(
  occupancyRate: number | null,
  isExcludedByFlood: boolean
): OccupancyLevel {
  if (isExcludedByFlood || occupancyRate === null) {
    return 'excluded';
  }
  if (occupancyRate < 80) {
    return 'available';
  }
  if (occupancyRate < 100) {
    return 'crowded';
  }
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
        label: '余力あり（80%未満）',
        shortLabel: '余力あり',
        hex: '#16A34A',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        textClass: 'text-emerald-700',
      };
    case 'crowded':
      return {
        label: '混雑注意（80%〜99%）',
        shortLabel: '混雑注意',
        hex: '#D97706',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        textClass: 'text-amber-700',
      };
    case 'full':
      return {
        label: '満員・超過（100%以上）',
        shortLabel: '満員超過',
        hex: '#DC2626',
        badgeClass: 'bg-red-50 text-red-800 border-red-200',
        textClass: 'text-red-700',
      };
    case 'excluded':
      return {
        label: '浸水想定区域・対象外',
        shortLabel: '浸水除外',
        hex: '#64748B',
        badgeClass: 'bg-slate-100 text-slate-600 border-slate-300',
        textClass: 'text-slate-500',
      };
  }
}

/**
 * 設計書 第8章「処理フロー」に完全準拠した推計エンジン
 * 1. シナリオ（災害種別・時間帯）を選択
 * 2. 時間帯の滞留人口をエリアごとに取得
 * 3. 滞留人口 × 災害別避難率 = エリア避難者数
 * 4. エリア中心から最寄りの開設可能避難所へ割り当て（洪水時は浸水想定区域を除外）
 * 5. 避難所ごとの推定避難者数・充足率・備蓄持ち日数を計算
 */
export function runEvacuationSimulation(
  disaster: DisasterType,
  timeSlot: TimeSlotId,
  shelters: ShelterMaster[],
  areas: AreaStayData[],
  params: SimulationParameters
): {
  shelterResults: ShelterSimulationResult[];
  areaAssignments: AreaAssignmentResult[];
  summary: SimulationSummary;
} {
  const evacuationRate = params.evacuationRates[disaster];

  // 洪水時は浸水想定区域内の避難所を候補から外す
  const eligibleShelters = shelters.filter(
    (s) => !(disaster === 'flood' && s.inFloodZone)
  );

  // Step 2-4: エリアごとの避難者数推計と最寄り避難所割り当て
  const areaAssignments: AreaAssignmentResult[] = areas.map((area) => {
    const stayPopulation = area.weekdayPopulation[timeSlot];
    const estimatedEvacuees = Math.round(stayPopulation * evacuationRate);

    let nearestShelter: ShelterMaster | null = null;
    let minDistance = Infinity;

    for (const shelter of eligibleShelters) {
      const dist = calculateHaversineMeters(
        area.lat,
        area.lng,
        shelter.lat,
        shelter.lng
      );
      if (dist < minDistance) {
        minDistance = dist;
        nearestShelter = shelter;
      }
    }

    return {
      areaId: area.id,
      areaName: area.name,
      district: area.district,
      areaLat: area.lat,
      areaLng: area.lng,
      stayPopulation,
      evacuationRate,
      estimatedEvacuees,
      assignedShelterId: nearestShelter ? nearestShelter.id : null,
      assignedShelterName: nearestShelter ? nearestShelter.name : null,
      distanceMeters: nearestShelter ? minDistance : null,
    };
  });

  // Step 5: 避難所ごとの集計・充足率・持ち日数算出
  const shelterResults: ShelterSimulationResult[] = shelters.map((shelter) => {
    const isExcludedByFlood = disaster === 'flood' && shelter.inFloodZone;
    const assignedAreas = areaAssignments.filter(
      (a) => a.assignedShelterId === shelter.id
    );

    if (isExcludedByFlood) {
      return {
        shelter,
        isExcludedByFlood: true,
        estimatedEvacuees: 0,
        occupancyRate: null,
        occupancyLevel: 'excluded',
        remainingCapacity: null,
        stockpileDays: null,
        stockpileStatusText: '対象外',
        assignedAreas: [],
      };
    }

    const estimatedEvacuees = assignedAreas.reduce(
      (sum, a) => sum + a.estimatedEvacuees,
      0
    );

    const occupancyRate =
      shelter.capacity > 0
        ? Math.round((estimatedEvacuees / shelter.capacity) * 1000) / 10
        : null;

    const occupancyLevel = getOccupancyLevel(occupancyRate, false);
    const remainingCapacity = shelter.capacity - estimatedEvacuees;

    // 備蓄の持ち日数計算（水・食料の少ない方をボトルネックとして算出、欠損項目があれば「不明」）
    let stockpileDays: number | null = null;
    let stockpileStatusText = '不明';

    const { waterLiters, foodMeals } = shelter.stockpile;
    if (waterLiters !== null && foodMeals !== null) {
      if (estimatedEvacuees === 0) {
        stockpileDays = 99;
        stockpileStatusText = '余裕（避難者0）';
      } else {
        const waterDays =
          waterLiters /
          (estimatedEvacuees * params.waterLitersPerPersonPerDay);
        const foodDays =
          foodMeals / (estimatedEvacuees * params.foodMealsPerPersonPerDay);
        const rawDays = Math.min(waterDays, foodDays);
        stockpileDays = Math.round(rawDays * 10) / 10;
        stockpileStatusText = `${stockpileDays.toFixed(1)}日`;
      }
    }

    return {
      shelter,
      isExcludedByFlood: false,
      estimatedEvacuees,
      occupancyRate,
      occupancyLevel,
      remainingCapacity,
      stockpileDays,
      stockpileStatusText,
      assignedAreas,
    };
  });

  // サマリー統計
  const activeResults = shelterResults.filter((r) => !r.isExcludedByFlood);
  const availableCount = activeResults.filter(
    (r) => r.occupancyLevel === 'available'
  ).length;
  const crowdedCount = activeResults.filter(
    (r) => r.occupancyLevel === 'crowded'
  ).length;
  const fullCount = activeResults.filter(
    (r) => r.occupancyLevel === 'full'
  ).length;

  const validStockpileResults = activeResults.filter(
    (r) => r.stockpileDays !== null && r.estimatedEvacuees > 0
  );
  validStockpileResults.sort(
    (a, b) => (a.stockpileDays ?? 999) - (b.stockpileDays ?? 999)
  );

  const summary: SimulationSummary = {
    totalStayPopulation: areaAssignments.reduce(
      (sum, a) => sum + a.stayPopulation,
      0
    ),
    totalEstimatedEvacuees: areaAssignments.reduce(
      (sum, a) => sum + a.estimatedEvacuees,
      0
    ),
    totalEligibleCapacity: activeResults.reduce(
      (sum, r) => sum + r.shelter.capacity,
      0
    ),
    activeSheltersCount: activeResults.length,
    excludedSheltersCount: shelterResults.length - activeResults.length,
    availableCount,
    crowdedCount,
    fullCount,
    shortestStockpileShelter:
      validStockpileResults.length > 0 ? validStockpileResults[0] : null,
  };

  return { shelterResults, areaAssignments, summary };
}

/**
 * F-06 避難所の推薦ロジック
 * 条件:
 * - 浸水想定区域（洪水時）を除外
 * - 充足率 80% 未満
 * - 現在地から徒歩 5 分以内（道路迂回係数込みで 400m 以内）
 * - 距離が近い順に最大 3 件返却
 */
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
  const allAvailableByDistance: RecommendedShelter[] = [];

  for (const result of shelterResults) {
    if (result.isExcludedByFlood) continue;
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

    const entry: RecommendedShelter = {
      shelterResult: result,
      straightDistanceMeters,
      walkingDistanceMeters,
      walkingMinutes,
    };

    allAvailableByDistance.push(entry);

    if (walkingMinutes <= maxWalkMinutes) {
      candidates.push(entry);
    }
  }

  candidates.sort((a, b) => a.walkingDistanceMeters - b.walkingDistanceMeters);
  allAvailableByDistance.sort(
    (a, b) => a.walkingDistanceMeters - b.walkingDistanceMeters
  );

  return {
    recommended: candidates.slice(0, limit),
    nearestAlternative:
      allAvailableByDistance.length > 0 ? allAvailableByDistance[0] : null,
  };
}

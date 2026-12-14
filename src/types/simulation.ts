export type DisasterType = 'earthquake' | 'flood';

export type TimeSlotId = 'morning' | 'daytime' | 'evening' | 'night';

export type OccupancyLevel = 'available' | 'crowded' | 'full' | 'excluded';

export interface StockpileData {
  /** 飲料水 (L) - 未公表・欠損の場合は null */
  waterLiters: number | null;
  /** 非常食 (食) - 未公表・欠損の場合は null */
  foodMeals: number | null;
  /** 毛布 (枚) - 未公表・欠損の場合は null */
  blankets: number | null;
  /** 按分根拠メモ */
  allocationNote: string;
}

export interface ShelterMaster {
  id: string;
  name: string;
  address: string;
  category: '小学校' | '中学校' | '高校' | '市民センター' | '文化・交流施設';
  lat: number;
  lng: number;
  capacity: number;
  /** 洪水浸水想定区域内に該当するか */
  inFloodZone: boolean;
  floodRiskNote: string;
  elevationNote: string;
  stockpile: StockpileData;
}

export interface AreaStayData {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  /** マチレポ平日パターンにもとづく時間帯別の滞留人口 (人) */
  weekdayPopulation: Record<TimeSlotId, number>;
}

export interface PresetLocation {
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
}

export interface SimulationParameters {
  evacuationRates: Record<DisasterType, number>;
  walkingSpeedMetersPerMin: number;
  roadDetourFactor: number;
  waterLitersPerPersonPerDay: number;
  foodMealsPerPersonPerDay: number;
}

export interface AreaAssignmentResult {
  areaId: string;
  areaName: string;
  district: string;
  areaLat: number;
  areaLng: number;
  stayPopulation: number;
  evacuationRate: number;
  estimatedEvacuees: number;
  assignedShelterId: string | null;
  assignedShelterName: string | null;
  distanceMeters: number | null;
}

export interface ShelterSimulationResult {
  shelter: ShelterMaster;
  isExcludedByFlood: boolean;
  estimatedEvacuees: number;
  occupancyRate: number | null; // % (0~), null if excluded
  occupancyLevel: OccupancyLevel;
  remainingCapacity: number | null;
  stockpileDays: number | null; // null if missing stockpile data or excluded
  stockpileStatusText: string; // e.g. "3.2日" or "不明" or "十分"
  assignedAreas: AreaAssignmentResult[];
}

export interface RecommendedShelter {
  shelterResult: ShelterSimulationResult;
  straightDistanceMeters: number;
  walkingDistanceMeters: number;
  walkingMinutes: number;
}

export interface SimulationSummary {
  totalStayPopulation: number;
  totalEstimatedEvacuees: number;
  totalEligibleCapacity: number;
  activeSheltersCount: number;
  excludedSheltersCount: number;
  availableCount: number; // <80%
  crowdedCount: number; // 80-99.9%
  fullCount: number; // >=100%
  shortestStockpileShelter: ShelterSimulationResult | null;
}

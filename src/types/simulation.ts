export type ScenarioConditionKey =
  | '基準_指定20施設'
  | '洪水○_指定避難所'
  | '洪水○_一時屋内プラン1'
  | '洪水○_一時屋内プラン2';

export type OccupancyLevel = 'available' | 'crowded' | 'full' | 'excluded';

export type CityFloodSymbol = '○' | '△' | '―';

export interface SolarRecord {
  solarKw: number | null;
  batteryKwh: number | null;
  batteryNote: string;
  sourceDate: string;
  note: string;
  sourceUrl: string;
}

export interface WheelchairToiletDetail {
  name: string;
  floor: string;
  gender: string;
  doorType: string;
  width80cm: string;
  turn150cm: string;
  backrest: string;
  handrail: string;
  ostomate: string;
  ostomateWarm: string;
  careBed: string;
  diaperTable: string;
  babyChair: string;
  emergencyBtn: string;
  disasterUsability: string;
  updatedYm: string;
  sourceUrl: string;
}

export interface EntranceInfo {
  targetRoutes: string;
  roadEndpointDesc: string;
  roadEndpointLat: number;
  roadEndpointLng: number;
  disasterOpenGate: string;
  disasterReception: string;
  stepFreePath: string;
  normalEntranceNote: string;
  mobilityEvidence: string;
  elevator: string;
  specialPhoneLocation: string;
  aedLocationNote: string;
  extraCheckNeeded: string;
}

export interface OpeningHistoryRecord {
  eventId: string;
  eventName: string;
  category: string;
  checkRange: string;
  status: string;
  reportedName: string;
  openType: string;
  openTime: string;
  closeTime: string;
  closeBasis: string;
  evacuees: number | null;
  households: number | null;
  countTiming: string;
  note: string;
  sourceUrlOpen: string;
  sourceUrlClose: string;
}

export interface OfficialShelter {
  displayNo: number;
  commonId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  stationDistanceM: number;
  capacity: number;
  cityFloodSymbol: string;
  cityLandslideSymbol: string;
  nationalRiverFlood: string;
  windFloodPlan1: boolean;
  windFloodPlan2: boolean;
  earthquakeOutdoorTemp: boolean;
  earthquakeDesignated: boolean;
  windFloodDesignated: boolean;
  normalAreaM2: number | null;
  normalSpaceLabel?: string;
  normalAreaRefPeople?: number | null;
  maxAreaM2: number | null;
  typhoon2019MaxPeople: number | null;
  warehouse: {
    no: string;
    type: string;
    floorAreaM2: number | null;
    locationNote: string;
    baseDate: string;
    stockStatus: string;
    waterLiters: number | null;
    foodMeals: number | null;
    blankets: number | null;
    note: string;
  };
  cooking: {
    status: string;
    mealsPerBatch: number | null;
    heatSource: string;
    baseDate: string;
    sourceUrl: string;
  };
  disasterToilet: {
    status: string;
    type: string;
    tempUnits: number | null;
    manholePorts: number | null;
    baseDate: string;
    sourceUrl: string;
  };
  solarRecords: SolarRecord[];
  wheelchairToiletSummary: {
    matchCount: number;
    status: string;
    width80cmFloors: string;
    turn150cmFloors: string;
    careBedFloors: string;
    diaperFloors: string;
    disasterUsability: string;
  };
  wheelchairToilets: WheelchairToiletDetail[];
  entranceInfo: EntranceInfo | null;
  history: OpeningHistoryRecord[];
  sourceUrl: string;
}

export interface EventMeta {
  id: string;
  name: string;
  category: string;
  range: string;
  sourceUrlOpen: string;
  sourceUrlClose: string;
}

export interface ResasConditionSummary {
  conditionKey: ScenarioConditionKey;
  candidateCount: number;
  allocatableMeshes: number;
  allocatablePop: number;
  splitMeshes: number;
  unallocatablePop: number;
  excludedOtherMeshes: number;
}

export interface ResasAllocation {
  conditionKey: ScenarioConditionKey;
  commonId: string;
  shelterName: string;
  allocatableStayPop: number;
  meshCount: number;
  unallocatedGroupCount: number;
}

export interface ResasUnallocatedGroup {
  conditionKey: ScenarioConditionKey;
  groupId: string;
  totalStayPop: number;
  meshCount: number;
  candidateBreakdown: string;
  handling: string;
}

export interface ResasHourlyFixedPoint {
  hour: number;
  commonGroupCount: number;
  commonMeshCount: number;
  coveragePct: number;
  stayPopulation: number;
}

export interface DetourSummary {
  lengthDeltaM: number;
  extraWalkSec80: number | null;
  cityTotalDiffM: number;
  shift17TotalDiffMinM: number;
  shift17TotalDiffMaxM: number;
  cityOver05DiffM: number;
  shift17Over05DiffMinM: number;
  shift17Over05DiffMaxM: number;
  riverA31aReductionM: number | null;
  riverName: string;
  judgment: string;
}

export interface RouteComparisonRow {
  routeId: string;
  variant: 'A' | 'B';
  variantLabel: string;
  destination: string;
  totalLengthM: number;
  cityTotalColoredM: number;
  cityColoredPct: number;
  cityOver05mM: number;
  uncoloredM: number;
  depthUnder05mM: number;
  depth05to1mM: number;
  depth1to3mM: number;
  depth3to5mM: number;
  depthOver5mM: number;
  shift17TotalMinM: number;
  shift17TotalMaxM: number;
  shift17Over05MinM: number;
  shift17Over05MaxM: number;
  a31aRiverOnlyM: number;
  originClassCity: string;
  destClassCity: string;
  note: string;
  googleRefMinutes: number | null;
  googleRefMeters: number | null;
  googleRefUrl: string;
  townsPassed: string;
  nearestFloodSpot: string;
  nearestFloodSpotDistM: number | null;
  detourSummary: DetourSummary | null;
}

export interface GmapTestRoute {
  id: string;
  commonId: string;
  facilityName: string;
  originType: string;
  originDesc: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  displayMinutes: number;
  displayMeters: number;
  viaRoad: string;
  judgment: string;
  checkedDate: string;
  url: string;
}

export interface TownWaterSummary {
  town: string;
  waterRowCount: number;
  floodingRowCount: number;
  latestDate: string;
}

export interface TownWaterRecord {
  town: string;
  date: string;
  damageType: string;
  cause: string;
  pdfPage: string;
  sourceUrl: string;
}

export interface RoadFloodSpot {
  no: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  baseDate: string;
  mapUrl: string;
  sourceUrl: string;
}

export interface CityStockpileItem {
  item: string;
  quantity: number;
  unit: string;
  baseDate: string;
  sourceUrl: string;
  note: string;
}

export interface WaterStation {
  no: number;
  metroNo: string;
  name: string;
  address: string;
  capacityM3: number | null;
  containers: number | null;
  baseDate: string;
  suspensionStatus: string;
  stopStart: string;
  stopEnd: string;
  checkedDate: string;
  sourceUrl: string;
}

export interface Typhoon2024Point {
  timestamp: string;
  openCount: number | null;
  acceptingCount: number | null;
  evacuees: number | null;
  households: number | null;
  note: string;
  sourceUrl: string;
}

export interface Eq2011ShelterRow {
  name: string;
  maxCapacityRecord: string;
  t2252: string;
  t0400: string;
  t0900: string;
  t1000: string;
  t1140: string;
  note: string;
}

export interface CensusMesh {
  meshId: string;
  lat: number;
  lng: number;
  stationDistM: number;
  population: number | null;
  households: number | null;
}

export interface PedestrianHourlyPoint {
  hour: number;
  totalPassings: number;
}

export interface MetroEstimateRef {
  category: string;
  targetTime: string;
  indicator: string;
  people: number | null;
  note: string;
}

export interface JrStationPoint {
  label: string;
  osmNodeId: string;
  lat: number;
  lng: number;
  stationMapUrl: string;
  osmUrl: string;
  note: string;
}

export interface Eq2011LogRow {
  timestamp: string;
  precision: string;
  location: string;
  recordType: string;
  minPeople: number | null;
  maxPeople: number | null;
  note: string;
  sourceUrl: string;
}

export interface Typhoon2019FacilityRow {
  order: number;
  openType: string;
  name: string;
  commonId: string;
  maxHouseholds: number;
  maxPeople: number;
  openTime: string;
  closeTime: string;
  note: string;
  source: string;
}

export interface Typhoon2024FacilityRow {
  no: number;
  name: string;
  address: string;
  commonId: string;
  currentName: string;
  openTime: string;
  countTiming: string;
  statusLabel: string;
  evacuees: number;
  households: number;
  day2Status: string;
  day2People18: number | null;
  note: string;
  report1Url: string;
}

export interface Event2026DetailRow {
  event: string;
  name: string;
  commonId: string;
  openTime: string;
  closeTime: string;
  people: number;
  readMethod: string;
  source: string;
}

export interface PublicEvacSurveyRow {
  disaster: string;
  region: string;
  response: string;
  count: number;
  denominator: number;
  publishedPct: number;
  note: string;
  sourceUrl: string;
}

export interface HachiojiSeniorSurveyRow {
  question: string;
  answer: string;
  count: number;
  denominator: number;
  pct: number;
  period: string;
  note: string;
  sourceUrl: string;
}

export interface EvacRateRuleRow {
  target: string;
  numerator: string;
  denominator: string;
  finding: string;
  recommendation: string;
  sourceUrl: string;
}

export interface AdditionalFloodEventRow {
  event: string;
  scope: string;
  timestamp: string;
  indicator: string;
  people: number | null;
  households: number | null;
  facilities: number | null;
  note: string;
  sourceUrl: string;
}

export interface RouteTileAuditRow {
  routeId: string;
  tileColoredM: number;
  a31aPolygonM: number;
  tileMissingM: number;
  missingWithA31aM: number;
  riverName: string;
  note: string;
}

export interface OsmWalkTestRow {
  commonId: string;
  facility: string;
  category: string;
  originLandmark: string;
  networkDistM: number;
  straightDistM: number;
  refSeconds80: number;
  note: string;
}

export interface CitationRow {
  group: string;
  id: string;
  source: string;
  section: string;
  url: string;
  checkedDate: string;
}

export interface PedestrianYearComparePoint {
  hour: number;
  y2024: number;
  y2025: number;
}

export interface StockpileStandardRow {
  category: string;
  item: string;
  value: number | null;
  unit: string;
  target: string;
  caution: string;
  source: string;
  sourceUrl: string;
}

export interface StockpileAuditRow {
  target: string;
  title: string;
  baseDate: string;
  page: string;
  finding: string;
  adoptionStatus: string;
  sourceUrl: string;
}

export interface NagaikeRefStockpileRow {
  facility: string;
  inTarget20: string;
  baseDate: string;
  item: string;
  quantity: number;
  unit: string;
  sourceUrl: string;
  note: string;
}

export interface CityWaterDocRow {
  sourceDoc: string;
  subject: string;
  baseDate: string;
  value: number;
  unit: string;
  caution: string;
}

export interface TempStayFacilityRow {
  category: string;
  docNo: string;
  name: string;
  address: string;
  baseDate: string;
  sameShelterId: string;
  openingStatus: string;
  sourceRef: string;
}

export interface DaytimePopSummaryRow {
  scope: string;
  townCount: number;
  matchedTownCount: number;
  daytimePop: number;
  residentialPop: number;
  diff: number;
  ratioPct: number;
  caution: string;
}

export interface DaytimePopTownRow {
  keyCode: string;
  town: string;
  relation: string;
  minDistM: number;
  maxDistM: number;
  repDistM: number;
  daytimePop: number;
  residentialPop: number;
  diff: number;
  ratioPct: number;
  areaKm2: number;
  note: string;
}

export interface PedestrianWeekdayHolidayPoint {
  hour: number;
  weekday: number;
  holiday: number;
}

export interface MachirepoHourlyPoint {
  hour: number;
  weekdayPop: number;
  holidayPop: number;
  weekdayRate: number;
  holidayRate: number;
}

export interface MachirepoDailySummary {
  day: string;
  weekday: string;
  avgPop: number;
  minPop: number;
  maxPop: number;
  peakHour: number;
}

export interface ConprenoMetaItem {
  item: string;
  value: string;
}

export interface ConprenoRankingRow {
  rank: number;
  location: string;
  address: string;
  meshId: string;
}

export interface ConprenoShelterMatchRow {
  displayNo: number;
  commonId: string;
  name: string;
  matchCount: number;
  rank: number | null;
  meshIds: string;
  status: string;
}

export interface Resas13BreakdownRow {
  category: string;
  meshCount: number;
  stayPop: number | null;
  note: string;
  source: string;
}

export interface Resas20DetailRow {
  displayNo: number;
  commonId: string;
  shelterName: string;
  assignedMeshes: number;
  adoptedMeshes: number;
  excludedMeshes: number;
  standaloneCount: number;
  regionalCount: number;
  standalonePop: number;
  regionalPop: number;
  knownTotalPop: number;
  adoptedIds: string;
  excludedIds: string;
}

export interface Resas7SplitGroupRow {
  groupId: string;
  meshCount: number;
  totalPop: number;
  breakdown: string;
}

export interface ResasWindowPoint {
  window: string;
  hour: number;
  commonGroupCount: number;
  commonMeshCount: number;
  coveragePct: number;
  stayPop: number;
}

export interface ResasCentral12HourlyPoint {
  hour: number;
  total: number;
}

export interface Resas192MeshAuditRow {
  meshId: string;
  lat: number;
  lng: number;
  centerFloodLegend: string;
  coloredPct: number;
  maxDepthClass: string;
  coloredHours: number;
  aggId: string;
  adoptionStatus: string;
  standalonePop: number | null;
}

export interface ResidentRegisterTownRow {
  town: string;
  households: number;
  male: number;
  female: number;
  total: number;
  baseDate: string;
  sourceRow: number;
  source: string;
}

export interface Resas3MeshWdHdRow {
  month: string;
  dayType: string;
  hour: number;
  label: string;
  meshId: string;
  lat: number;
  lng: number;
  pop: number;
  source: string;
}

export interface ResasLegendHourlyRow {
  hour: number;
  b12: number;
  b23: number;
  b34: number;
  b45: number;
  b56: number;
  b67: number;
  b78: number;
  b89: number;
  b910: number;
  coloredCount: number;
  colorlessCount: number;
  topClassCount: number;
}

export interface MachirepoPublicStatRow {
  radiusM: number;
  nightPop: number;
  households: number;
  period: string;
  centerLat: number;
  centerLng: number;
  source: string;
}

export interface ConprenoCheckNoteRow {
  feature: string;
  location: string;
  finding: string;
  plannedUse: string;
  source: string;
}

export interface DriveCatalogRow {
  path: string;
  url: string;
  category: string;
}

export interface T11Dataset {
  shelters: OfficialShelter[];
  eventsMeta: EventMeta[];
  resasSummaries: ResasConditionSummary[];
  resasAllocations: ResasAllocation[];
  resasGroups: ResasUnallocatedGroup[];
  resasHourlyFixed: ResasHourlyFixedPoint[];
  routeComparisons: RouteComparisonRow[];
  gmapTestRoutes: GmapTestRoute[];
  townWaterSummary: TownWaterSummary[];
  townWaterRecords: TownWaterRecord[];
  roadFloodSpots: RoadFloodSpot[];
  cityStockpile: CityStockpileItem[];
  waterStations: WaterStation[];
  typhoon2024Timeline: Typhoon2024Point[];
  eq2011Shelters: Eq2011ShelterRow[];
  censusMeshes: CensusMesh[];
  pedestrianHourlyTotal: PedestrianHourlyPoint[];
  metroEstimateRef: MetroEstimateRef[];
  jrStationPoints: JrStationPoint[];
  eq2011Log: Eq2011LogRow[];
  typhoon2019All36: Typhoon2019FacilityRow[];
  typhoon2024All26: Typhoon2024FacilityRow[];
  events2026Detail: Event2026DetailRow[];
  publicEvacSurveys: PublicEvacSurveyRow[];
  hachiojiSeniorSurvey: HachiojiSeniorSurveyRow[];
  evacRateRules: EvacRateRuleRow[];
  additionalFloodEvents: AdditionalFloodEventRow[];
  routeTileAudit: RouteTileAuditRow[];
  osmWalkTests: OsmWalkTestRow[];
  citations: CitationRow[];
  pedestrianYearCompare: PedestrianYearComparePoint[];
  stockpileStandards: StockpileStandardRow[];
  stockpileAuditLog: StockpileAuditRow[];
  nagaikeRefStockpile: NagaikeRefStockpileRow[];
  cityWaterDocs: CityWaterDocRow[];
  tempStayFacilities: TempStayFacilityRow[];
  daytimePopSummary: DaytimePopSummaryRow[];
  daytimePopTowns: DaytimePopTownRow[];
  pedestrianWeekdayHoliday: PedestrianWeekdayHolidayPoint[];
  machirepoHourly: MachirepoHourlyPoint[];
  machirepoDaily: MachirepoDailySummary[];
  conprenoMeta: ConprenoMetaItem[];
  conprenoTop100: ConprenoRankingRow[];
  conprenoShelterMatches: ConprenoShelterMatchRow[];
  resas13Breakdown: Resas13BreakdownRow[];
  resas20Detail: Resas20DetailRow[];
  resas7SplitGroups: Resas7SplitGroupRow[];
  resasWindows: ResasWindowPoint[];
  resasCentral12Hourly: ResasCentral12HourlyPoint[];
  resas192MeshesAudit: Resas192MeshAuditRow[];
  residentRegisterTowns: ResidentRegisterTownRow[];
  resas3MeshWdHd: Resas3MeshWdHdRow[];
  resasLegendHourly: ResasLegendHourlyRow[];
  machirepoPublicStats: MachirepoPublicStatRow[];
  conprenoCheckNotes: ConprenoCheckNoteRow[];
  driveCatalog: DriveCatalogRow[];
}

export interface PresetLocation {
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  category: 'station' | 'gmap_test';
  testMeta?: string;
}

export interface SimulationParameters {
  /** 比較試算用の仮定避難率（RESAS滞留人口に乗じる感度分析パラメータ。実測避難率ではない） */
  hypotheticalEvacuationRate: number;
  /** 徒歩速度 (m/分) */
  walkingSpeedMetersPerMin: number;
  /** 道路迂回係数（直線距離→徒歩距離の概算係数） */
  roadDetourFactor: number;
  /** 1人1日あたり仮定飲料水量 (L) */
  waterLitersPerPersonPerDay: number;
  /** 1人1日あたり仮定食料 (食) */
  foodMealsPerPersonPerDay: number;
}

export interface ShelterSimulationResult {
  shelter: OfficialShelter;
  isCandidateInMode: boolean;
  /** 分割せず配分できる RESAS 13時台滞留推計人口 (人) */
  allocatableStayPop: number;
  assignedMeshCount: number;
  unallocatedGroupCount: number;
  /** 仮定避難率を乗じた試算避難者数 (人) - 予測値ではない */
  estimatedEvacuees: number;
  /** 公表最大収容人数に対する試算比率 (%) */
  occupancyRate: number | null;
  occupancyLevel: OccupancyLevel;
  remainingCapacity: number | null;
  /** 施設別の実備蓄数量は未確認のため null */
  stockpileStatusText: string;
  /** 選択された履歴事例での実績判定 */
  selectedEventRecord: OpeningHistoryRecord | null;
}

export interface RecommendedShelter {
  shelterResult: ShelterSimulationResult;
  straightDistanceMeters: number;
  walkingDistanceMeters: number;
  walkingMinutes: number;
  gmapTestMatch: GmapTestRoute | null;
}

export interface SimulationSummary {
  conditionKey: ScenarioConditionKey;
  candidateCount: number;
  excludedCount: number;
  allocatableMeshes: number;
  allocatableStayPop: number;
  unallocatableStayPop: number;
  splitMeshes: number;
  excludedOtherMeshes: number;
  totalEstimatedEvacuees: number;
  totalCandidateCapacity: number;
  availableCount: number;
  crowdedCount: number;
  fullCount: number;
}

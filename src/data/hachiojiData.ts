import rawDataset from './t11Dataset.json';
import {
  PresetLocation,
  ScenarioConditionKey,
  SimulationParameters,
  T11Dataset,
} from '../types/simulation';

export const T11_DATA = rawDataset as T11Dataset;

export const HACHIOJI_STATION_CENTER = {
  lat: 35.656037,
  lng: 139.3391,
};

export interface ConditionMeta {
  key: ScenarioConditionKey;
  label: string;
  shortLabel: string;
  description: string;
  cautionNote: string;
}

/**
 * 八王子市の市域をおおまかに囲む長方形(南西, 北東)。
 * 市の西端は陣馬山付近、東端は南大沢・堀之内付近、北端は恩方、南端は相原付近。
 * 境界の形で切り抜くのではなく、地図の表示範囲を決めるためのおおよその値。
 */
export const HACHIOJI_CITY_BOUNDS: [[number, number], [number, number]] = [
  [35.59, 139.16],
  [35.73, 139.43],
];

/** 地図を動かせる範囲: 市域に周辺の余白を足したもの */
export const MAP_MAX_BOUNDS: [[number, number], [number, number]] = [
  [HACHIOJI_CITY_BOUNDS[0][0] - 0.04, HACHIOJI_CITY_BOUNDS[0][1] - 0.05],
  [HACHIOJI_CITY_BOUNDS[1][0] + 0.04, HACHIOJI_CITY_BOUNDS[1][1] + 0.05],
];

export const SCENARIO_CONDITIONS: ConditionMeta[] = [
  {
    key: '基準_指定20施設',
    label: '地震等（指定20施設すべて）',
    shortLabel: '全20施設',
    description:
      '対象20施設すべてを候補として、RESAS（2025年11月・平日13時台）の単独・地域合計メッシュを最寄り施設へ割り当てた基準ケース。',
    cautionNote: '実災害時の同時開設や実避難者数を予測するものではありません。',
  },
  {
    key: '洪水○_指定避難所',
    label: '洪水○記号の指定避難所（9施設）',
    shortLabel: '洪水○ 9施設',
    description:
      '市の洪水内水記号が「○」の9施設のみを候補にした比較条件。7件の地域合計グループ（27区画・4,930人）は施設別に分割不可のため未配分として分離表示。',
    cautionNote: '「○」は市資料の記号区分であり、無条件に安全とは限りません。',
  },
  {
    key: '洪水○_一時屋内プラン1',
    label: '洪水○かつ一時屋内プラン1（3施設）',
    shortLabel: 'プラン1 3施設',
    description:
      '洪水内水記号「○」かつ風水害一時屋内プラン1該当の3施設（第一小学校・大和田小学校・由井第一小学校）を候補とした比較条件。',
    cautionNote: '未配分グループ（19区画・4,330人）は合算せず別欄で表示します。',
  },
  {
    key: '洪水○_一時屋内プラン2',
    label: '洪水○かつ一時屋内プラン2（3施設）',
    shortLabel: 'プラン2 3施設',
    description:
      '洪水内水記号「○」かつ風水害一時屋内プラン2該当の3施設を候補とした比較条件。RESAS13時台の配分結果はプラン1と同一。',
    cautionNote: '実開設判断や浸水深の安全保証を示すものではありません。',
  },
];

export const DEFAULT_SIMULATION_PARAMS: SimulationParameters = {
  hypotheticalEvacuationRate: 0.15,
  walkingSpeedMetersPerMin: 80,
  roadDetourFactor: 1.25,
  waterLitersPerPersonPerDay: 3,
  foodMealsPerPersonPerDay: 3,
};

/**
 * 起点プリセット（JR八王子駅代表点および追加3 Googleマップ徒歩5分テスト起点）
 */
export const PRESET_LOCATIONS: PresetLocation[] = [
  {
    id: 'loc-jr-north-deck',
    name: 'JR八王子駅 北口側デッキ北端付近',
    description: '追加3・R02/R04テスト起点（第一小11分・第四小10分表示）',
    lat: 35.6563393,
    lng: 139.3391144,
    category: 'station',
  },
  {
    id: 'loc-jr-south-cross',
    name: 'JR八王子駅 南口交差点',
    description: '追加3・R06テスト起点（子安市民センター10分表示）',
    lat: 35.6539703,
    lng: 139.3381552,
    category: 'station',
  },
  {
    id: 'loc-yokoyama-po',
    name: '横山町郵便局前交差点付近',
    description: '追加3・R01テスト起点（第一小 2分・140m表示）',
    lat: 35.659939,
    lng: 139.3357549,
    category: 'gmap_test',
    testMeta: '第一小 2分 / 5分以内',
  },
  {
    id: 'loc-kaede-2min',
    name: 'かえで通り 第四小北側歩道',
    description: '追加3・R03テスト起点（第四小 2分・120m表示）',
    lat: 35.6588287,
    lng: 139.3456929,
    category: 'gmap_test',
    testMeta: '第四小 2分 / 5分以内',
  },
  {
    id: 'loc-kaede-4min',
    name: 'かえで通り方面 境界テスト（4分）',
    description: '追加3・R07テスト起点（第四小 4分・290m表示）',
    lat: 35.6599,
    lng: 139.34575,
    category: 'gmap_test',
    testMeta: '第四小 4分 / 5分以内',
  },
  {
    id: 'loc-kaede-5min',
    name: 'かえで通り方面 境界テスト（5分）',
    description: '追加3・R08テスト起点（第四小 5分・350m表示）',
    lat: 35.6602,
    lng: 139.34576,
    category: 'gmap_test',
    testMeta: '第四小 5分 / 境界上',
  },
  {
    id: 'loc-kaede-6min',
    name: 'かえで通り方面 境界テスト（6分）',
    description: '追加3・R09テスト起点（第四小 6分・400m表示）',
    lat: 35.6605,
    lng: 139.34578,
    category: 'gmap_test',
    testMeta: '第四小 6分 / 5分超',
  },
  {
    id: 'loc-koyasu-park',
    name: '子安公園通り 学校方面交差点',
    description: '追加3・R05テスト起点（子安市民センター 2分・170m表示）',
    lat: 35.6513876,
    lng: 139.3435217,
    category: 'gmap_test',
    testMeta: '子安市民C 2分 / 5分以内',
  },
  ...T11_DATA.jrStationPoints.map((pt, idx) => ({
    id: `loc-jr-osm-${idx}`,
    name: `JR八王子駅 ${pt.label}`,
    description: `OSMノード ${pt.osmNodeId} · ${pt.note}`,
    lat: pt.lat,
    lng: pt.lng,
    category: 'station' as const,
  })),
];

export const PDF_RESOURCES = {
  routeComparisonAdded8: {
    label: '追加8：内外水合成の経路比較PDF（2頁）',
    url: '/assets/aistudio/__8_______________84c81a51.pdf',
  },
  routeComparisonAdded7: {
    label: '追加7：河川洪水・迂回5案比較PDF（1頁）',
    url: '/assets/aistudio/__7______________3156d66e.pdf',
  },
  routeComparisonAdded5: {
    label: '追加5：河川洪水・履歴重ね合わせ地図PDF（1頁）',
    url: '/assets/aistudio/__5_______________________e8c04506.pdf',
  },
};

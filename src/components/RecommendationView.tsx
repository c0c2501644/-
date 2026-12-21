import { ArrowRight, Crosshair, ExternalLink, MapPin, Navigation } from 'lucide-react';
import {
  PresetLocation,
  RecommendedShelter,
  ScenarioConditionKey,
} from '../types/simulation';
import {
  PRESET_LOCATIONS,
  SCENARIO_CONDITIONS,
  T11_DATA,
} from '../data/hachiojiData';
import { getOpeningStatusBadge } from '../utils/simulationEngine';

interface RecommendationViewProps {
  conditionKey: ScenarioConditionKey;
  selectedEventId: string;
  currentLocation: { id?: string; name: string; lat: number; lng: number };
  onSelectPresetLocation: (preset: PresetLocation) => void;
  onStartPickOnMap: () => void;
  recommended: RecommendedShelter[];
  nearestAlternative: RecommendedShelter | null;
  onInspectOnMap: (commonId: string) => void;
}

export function RecommendationView({
  conditionKey,
  selectedEventId,
  currentLocation,
  onSelectPresetLocation,
  onStartPickOnMap,
  recommended,
  nearestAlternative,
  onInspectOnMap,
}: RecommendationViewProps) {
  const condMeta = SCENARIO_CONDITIONS.find((c) => c.key === conditionKey);
  const eventMeta = T11_DATA.eventsMeta.find((e) => e.id === selectedEventId);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>比較条件：{condMeta?.shortLabel}</span>
              <span aria-hidden="true">·</span>
              <span>照合事例：{eventMeta?.name}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
              余力候補の推薦テスト（最大3件）
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              当該比較条件の候補施設から、試算充足率80%未満かつ徒歩5分以内（追加3のGoogleマップ一致時は表示分、それ以外は迂回係数1.25倍換算）を近い順に提示します。過去の「資料記載なし」は閉鎖や現在の状態とみなしません。
            </p>
          </div>
          <button
            type="button"
            onClick={onStartPickOnMap}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Crosshair className="w-4 h-4" />
            <span>地図上で現在地を選択</span>
          </button>
        </div>

        {/* Origin Presets */}
        <section aria-labelledby="origin-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="origin-heading" className="text-sm font-semibold text-slate-900">
              出発地点（駅代表点・追加3 徒歩5分境界テスト起点）
            </h2>
            <div className="text-xs text-slate-600 flex items-center gap-1.5 font-mono-tabular">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{currentLocation.name}</span>
              <span className="text-slate-400">
                ({currentLocation.lat.toFixed(5)}, {currentLocation.lng.toFixed(5)})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PRESET_LOCATIONS.map((preset) => {
              const isSelected = currentLocation.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPresetLocation(preset)}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white border-blue-600 ring-1 ring-blue-600'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-[11px] text-slate-500 flex items-center justify-between gap-1">
                    <span>
                      {preset.category === 'station' ? '駅代表点' : '5分検証起点'}
                    </span>
                    {isSelected && (
                      <span className="font-semibold text-blue-700">選択中</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">
                    {preset.name}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {preset.testMeta ?? preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Results */}
        <section aria-labelledby="rec-results-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="rec-results-heading" className="text-sm font-semibold text-slate-900">
              推薦候補（試算80%未満 · 徒歩5分以内 · 実開設や安全は未保証）
            </h2>
            <span className="text-xs text-slate-500 font-mono-tabular">
              該当 {recommended.length} 件 / 最大 3 件
            </span>
          </div>

          {recommended.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  徒歩5分以内に条件を満たす候補施設がありません
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  現在の起点から徒歩5分圏内に「当該比較条件の候補」かつ「試算充足率80%未満」の施設がありません。境界テスト起点（例：かえで通り 4分・5分・6分）を切り替えて挙動を確認できます。
                </p>
              </div>

              {nearestAlternative && (
                <div className="border-t border-slate-200 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      最寄りの候補（5分超・試算80%未満）
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {nearestAlternative.shelterResult.shelter.name}
                    </div>
                    <div className="text-xs text-slate-600 font-mono-tabular mt-1 flex flex-wrap items-center gap-2">
                      <span>
                        {nearestAlternative.gmapTestMatch
                          ? `Google表示 ${nearestAlternative.gmapTestMatch.displayMinutes}分（${nearestAlternative.gmapTestMatch.displayMeters}m）`
                          : `推計約 ${nearestAlternative.walkingMinutes}分（${nearestAlternative.walkingDistanceMeters}m）`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-semibold">
                        試算比率 {nearestAlternative.shelterResult.occupancyRate?.toFixed(1)}%
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        施設別備蓄: 未確認
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectOnMap(nearestAlternative.shelterResult.shelter.commonId)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>地図で確認</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 overflow-hidden">
              {recommended.map((item, idx) => {
                const { shelterResult, walkingDistanceMeters, walkingMinutes, gmapTestMatch } = item;
                const { shelter, selectedEventRecord } = shelterResult;
                const openBadge = getOpeningStatusBadge(selectedEventRecord?.status);
                const gmapsUrl =
                  gmapTestMatch?.url ??
                  `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${shelter.lat},${shelter.lng}&travelmode=walking`;

                return (
                  <div
                    key={shelter.commonId}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular font-semibold text-slate-900">
                          第{idx + 1}候補
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{shelter.commonId}</span>
                        <span aria-hidden="true">·</span>
                        <span>市洪水内水 {shelter.cityFloodSymbol}</span>
                        <span aria-hidden="true">·</span>
                        <span className={openBadge.className}>
                          事例実績: {openBadge.shortLabel}
                          {selectedEventRecord?.evacuees !== null &&
                          selectedEventRecord?.evacuees !== undefined
                            ? `（${selectedEventRecord.evacuees}人）`
                            : ''}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {shelter.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-900 font-semibold font-mono-tabular">
                          <Navigation className="w-3.5 h-3.5 text-blue-600" />
                          <span>
                            {gmapTestMatch
                              ? `Google表示 ${gmapTestMatch.displayMinutes}分（${gmapTestMatch.displayMeters}m）`
                              : `推計徒歩約 ${walkingMinutes}分（${walkingDistanceMeters}m）`}
                          </span>
                        </div>
                        <div className="font-mono-tabular text-emerald-700 font-semibold">
                          試算比率 {shelterResult.occupancyRate?.toFixed(1)}%
                        </div>
                        <div className="font-mono-tabular text-slate-600">
                          公表最大収容 {shelter.capacity.toLocaleString()}人
                        </div>
                        <div className="text-slate-500">
                          施設別備蓄: 未確認
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectOnMap(shelter.commonId)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>地図で確認</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={gmapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Google マップ</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

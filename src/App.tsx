import { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, MapPin, Navigation } from 'lucide-react';
import {
  DEFAULT_SIMULATION_PARAMS,
  DISASTER_INFO,
  HACHIOJI_AREAS,
  HACHIOJI_SHELTERS,
  PRESET_LOCATIONS,
  TIME_SLOTS,
} from './data/hachiojiData';
import {
  DisasterType,
  PresetLocation,
  SimulationParameters,
  TimeSlotId,
} from './types/simulation';
import {
  getOccupancyMeta,
  getRecommendedShelters,
  runEvacuationSimulation,
} from './utils/simulationEngine';
import { AppView, TopNav } from './components/TopNav';
import { ShelterMap } from './components/ShelterMap';
import { ShelterDetailPanel } from './components/ShelterDetailPanel';
import { RecommendationView } from './components/RecommendationView';
import { AuditView } from './components/AuditView';
import { AssumptionsView } from './components/AssumptionsView';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('map');
  const [disaster, setDisaster] = useState<DisasterType>('earthquake');
  const [timeSlot, setTimeSlot] = useState<TimeSlotId>('daytime');
  const [params, setParams] = useState<SimulationParameters>(
    DEFAULT_SIMULATION_PARAMS
  );

  const [selectedShelterId, setSelectedShelterId] = useState<string | null>(
    's-gakuen'
  );
  const [routeTargetShelterId, setRouteTargetShelterId] = useState<
    string | null
  >(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const [currentLocation, setCurrentLocation] = useState<{
    id?: string;
    name: string;
    lat: number;
    lng: number;
  }>({
    id: PRESET_LOCATIONS[0].id,
    name: PRESET_LOCATIONS[0].name,
    lat: PRESET_LOCATIONS[0].lat,
    lng: PRESET_LOCATIONS[0].lng,
  });

  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [showAssignmentLines, setShowAssignmentLines] = useState(true);
  const [showWalkRadius, setShowWalkRadius] = useState(true);

  // Run full simulation reactively whenever scenario or parameters change
  const { shelterResults, areaAssignments, summary } = useMemo(
    () =>
      runEvacuationSimulation(
        disaster,
        timeSlot,
        HACHIOJI_SHELTERS,
        HACHIOJI_AREAS,
        params
      ),
    [disaster, timeSlot, params]
  );

  // Run recommendation logic reactively
  const { recommended, nearestAlternative } = useMemo(
    () =>
      getRecommendedShelters(
        currentLocation.lat,
        currentLocation.lng,
        shelterResults,
        params,
        5,
        3
      ),
    [currentLocation, shelterResults, params]
  );

  const selectedShelterResult = useMemo(
    () =>
      shelterResults.find((r) => r.shelter.id === selectedShelterId) ?? null,
    [shelterResults, selectedShelterId]
  );

  const sortedShelters = useMemo(() => {
    return [...shelterResults].sort((a, b) => {
      if (a.isExcludedByFlood !== b.isExcludedByFlood) {
        return a.isExcludedByFlood ? 1 : -1;
      }
      return (b.occupancyRate ?? -1) - (a.occupancyRate ?? -1);
    });
  }, [shelterResults]);

  const walkRadiusMeters = Math.round(
    (5 * params.walkingSpeedMetersPerMin) / params.roadDetourFactor
  );

  const handleStartPickLocation = () => {
    setActiveView('map');
    setIsPickingLocation((prev) => !prev);
  };

  const handlePickLocationOnMap = (lat: number, lng: number) => {
    setCurrentLocation({
      name: '地図指定地点',
      lat,
      lng,
    });
    setIsPickingLocation(false);
    setRouteTargetShelterId(null);
  };

  const handleSelectPresetLocation = (preset: PresetLocation) => {
    setCurrentLocation({
      id: preset.id,
      name: preset.name,
      lat: preset.lat,
      lng: preset.lng,
    });
    setRouteTargetShelterId(null);
  };

  const handleInspectShelterOnMap = (shelterId: string) => {
    setSelectedShelterId(shelterId);
    setRouteTargetShelterId(shelterId);
    setActiveView('map');
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
      <TopNav
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          if (view !== 'map') {
            setIsPickingLocation(false);
          }
        }}
        isPickingLocation={isPickingLocation}
        onStartPickLocation={handleStartPickLocation}
      />

      {activeView === 'map' && (
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Left Control & Inspector Sidebar */}
          <aside className="w-full lg:w-[390px] xl:w-[410px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col max-h-[48vh] lg:max-h-none overflow-y-auto shrink-0">
            {/* F-01 Scenario Selector */}
            <div className="p-4 border-b border-slate-200 space-y-3.5">
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
                  災害シナリオ
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['earthquake', 'flood'] as DisasterType[]).map((type) => {
                    const active = disaster === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setDisaster(type)}
                        className={`py-1.5 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {type === 'earthquake' ? '地震（全施設対象）' : '洪水（浸水区域除外）'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                  <span className="font-semibold">発災時間帯（平日パターン）</span>
                  <span className="font-mono-tabular">
                    避難率 {(params.evacuationRates[disaster] * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                  {TIME_SLOTS.map((slot) => {
                    const active = timeSlot === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setTimeSlot(slot.id)}
                        className={`py-1.5 px-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {slot.label.split('（')[0]} {slot.range.slice(0, 2)}時
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {DISASTER_INFO[disaster].description}
                </p>
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-4 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/70">
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-slate-500">推計避難者</div>
                <div className="text-sm font-bold text-slate-900 font-mono-tabular mt-0.5">
                  {summary.totalEstimatedEvacuees.toLocaleString()}
                </div>
              </div>
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-emerald-700 font-medium">余力あり</div>
                <div className="text-sm font-bold text-emerald-700 font-mono-tabular mt-0.5">
                  {summary.availableCount}
                  <span className="text-[10px] font-normal ml-0.5">ヶ所</span>
                </div>
              </div>
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-amber-700 font-medium">混雑注意</div>
                <div className="text-sm font-bold text-amber-700 font-mono-tabular mt-0.5">
                  {summary.crowdedCount}
                  <span className="text-[10px] font-normal ml-0.5">ヶ所</span>
                </div>
              </div>
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-red-700 font-medium">満員超過</div>
                <div className="text-sm font-bold text-red-700 font-mono-tabular mt-0.5">
                  {summary.fullCount}
                  <span className="text-[10px] font-normal ml-0.5">ヶ所</span>
                </div>
              </div>
            </div>

            {/* Quick Origin & Recommendation Banner (F-06 preview) */}
            <div className="p-4 border-b border-slate-200 space-y-2.5 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">現在地: {currentLocation.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('recommend')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>推薦一覧 ({recommended.length}件)</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <select
                aria-label="現在地プリセット選択"
                value={currentLocation.id ?? 'custom'}
                onChange={(e) => {
                  const found = PRESET_LOCATIONS.find(
                    (p) => p.id === e.target.value
                  );
                  if (found) handleSelectPresetLocation(found);
                }}
                className="w-full text-xs bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400"
              >
                {!currentLocation.id && (
                  <option value="custom">地図指定地点（カスタム）</option>
                )}
                {PRESET_LOCATIONS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>

              {recommended.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {recommended.map((rec) => (
                    <button
                      key={rec.shelterResult.shelter.id}
                      type="button"
                      onClick={() =>
                        handleInspectShelterOnMap(rec.shelterResult.shelter.id)
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-md text-slate-800 transition-colors cursor-pointer"
                    >
                      <Navigation className="w-3 h-3 text-blue-600 shrink-0" />
                      <span className="truncate max-w-[140px]">
                        {rec.shelterResult.shelter.name
                          .replace('八王子市立', '')
                          .replace('八王子市', '')}
                      </span>
                      <span className="font-mono-tabular text-emerald-700 font-semibold">
                        {rec.walkingMinutes}分·{Math.round(rec.shelterResult.occupancyRate ?? 0)}%
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  徒歩5分以内に80%未満の避難所がありません。「推薦一覧」から最寄りの余力施設を確認できます。
                </p>
              )}
            </div>

            {/* Selected Shelter Detail OR Full Shelter List */}
            {selectedShelterResult ? (
              <ShelterDetailPanel
                result={selectedShelterResult}
                currentLocation={currentLocation}
                onClose={() => {
                  setSelectedShelterId(null);
                  setRouteTargetShelterId(null);
                }}
              />
            ) : (
              <div className="flex-1 flex flex-col">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                  <span>避難所一覧（充足率順 · ピン選択で詳細）</span>
                  <span>{shelterResults.length}施設</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {sortedShelters.map((res) => {
                    const meta = getOccupancyMeta(res.occupancyLevel);
                    return (
                      <li key={res.shelter.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedShelterId(res.shelter.id);
                            setFocusTrigger((n) => n + 1);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {res.shelter.name}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono-tabular mt-0.5 flex items-center gap-2">
                              {res.isExcludedByFlood ? (
                                <span>浸水想定区域内・開設対象外</span>
                              ) : (
                                <>
                                  <span>
                                    {res.estimatedEvacuees.toLocaleString()} /{' '}
                                    {res.shelter.capacity.toLocaleString()}人
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>備蓄 {res.stockpileStatusText}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`text-xs font-bold font-mono-tabular ${meta.textClass}`}
                            >
                              {res.occupancyRate !== null
                                ? `${res.occupancyRate.toFixed(0)}%`
                                : '除外'}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {meta.shortLabel}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </aside>

          {/* Main Interactive Map Area */}
          <section className="flex-1 relative min-h-[420px] lg:min-h-0">
            {/* Map Layer Toggles */}
            <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg p-1.5 shadow-sm flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 px-1.5 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                <span>表示</span>
              </span>
              <button
                type="button"
                onClick={() => setShowAssignmentLines((v) => !v)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  showAssignmentLines
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                エリア割当線
              </button>
              <button
                type="button"
                onClick={() => setShowWalkRadius((v) => !v)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  showWalkRadius
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                徒歩5分圏
              </button>
            </div>

            <ShelterMap
              shelterResults={shelterResults}
              areaAssignments={areaAssignments}
              selectedShelterId={selectedShelterId}
              onSelectShelter={(id) => {
                setSelectedShelterId(id);
                setRouteTargetShelterId(null);
              }}
              disaster={disaster}
              currentLocation={currentLocation}
              isPickingLocation={isPickingLocation}
              onPickLocation={handlePickLocationOnMap}
              showAssignmentLines={showAssignmentLines}
              showWalkRadius={showWalkRadius}
              routeTargetShelterId={routeTargetShelterId}
              walkRadiusMeters={walkRadiusMeters}
              focusTrigger={focusTrigger}
            />
          </section>
        </main>
      )}

      {activeView === 'recommend' && (
        <RecommendationView
          disaster={disaster}
          timeSlot={timeSlot}
          currentLocation={currentLocation}
          onSelectPresetLocation={handleSelectPresetLocation}
          onStartPickOnMap={handleStartPickLocation}
          recommended={recommended}
          nearestAlternative={nearestAlternative}
          onInspectOnMap={handleInspectShelterOnMap}
        />
      )}

      {activeView === 'audit' && (
        <AuditView
          disaster={disaster}
          timeSlot={timeSlot}
          areaAssignments={areaAssignments}
          shelterResults={shelterResults}
          summary={summary}
          evacuationRate={params.evacuationRates[disaster]}
          onSelectShelterOnMap={handleInspectShelterOnMap}
        />
      )}

      {activeView === 'assumptions' && (
        <AssumptionsView params={params} onChangeParams={setParams} />
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, MapPin, Navigation } from 'lucide-react';
import {
  DEFAULT_SIMULATION_PARAMS,
  PRESET_LOCATIONS,
  SCENARIO_CONDITIONS,
  T11_DATA,
} from './data/hachiojiData';
import {
  PresetLocation,
  ScenarioConditionKey,
  SimulationParameters,
} from './types/simulation';
import {
  getOccupancyMeta,
  getOpeningStatusBadge,
  getRecommendedShelters,
  runT11Simulation,
} from './utils/simulationEngine';
import { AppView, TopNav } from './components/TopNav';
import { ShelterMap } from './components/ShelterMap';
import { ShelterDetailPanel } from './components/ShelterDetailPanel';
import { RouteComparisonView } from './components/RouteComparisonView';
import { RecommendationView } from './components/RecommendationView';
import { AuditView } from './components/AuditView';
import { FacilitiesStockpileView } from './components/FacilitiesStockpileView';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('map');
  const [conditionKey, setConditionKey] =
    useState<ScenarioConditionKey>('基準_指定20施設');
  const [selectedEventId, setSelectedEventId] = useState<string>('T2024_10');
  const [params, setParams] = useState<SimulationParameters>(
    DEFAULT_SIMULATION_PARAMS
  );

  // Default highlight: 第四小学校 (demonstrates 0 evacuees opened in 2024 Typhoon 10 & 4/5/6 min test)
  const [selectedShelterId, setSelectedShelterId] = useState<string | null>(
    'E1320100143111'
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
  const [showWalkRadius, setShowWalkRadius] = useState(true);
  const [showCensusMeshes, setShowCensusMeshes] = useState(false);
  const [showFloodSpots, setShowFloodSpots] = useState(true);
  const [showGmapTests, setShowGmapTests] = useState(true);

  const { shelterResults, summary } = useMemo(
    () => runT11Simulation(conditionKey, selectedEventId, params),
    [conditionKey, selectedEventId, params]
  );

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
      shelterResults.find((r) => r.shelter.commonId === selectedShelterId) ??
      null,
    [shelterResults, selectedShelterId]
  );

  const sortedShelters = useMemo(() => {
    return [...shelterResults].sort((a, b) => {
      if (a.isCandidateInMode !== b.isCandidateInMode) {
        return a.isCandidateInMode ? -1 : 1;
      }
      return (b.occupancyRate ?? -1) - (a.occupancyRate ?? -1);
    });
  }, [shelterResults]);

  const walkRadiusMeters = Math.round(
    (5 * params.walkingSpeedMetersPerMin) / params.roadDetourFactor
  );

  const activeCondMeta = SCENARIO_CONDITIONS.find((c) => c.key === conditionKey);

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

  const handleInspectShelterOnMap = (commonId: string) => {
    setSelectedShelterId(commonId);
    setRouteTargetShelterId(commonId);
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
          <aside className="w-full lg:w-[400px] xl:w-[420px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col max-h-[50vh] lg:max-h-none overflow-y-auto shrink-0">
            {/* Condition Selector (追加4 4 modes) */}
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                  <span className="font-semibold">比較条件（RESAS 13時台）</span>
                  <span className="font-mono-tabular">
                    仮定避難率 {(params.hypotheticalEvacuationRate * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  {SCENARIO_CONDITIONS.map((cond) => {
                    const active = conditionKey === cond.key;
                    return (
                      <button
                        key={cond.key}
                        type="button"
                        onClick={() => setConditionKey(cond.key)}
                        className={`py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cond.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {activeCondMeta?.description}
                </p>
              </div>

              {/* Historical Opening Event Selector */}
              <div className="space-y-1">
                <label
                  htmlFor="event-select"
                  className="block text-[11px] font-semibold text-slate-500"
                >
                  重ね合わせる過去事例（開設実績「開」マーク）
                </label>
                <select
                  id="event-select"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400"
                >
                  {T11_DATA.eventsMeta.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}（{ev.range}）
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Summary KPI Strip (splittable vs unallocatable) */}
            <div className="grid grid-cols-4 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/70">
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-slate-500">配分可能滞留</div>
                <div className="text-xs font-bold text-slate-900 font-mono-tabular mt-0.5">
                  {summary.allocatableStayPop.toLocaleString()}
                </div>
              </div>
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-amber-800 font-medium">未配分合計</div>
                <div className="text-xs font-bold text-amber-800 font-mono-tabular mt-0.5">
                  {summary.unallocatableStayPop.toLocaleString()}
                </div>
              </div>
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-emerald-700 font-medium">候補 / 余力</div>
                <div className="text-xs font-bold text-emerald-700 font-mono-tabular mt-0.5">
                  {summary.candidateCount}/{summary.availableCount}
                </div>
              </div>
              <div className="p-2.5 text-center">
                <div className="text-[10px] text-red-700 font-medium">試算超過</div>
                <div className="text-xs font-bold text-red-700 font-mono-tabular mt-0.5">
                  {summary.fullCount}
                  <span className="text-[10px] font-normal ml-0.5">件</span>
                </div>
              </div>
            </div>

            {/* Origin & Quick Recommendation Preview */}
            <div className="p-3.5 border-b border-slate-200 space-y-2 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">起点: {currentLocation.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('recommend')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>推薦 ({recommended.length})</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <select
                aria-label="出発地点プリセット"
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

              {recommended.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {recommended.map((rec) => (
                    <button
                      key={rec.shelterResult.shelter.commonId}
                      type="button"
                      onClick={() =>
                        handleInspectShelterOnMap(
                          rec.shelterResult.shelter.commonId
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-md text-slate-800 transition-colors cursor-pointer"
                    >
                      <Navigation className="w-3 h-3 text-blue-600 shrink-0" />
                      <span className="truncate max-w-[120px]">
                        {rec.shelterResult.shelter.name}
                      </span>
                      <span className="font-mono-tabular text-emerald-700 font-semibold">
                        {rec.gmapTestMatch
                          ? `${rec.gmapTestMatch.displayMinutes}分`
                          : `${rec.walkingMinutes}分`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Shelter Detail OR List */}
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
                  <span>指定避難所一覧（20施設）</span>
                  <span>候補 {summary.candidateCount}件</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {sortedShelters.map((res) => {
                    const meta = getOccupancyMeta(res.occupancyLevel);
                    const openBadge = getOpeningStatusBadge(
                      res.selectedEventRecord?.status
                    );
                    return (
                      <li key={res.shelter.commonId}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedShelterId(res.shelter.commonId);
                            setFocusTrigger((n) => n + 1);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {res.shelter.displayNo}. {res.shelter.name}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                              <span>洪水 {res.shelter.cityFloodSymbol}</span>
                              <span aria-hidden="true">·</span>
                              <span className={openBadge.className}>
                                {openBadge.shortLabel}
                                {res.selectedEventRecord?.evacuees !== null &&
                                res.selectedEventRecord?.evacuees !== undefined
                                  ? `(${res.selectedEventRecord.evacuees}人)`
                                  : ''}
                              </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`text-xs font-bold font-mono-tabular ${meta.textClass}`}
                            >
                              {res.occupancyRate !== null
                                ? `${res.occupancyRate.toFixed(0)}%`
                                : '候補外'}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              定員 {res.shelter.capacity.toLocaleString()}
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

          {/* Main Interactive Map */}
          <section className="flex-1 relative min-h-[420px] lg:min-h-0">
            {/* Layer Toggles */}
            <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg p-1.5 shadow-sm flex flex-wrap items-center gap-1">
              <span className="text-[11px] text-slate-500 px-1 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">レイヤー</span>
              </span>
              <button
                type="button"
                onClick={() => setShowWalkRadius((v) => !v)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  showWalkRadius
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                徒歩5分圏
              </button>
              <button
                type="button"
                onClick={() => setShowFloodSpots((v) => !v)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  showFloodSpots
                    ? 'bg-amber-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                冠水注意(8)
              </button>
              <button
                type="button"
                onClick={() => setShowGmapTests((v) => !v)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  showGmapTests
                    ? 'bg-sky-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                5分検証(9)
              </button>
              <button
                type="button"
                onClick={() => setShowCensusMeshes((v) => !v)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  showCensusMeshes
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                国勢250m
              </button>
            </div>

            <ShelterMap
              shelterResults={shelterResults}
              selectedShelterId={selectedShelterId}
              onSelectShelter={(commonId) => {
                setSelectedShelterId(commonId);
                setRouteTargetShelterId(null);
              }}
              currentLocation={currentLocation}
              isPickingLocation={isPickingLocation}
              onPickLocation={handlePickLocationOnMap}
              showWalkRadius={showWalkRadius}
              showCensusMeshes={showCensusMeshes}
              showFloodSpots={showFloodSpots}
              showGmapTests={showGmapTests}
              routeTargetShelterId={routeTargetShelterId}
              walkRadiusMeters={walkRadiusMeters}
              focusTrigger={focusTrigger}
            />
          </section>
        </main>
      )}

      {activeView === 'routes' && <RouteComparisonView />}

      {activeView === 'recommend' && (
        <RecommendationView
          conditionKey={conditionKey}
          selectedEventId={selectedEventId}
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
          conditionKey={conditionKey}
          onChangeCondition={setConditionKey}
          selectedEventId={selectedEventId}
          onChangeEventId={setSelectedEventId}
          shelterResults={shelterResults}
          summary={summary}
          params={params}
          onChangeParams={setParams}
          onSelectShelterOnMap={handleInspectShelterOnMap}
        />
      )}

      {activeView === 'facilities' && (
        <FacilitiesStockpileView
          onSelectShelterOnMap={handleInspectShelterOnMap}
        />
      )}
    </div>
  );
}

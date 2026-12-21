import { useMemo, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { PDF_RESOURCES, T11_DATA } from '../data/hachiojiData';
import { RouteComparisonRow } from '../types/simulation';

type RouteSubTab = 'comparison' | 'entrances' | 'history';
type HazardSource = 'city_composite' | 'mlit_a31a';
type DepthMetric = 'total' | 'over05';

function formatSigned(val: number, unit = 'm'): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}${unit}`;
}

export function RouteComparisonView() {
  const [subTab, setSubTab] = useState<RouteSubTab>('comparison');
  const [hazardSource, setHazardSource] = useState<HazardSource>('city_composite');
  const [depthMetric, setDepthMetric] = useState<DepthMetric>('total');
  const [selectedRouteId, setSelectedRouteId] = useState<string>('R06');
  const [selectedTown, setSelectedTown] = useState<string>('すべて');

  const groupedRoutes = useMemo(() => {
    const map = new Map<string, RouteComparisonRow[]>();
    for (const row of T11_DATA.routeComparisons) {
      const list = map.get(row.routeId) ?? [];
      list.push(row);
      map.set(row.routeId, list);
    }
    return Array.from(map.entries()).map(([routeId, rows]) => {
      const base = rows.find((r) => r.variant === 'A') ?? rows[0];
      const detour = rows.find((r) => r.variant === 'B') ?? null;
      return { routeId, base, detour };
    });
  }, []);

  const maxLengthM = useMemo(() => {
    return Math.max(...T11_DATA.routeComparisons.map((r) => r.totalLengthM), 1080);
  }, []);

  const activeGroup = useMemo(
    () => groupedRoutes.find((g) => g.routeId === selectedRouteId) ?? groupedRoutes[0],
    [groupedRoutes, selectedRouteId]
  );

  const activeTileAudit = useMemo(
    () =>
      T11_DATA.routeTileAudit.find((a) => a.routeId === activeGroup?.base.routeId) ??
      null,
    [activeGroup]
  );

  const entranceShelters = useMemo(
    () => T11_DATA.shelters.filter((s) => s.entranceInfo !== null),
    []
  );

  const allWheelchairToilets = useMemo(() => {
    const rows: Array<{
      facilityName: string;
      commonId: string;
      toilet: (typeof T11_DATA.shelters)[number]['wheelchairToilets'][number];
    }> = [];
    for (const s of T11_DATA.shelters) {
      for (const wc of s.wheelchairToilets) {
        rows.push({ facilityName: s.name, commonId: s.commonId, toilet: wc });
      }
    }
    return rows;
  }, []);

  const filteredTownRecords = useMemo(() => {
    if (selectedTown === 'すべて') return T11_DATA.townWaterRecords;
    return T11_DATA.townWaterRecords.filter((r) => r.town === selectedTown);
  }, [selectedTown]);

  const getMetricValue = (row: RouteComparisonRow) => {
    if (hazardSource === 'mlit_a31a') return row.a31aRiverOnlyM;
    return depthMetric === 'total' ? row.cityTotalColoredM : row.cityOver05mM;
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>追加8（2026-12-16）</span>
              <span aria-hidden="true">·</span>
              <span>基準9経路＋既存迂回5案</span>
              <span aria-hidden="true">·</span>
              <span>授業テスト用資料</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
              内水・河川洪水の徒歩経路比較と入口設備
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
              八王子市ハザードマップ詳細図6（内外水合成）と国交省A31a（河川洪水のみ）を重ねた比較結果です。R08・R09は「全着色長」と「0.5m以上」で増減が逆転します。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={PDF_RESOURCES.routeComparisonAdded8.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>追加8 比較図PDF</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={PDF_RESOURCES.routeComparisonAdded7.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>追加7 迂回図PDF</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={PDF_RESOURCES.routeComparisonAdded5.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>追加5 河川・履歴PDF</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                { id: 'comparison', label: '経路14本・迂回比較' },
                { id: 'entrances', label: '入口候補・車いすトイレ(12件)' },
                { id: 'history', label: '町丁目 冠水履歴(16町)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  subTab === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === 'comparison' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setHazardSource('city_composite')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    hazardSource === 'city_composite'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  市合成（内外水）
                </button>
                <button
                  type="button"
                  onClick={() => setHazardSource('mlit_a31a')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    hazardSource === 'mlit_a31a'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  国交省A31a（河川のみ）
                </button>
              </div>

              {hazardSource === 'city_composite' && (
                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setDepthMetric('total')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      depthMetric === 'total'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    全着色長
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepthMetric('over05')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      depthMetric === 'over05'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    0.5m以上のみ
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {subTab === 'comparison' && (
          <div className="space-y-6">
            {/* Key findings strip (3 test priorities from 追加8) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setSelectedRouteId('R06')}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  selectedRouteId === 'R06'
                    ? 'bg-white border-slate-900 ring-1 ring-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-500">
                  優先テスト例 · R06（子安市民センター）
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  全着色長が短縮する唯一の迂回案
                </div>
                <div className="text-xs text-slate-600 font-mono-tabular mt-1">
                  約490m → 約171m（全長 +322m / 完全回避ではない）
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedRouteId('R08');
                  setHazardSource('city_composite');
                  setDepthMetric('over05');
                }}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  selectedRouteId === 'R08'
                    ? 'bg-white border-slate-900 ring-1 ring-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-500">
                  優先テスト例 · R08 / R09（第四小学校）
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  尺度で評価が逆転する経路
                </div>
                <div className="text-xs text-slate-600 font-mono-tabular mt-1">
                  全着色: 337→559m（増） / 0.5m以上: 215→140m（減）
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRouteId('R05')}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  selectedRouteId === 'R05'
                    ? 'bg-white border-slate-900 ring-1 ring-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-500">
                  優先テスト例 · R05（子安市民センター）
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  市合成で着色検出なし（0m）
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  安全・通行可能・受付開設済みを意味しない
                </div>
              </button>
            </div>

            {/* Stacked Depth Bars Chart */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    全14本の延長と浸水深階級の内訳（クリックで詳細）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    表示基準：
                    {hazardSource === 'city_composite'
                      ? `八王子市詳細図6（内外水合成・最大深側表示） · 指標：${depthMetric === 'total' ? '全着色長' : '0.5m以上のみ'}`
                      : '国交省 国土数値情報A31a（2025年度・河川洪水のみ・内水対象外）'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-slate-300 inline-block" />
                    無着色
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-[#eab308] inline-block" />
                    0.5m未満
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-[#ea580c] inline-block" />
                    0.5〜1m未満
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-[#881337] inline-block" />
                    1〜3m未満
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {groupedRoutes.map(({ routeId, base, detour }) => {
                  const isSelected = selectedRouteId === routeId;
                  const rowsToRender = detour ? [base, detour] : [base];
                  const baseVal = getMetricValue(base);
                  const detourVal = detour ? getMetricValue(detour) : null;
                  const delta = detourVal !== null ? detourVal - baseVal : null;

                  return (
                    <div
                      key={routeId}
                      onClick={() => setSelectedRouteId(routeId)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedRouteId(routeId);
                        }
                      }}
                      className={`px-5 py-3.5 transition-colors cursor-pointer ${
                        isSelected ? 'bg-slate-50/90' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono-tabular font-bold text-slate-900">
                            {routeId}
                          </span>
                          <span className="text-slate-600">{base.destination}方面</span>
                          {base.googleRefMinutes !== null && (
                            <span className="text-[11px] text-slate-400 font-mono-tabular">
                              · Google参考 {base.googleRefMinutes}分 ({base.googleRefMeters}m)
                            </span>
                          )}
                        </div>
                        {delta !== null && (
                          <span
                            className={`text-xs font-mono-tabular font-semibold ${
                              delta < -1
                                ? 'text-emerald-700'
                                : delta > 1
                                ? 'text-red-700'
                                : 'text-slate-600'
                            }`}
                          >
                            迂回差 {formatSigned(delta)}
                            {delta < -1 ? '（短縮）' : delta > 1 ? '（延長）' : '（ほぼ同値）'}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {rowsToRender.map((row) => {
                          const totalPct = (row.totalLengthM / maxLengthM) * 100;
                          const metricVal = getMetricValue(row);
                          const isB = row.variant === 'B';

                          return (
                            <div
                              key={`${row.routeId}-${row.variant}`}
                              className="grid grid-cols-[64px_1fr_140px] sm:grid-cols-[78px_1fr_180px] items-center gap-3 text-[11px]"
                            >
                              <span
                                className={`whitespace-nowrap ${
                                  isB
                                    ? 'font-semibold text-teal-800'
                                    : 'font-medium text-slate-600'
                                }`}
                              >
                                {isB ? '既存迂回案' : '基準経路'}
                              </span>

                              <div className="h-4 bg-slate-100 rounded-xs overflow-hidden flex items-stretch">
                                {hazardSource === 'city_composite' ? (
                                  <div
                                    className="h-full flex items-stretch overflow-hidden"
                                    style={{ width: `${Math.max(1, totalPct)}%` }}
                                  >
                                    {row.uncoloredM > 0 && (
                                      <div
                                        className="bg-slate-300 h-full"
                                        style={{
                                          width: `${(row.uncoloredM / row.totalLengthM) * 100}%`,
                                        }}
                                        title={`無着色: ${row.uncoloredM.toFixed(1)}m`}
                                      />
                                    )}
                                    {row.depthUnder05mM > 0 && (
                                      <div
                                        className={`h-full ${depthMetric === 'over05' ? 'bg-amber-200/70' : 'bg-[#eab308]'}`}
                                        style={{
                                          width: `${(row.depthUnder05mM / row.totalLengthM) * 100}%`,
                                        }}
                                        title={`0.5m未満: ${row.depthUnder05mM.toFixed(1)}m`}
                                      />
                                    )}
                                    {row.depth05to1mM > 0 && (
                                      <div
                                        className="bg-[#ea580c] h-full"
                                        style={{
                                          width: `${(row.depth05to1mM / row.totalLengthM) * 100}%`,
                                        }}
                                        title={`0.5〜1m未満: ${row.depth05to1mM.toFixed(1)}m`}
                                      />
                                    )}
                                    {row.depth1to3mM > 0 && (
                                      <div
                                        className="bg-[#881337] h-full"
                                        style={{
                                          width: `${(row.depth1to3mM / row.totalLengthM) * 100}%`,
                                        }}
                                        title={`1〜3m未満: ${row.depth1to3mM.toFixed(1)}m`}
                                      />
                                    )}
                                  </div>
                                ) : (
                                  <div
                                    className="h-full flex items-stretch overflow-hidden"
                                    style={{ width: `${Math.max(1, totalPct)}%` }}
                                  >
                                    {row.a31aRiverOnlyM > 0 && (
                                      <div
                                        className="bg-blue-600 h-full"
                                        style={{
                                          width: `${(row.a31aRiverOnlyM / row.totalLengthM) * 100}%`,
                                        }}
                                        title={`国交省A31a河川着色: ${row.a31aRiverOnlyM.toFixed(1)}m`}
                                      />
                                    )}
                                    <div className="bg-slate-300 h-full flex-1" />
                                  </div>
                                )}
                              </div>

                              <div className="text-right font-mono-tabular whitespace-nowrap text-slate-700">
                                <span className="font-semibold text-slate-900">
                                  {metricVal.toFixed(0)}m
                                </span>
                                <span className="text-slate-400">
                                  {' '}
                                  / {row.totalLengthM.toFixed(0)}m
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Selected Route Detail Card */}
            {activeGroup && (
              <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-[11px] text-slate-500 font-mono-tabular">
                      選択中の経路 · {activeGroup.base.routeId} · 通過町丁目:{' '}
                      {activeGroup.base.townsPassed || '未確認'}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                      {activeGroup.base.routeId}（{activeGroup.base.destination}方面）詳細比較
                    </h3>
                  </div>
                  {activeGroup.base.googleRefUrl && (
                    <a
                      href={activeGroup.base.googleRefUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
                    >
                      <span>参考Google経路（線形は別）</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-200/70 rounded-md p-3">
                    <div className="text-[11px] text-slate-500">基準：市合成 総着色長</div>
                    <div className="text-base font-bold font-mono-tabular text-slate-900 mt-0.5">
                      {activeGroup.base.cityTotalColoredM.toFixed(1)}m
                      <span className="text-[11px] font-normal text-slate-500 ml-1">
                        ({activeGroup.base.cityColoredPct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono-tabular mt-0.5">
                      17条件範囲: {activeGroup.base.shift17TotalMinM.toFixed(1)}〜
                      {activeGroup.base.shift17TotalMaxM.toFixed(1)}m
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/70 rounded-md p-3">
                    <div className="text-[11px] text-slate-500">基準：0.5m以上区間</div>
                    <div className="text-base font-bold font-mono-tabular text-slate-900 mt-0.5">
                      {activeGroup.base.cityOver05mM.toFixed(1)}m
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono-tabular mt-0.5">
                      国交省A31a河川のみ: {activeGroup.base.a31aRiverOnlyM.toFixed(1)}m
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/70 rounded-md p-3">
                    <div className="text-[11px] text-slate-500">モデル起点 / 終点の階級</div>
                    <div className="font-semibold text-slate-900 mt-1 leading-snug">
                      起点: {activeGroup.base.originClassCity}
                      <br />
                      終点: {activeGroup.base.destClassCity}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/70 rounded-md p-3">
                    <div className="text-[11px] text-slate-500">最寄り市道冠水注意施設</div>
                    <div className="font-semibold text-slate-900 mt-1 leading-snug">
                      {activeGroup.base.nearestFloodSpot || '—'}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono-tabular mt-0.5">
                      線への最短概算:{' '}
                      {activeGroup.base.nearestFloodSpotDistM !== null
                        ? `${activeGroup.base.nearestFloodSpotDistM}m`
                        : '—'}
                    </div>
                  </div>
                </div>

                {activeGroup.detour?.detourSummary && (
                  <div className="border-t border-slate-100 pt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="bg-teal-50/60 border border-teal-200/70 rounded-md p-3">
                      <div className="text-[11px] text-teal-800 font-semibold">
                        迂回による全長増加・時間差
                      </div>
                      <div className="text-base font-bold font-mono-tabular text-teal-950 mt-0.5">
                        +{activeGroup.detour.detourSummary.lengthDeltaM.toFixed(1)}m
                      </div>
                      <div className="text-[10px] text-teal-800 font-mono-tabular mt-0.5">
                        分速80m換算: +{activeGroup.detour.detourSummary.extraWalkSec80 ?? '—'}秒
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/70 rounded-md p-3">
                      <div className="text-[11px] text-slate-600 font-semibold">
                        市合成：全着色長の差（迂回−基準）
                      </div>
                      <div className="text-base font-bold font-mono-tabular text-slate-900 mt-0.5">
                        {formatSigned(activeGroup.detour.detourSummary.cityTotalDiffM)}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono-tabular mt-0.5">
                        17条件差:{' '}
                        {formatSigned(activeGroup.detour.detourSummary.shift17TotalDiffMinM)}〜
                        {formatSigned(activeGroup.detour.detourSummary.shift17TotalDiffMaxM)}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/70 rounded-md p-3">
                      <div className="text-[11px] text-slate-600 font-semibold">
                        市合成：0.5m以上の差（迂回−基準）
                      </div>
                      <div className="text-base font-bold font-mono-tabular text-slate-900 mt-0.5">
                        {formatSigned(activeGroup.detour.detourSummary.cityOver05DiffM)}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono-tabular mt-0.5">
                        17条件差:{' '}
                        {formatSigned(activeGroup.detour.detourSummary.shift17Over05DiffMinM)}〜
                        {formatSigned(activeGroup.detour.detourSummary.shift17Over05DiffMaxM)}
                      </div>
                    </div>
                  </div>
                )}

                {activeTileAudit && (
                  <div
                    className={`border rounded-md p-3.5 text-xs ${
                      activeTileAudit.tileMissingM > 0
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-slate-50 border-slate-200/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`font-semibold ${
                          activeTileAudit.tileMissingM > 0
                            ? 'text-amber-900'
                            : 'text-slate-700'
                        }`}
                      >
                        追加5：配信タイル欠測・国交省A31aポリゴン再照合（基準経路）
                      </span>
                      {activeTileAudit.riverName && (
                        <span className="text-[11px] text-slate-600">
                          重なる河川名: {activeTileAudit.riverName}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2 font-mono-tabular">
                      <div>
                        <div className="text-[10px] text-slate-500">配信タイル着色</div>
                        <div className="font-semibold text-slate-900">
                          {activeTileAudit.tileColoredM.toFixed(1)}m
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">A31aポリゴン内</div>
                        <div className="font-semibold text-slate-900">
                          {activeTileAudit.a31aPolygonM.toFixed(1)}m
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">配信タイル欠測区間</div>
                        <div
                          className={`font-bold ${
                            activeTileAudit.tileMissingM > 0
                              ? 'text-amber-800'
                              : 'text-slate-900'
                          }`}
                        >
                          {activeTileAudit.tileMissingM.toFixed(1)}m
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">欠測内A31aポリゴン</div>
                        <div className="font-semibold text-slate-900">
                          {activeTileAudit.missingWithA31aM.toFixed(1)}m
                        </div>
                      </div>
                    </div>
                    {activeTileAudit.tileMissingM > 0 && (
                      <p className="text-[11px] text-amber-900 mt-2 leading-relaxed">
                        この経路は河川洪水配信タイルの欠測区間（{activeTileAudit.tileMissingM.toFixed(1)}m）を含みます。未着色や非交差は無浸水・安全保証ではなく、上の市合成（内外水）では着色長が確認されています。
                      </p>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  注記：{activeGroup.base.note}。
                  {activeGroup.detour?.detourSummary
                    ? `判定: ${activeGroup.detour.detourSummary.judgment}（両経路と重なる河川: ${activeGroup.detour.detourSummary.riverName || '—'}）。`
                    : ''}
                  橋やデッキの高さ、信号・混雑・通行止め・開門状況は反映していません。
                </p>
              </section>
            )}

            {/* Google Maps 5-min test routes table (追加3) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加3：Googleマップ徒歩5分テスト（3施設・9経路）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  第四小学校では「4分・5分・6分」の境界検証起点を含む。平常時の画面表示であり、実測・災害時通行保証ではありません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">施設</th>
                      <th className="py-2.5 px-4">起点区分・説明</th>
                      <th className="py-2.5 px-4">主な経由</th>
                      <th className="py-2.5 px-4 text-right">表示分 / 距離</th>
                      <th className="py-2.5 px-4">判定</th>
                      <th className="py-2.5 px-4 text-right">確認</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.gmapTestRoutes.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {r.facilityName}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          <div>{r.originDesc}</div>
                          <div className="text-[10px] text-slate-400">{r.originType}</div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{r.viaRoad}</td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular whitespace-nowrap">
                          <span className="font-bold text-slate-900">{r.displayMinutes}分</span>
                          <span className="text-slate-500"> / {r.displayMeters}m</span>
                        </td>
                        <td
                          className={`py-2.5 px-4 whitespace-nowrap font-semibold ${
                            r.displayMinutes <= 5 ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {r.judgment}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline whitespace-nowrap"
                          >
                            <span>経路</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* OSM 5-min walking test candidates (追加2) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加2：OSM徒歩5分モデル検証候補（3施設・6経路）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  追加3のGoogleマップ表示時間と比較するためのOpenStreetMap道路網モデル。分速80m換算の参考秒数であり、現地実測・災害時通行可否ではありません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">施設名</th>
                      <th className="py-2.5 px-3">検証区分</th>
                      <th className="py-2.5 px-4">起点目印</th>
                      <th className="py-2.5 px-3 text-right">道路網距離</th>
                      <th className="py-2.5 px-3 text-right">直線距離</th>
                      <th className="py-2.5 px-3 text-right">分速80m換算</th>
                      <th className="py-2.5 px-4">状態</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.osmWalkTests.map((row, idx) => (
                      <tr key={`${row.commonId}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {row.facility}
                        </td>
                        <td
                          className={`py-2.5 px-3 whitespace-nowrap font-semibold ${
                            row.category === '5分以内' ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          {row.category}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{row.originLandmark}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-900 whitespace-nowrap">
                          {row.networkDistM.toFixed(1)}m
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600 whitespace-nowrap">
                          {row.straightDistM.toFixed(1)}m
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800 whitespace-nowrap">
                          {row.refSeconds80.toFixed(1)}秒
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-500">
                          {row.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {subTab === 'entrances' && (
          <div className="space-y-6">
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {entranceShelters.map((s) => {
                const ent = s.entranceInfo!;
                return (
                  <div
                    key={s.commonId}
                    className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
                  >
                    <div>
                      <div className="text-[11px] font-mono-tabular text-slate-500">
                        対象経路 {ent.targetRoutes} · {s.commonId}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {s.name}
                      </h3>
                      <div className="text-xs text-slate-500">{s.address}</div>
                    </div>
                    <dl className="space-y-2 text-xs border-t border-slate-100 pt-3">
                      <div>
                        <dt className="text-[11px] text-slate-500">公道上のモデル終点</dt>
                        <dd className="font-medium text-slate-900">
                          {ent.roadEndpointDesc}
                          <span className="block font-mono-tabular text-[10px] text-slate-400">
                            {ent.roadEndpointLat.toFixed(6)}, {ent.roadEndpointLng.toFixed(6)}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">
                          災害時の開放門・正式受付・段差なし経路
                        </dt>
                        <dd className="font-semibold text-amber-800">
                          すべて未確認（モデル終点・平常時入口から推定しない）
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">平常時の入口参考</dt>
                        <dd className="text-slate-700 leading-relaxed">
                          {ent.normalEntranceNote}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">エレベーター / 移動根拠</dt>
                        <dd className="text-slate-700 leading-relaxed">
                          EV: {ent.elevator} · {ent.mobilityEvidence}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">特設電話 / 旧AED資料</dt>
                        <dd className="text-slate-600">
                          {ent.specialPhoneLocation} / {ent.aedLocationNote}
                        </dd>
                      </div>
                    </dl>
                  </div>
                );
              })}
            </section>

            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  東京都福祉局データ照合：車いす使用者対応トイレ（5施設・12件）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  令和7年度CSVを住所・施設名で照合。未掲載の15施設は設備不存在ではなく「公開資料上で未確認」。災害時の利用可否はいずれも未確認です。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">施設・トイレ名</th>
                      <th className="py-2.5 px-3">階</th>
                      <th className="py-2.5 px-3">戸形式</th>
                      <th className="py-2.5 px-3 text-center">幅80cm+</th>
                      <th className="py-2.5 px-3 text-center">転回150cm</th>
                      <th className="py-2.5 px-3 text-center">介助ベッド</th>
                      <th className="py-2.5 px-3 text-center">オストメイト</th>
                      <th className="py-2.5 px-3 text-center">おむつ台</th>
                      <th className="py-2.5 px-3 text-center">呼出ボタン</th>
                      <th className="py-2.5 px-3">災害時利用</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allWheelchairToilets.map((item, idx) => (
                      <tr key={`${item.commonId}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">
                            {item.facilityName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.toilet.name}（{item.toilet.gender}）
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular whitespace-nowrap">
                          {item.toilet.floor}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">
                          {item.toilet.doorType}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold">
                          {item.toilet.width80cm}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-center font-semibold ${
                            item.toilet.turn150cm === '○'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {item.toilet.turn150cm}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-center font-semibold ${
                            item.toilet.careBed === '○'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {item.toilet.careBed}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {item.toilet.ostomate}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {item.toilet.diaperTable}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {item.toilet.emergencyBtn}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {item.toilet.disasterUsability}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {subTab === 'history' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    追加5：町丁目別の過去水関連・冠水履歴（16町丁目集計）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    町丁目集計・番地非掲載のため、特定ルート上の浸水と断定できません。「0行」は無被害を意味しません。
                  </p>
                </div>
                <select
                  aria-label="町丁目で絞り込み"
                  value={selectedTown}
                  onChange={(e) => setSelectedTown(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800"
                >
                  <option value="すべて">全町丁目（{T11_DATA.townWaterRecords.length}件）</option>
                  {T11_DATA.townWaterSummary.map((t) => (
                    <option key={t.town} value={t.town}>
                      {t.town}（{t.waterRowCount}件）
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-y divide-slate-100 border-b border-slate-200 text-xs">
                {T11_DATA.townWaterSummary.map((t) => {
                  const active = selectedTown === t.town;
                  return (
                    <button
                      key={t.town}
                      type="button"
                      onClick={() =>
                        setSelectedTown((prev) => (prev === t.town ? 'すべて' : t.town))
                      }
                      className={`p-3 text-left transition-colors cursor-pointer ${
                        active ? 'bg-slate-900 text-white' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-semibold truncate">{t.town}</div>
                      <div
                        className={`font-mono-tabular text-[11px] mt-0.5 ${
                          active ? 'text-slate-200' : 'text-slate-500'
                        }`}
                      >
                        計{t.waterRowCount} / 冠水{t.floodingRowCount}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">町丁目</th>
                      <th className="py-2.5 px-4">記録日</th>
                      <th className="py-2.5 px-4">被害区分</th>
                      <th className="py-2.5 px-4">原因欄</th>
                      <th className="py-2.5 px-4 text-right">原典PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTownRecords.map((r, idx) => (
                      <tr key={`${r.town}-${r.date}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {r.town}
                        </td>
                        <td className="py-2.5 px-4 font-mono-tabular text-slate-600 whitespace-nowrap">
                          {r.date || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-800">{r.damageType}</td>
                        <td className="py-2.5 px-4 text-slate-600">{r.cause || '—'}</td>
                        <td className="py-2.5 px-4 text-right">
                          <a
                            href={r.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline whitespace-nowrap"
                          >
                            <span>p.{r.pdfPage}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

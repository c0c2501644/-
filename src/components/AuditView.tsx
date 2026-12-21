import { useMemo, useState } from 'react';
import { ExternalLink, RotateCcw, Search } from 'lucide-react';
import {
  ScenarioConditionKey,
  ShelterSimulationResult,
  SimulationParameters,
  SimulationSummary,
} from '../types/simulation';
import {
  DEFAULT_SIMULATION_PARAMS,
  SCENARIO_CONDITIONS,
  T11_DATA,
} from '../data/hachiojiData';
import {
  getOccupancyMeta,
  getOpeningStatusBadge,
} from '../utils/simulationEngine';

interface AuditViewProps {
  conditionKey: ScenarioConditionKey;
  onChangeCondition: (key: ScenarioConditionKey) => void;
  selectedEventId: string;
  onChangeEventId: (id: string) => void;
  shelterResults: ShelterSimulationResult[];
  summary: SimulationSummary;
  params: SimulationParameters;
  onChangeParams: (next: SimulationParameters) => void;
  onSelectShelterOnMap: (commonId: string) => void;
}

type AuditSubTab = 'resas' | 'hourly' | 'history' | 'assumptions' | 'citations';
type CityWideHistoryTab = 't2019' | 't2024' | 'e2026' | 'additional';

export function AuditView({
  conditionKey,
  onChangeCondition,
  selectedEventId,
  onChangeEventId,
  shelterResults,
  summary,
  params,
  onChangeParams,
  onSelectShelterOnMap,
}: AuditViewProps) {
  const [subTab, setSubTab] = useState<AuditSubTab>('resas');
  const [cityHistoryTab, setCityHistoryTab] = useState<CityWideHistoryTab>('t2019');
  const [query, setQuery] = useState('');
  const [daytimeFilter, setDaytimeFilter] = useState<'all' | 'inside' | 'partial'>('all');
  const [daytimeQuery, setDaytimeQuery] = useState('');
  const [daytimeSort, setDaytimeSort] = useState<'diff' | 'dist'>('diff');
  const [meshFilter, setMeshFilter] = useState<'all' | 'adopted' | 'excluded' | 'flood'>('all');
  const [meshQuery, setMeshQuery] = useState('');
  const [resasWindowKey, setResasWindowKey] = useState<'00〜23時台' | '09〜21時台' | '12〜14時台'>('00〜23時台');
  const [conprenoFilter, setConprenoFilter] = useState<'all' | 'named' | 'matched'>('all');
  const [conprenoQuery, setConprenoQuery] = useState('');
  const [registerQuery, setRegisterQuery] = useState('');
  const [registerSort, setRegisterSort] = useState<'total' | 'households' | 'row'>('total');
  const [resas3MeshId, setResas3MeshId] = useState<'5339328731' | '5339328733' | '5339328713'>('5339328731');
  const [driveFilter, setDriveFilter] = useState<'all' | '既存原本' | '追加3' | '旧版・追補参照'>('all');
  const [driveQuery, setDriveQuery] = useState('');

  const target20Ids = useMemo(
    () => new Set(T11_DATA.shelters.map((s) => s.commonId)),
    []
  );

  const groupedCitations = useMemo(() => {
    const map = new Map<string, typeof T11_DATA.citations>();
    for (const c of T11_DATA.citations) {
      const list = map.get(c.group) ?? [];
      list.push(c);
      map.set(c.group, list);
    }
    return Array.from(map.entries());
  }, []);

  const unallocatedGroups = useMemo(
    () => T11_DATA.resasGroups.filter((g) => g.conditionKey === conditionKey),
    [conditionKey]
  );

  const filteredShelters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return shelterResults;
    return shelterResults.filter(
      (r) =>
        r.shelter.name.toLowerCase().includes(q) ||
        r.shelter.commonId.toLowerCase().includes(q) ||
        r.shelter.address.toLowerCase().includes(q)
    );
  }, [shelterResults, query]);

  const resas3MeshSeries = useMemo(() => {
    const byHour = new Map<number, { hour: number; weekday: number; holiday: number }>();
    for (const r of T11_DATA.resas3MeshWdHd) {
      if (r.meshId !== resas3MeshId) continue;
      const cur = byHour.get(r.hour) ?? { hour: r.hour, weekday: 0, holiday: 0 };
      if (r.dayType === '平日') cur.weekday = r.pop;
      else cur.holiday = r.pop;
      byHour.set(r.hour, cur);
    }
    return Array.from(byHour.values()).sort((a, b) => a.hour - b.hour);
  }, [resas3MeshId]);

  const resas3MeshMax = useMemo(
    () => Math.max(...resas3MeshSeries.flatMap((r) => [r.weekday, r.holiday]), 1),
    [resas3MeshSeries]
  );

  const filteredDriveCatalog = useMemo(() => {
    const q = driveQuery.trim().toLowerCase();
    return T11_DATA.driveCatalog.filter((row) => {
      if (driveFilter !== 'all' && row.category !== driveFilter) return false;
      if (!q) return true;
      return row.path.toLowerCase().includes(q);
    });
  }, [driveFilter, driveQuery]);
  const maxPedestrian = useMemo(
    () => Math.max(...T11_DATA.pedestrianHourlyTotal.map((p) => p.totalPassings), 1),
    []
  );
  const maxPedestrianCompare = useMemo(
    () =>
      Math.max(
        ...T11_DATA.pedestrianYearCompare.flatMap((p) => [p.y2024, p.y2025]),
        1
      ),
    []
  );
  const maxPedestrianWdHd = useMemo(
    () =>
      Math.max(
        ...T11_DATA.pedestrianWeekdayHoliday.flatMap((p) => [p.weekday, p.holiday]),
        1
      ),
    []
  );
  const filteredDaytimeTowns = useMemo(() => {
    const q = daytimeQuery.trim().toLowerCase();
    const list = T11_DATA.daytimePopTowns.filter((t) => {
      if (daytimeFilter === 'inside' && t.relation !== '全部が円内') return false;
      if (daytimeFilter === 'partial' && t.relation === '全部が円内') return false;
      if (q && !t.town.toLowerCase().includes(q) && !t.keyCode.includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) =>
      daytimeSort === 'diff' ? b.diff - a.diff : a.repDistM - b.repDistM
    );
  }, [daytimeFilter, daytimeQuery, daytimeSort]);
  const typhoon2019RowSum = useMemo(
    () => T11_DATA.typhoon2019All36.reduce((acc, r) => acc + r.maxPeople, 0),
    []
  );

  const filteredMeshes = useMemo(() => {
    const q = meshQuery.trim().toLowerCase();
    return T11_DATA.resas192MeshesAudit.filter((m) => {
      if (meshFilter === 'adopted' && m.adoptionStatus !== '採用') return false;
      if (meshFilter === 'excluded' && m.adoptionStatus === '採用') return false;
      if (meshFilter === 'flood' && m.centerFloodLegend === '無着色') return false;
      if (
        q &&
        !m.meshId.includes(q) &&
        !m.aggId.toLowerCase().includes(q) &&
        !m.centerFloodLegend.toLowerCase().includes(q) &&
        !m.maxDepthClass.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [meshFilter, meshQuery]);

  const activeWindowRows = useMemo(
    () => T11_DATA.resasWindows.filter((w) => w.window === resasWindowKey),
    [resasWindowKey]
  );
  const activeWindowMax = useMemo(
    () => Math.max(...activeWindowRows.map((w) => w.stayPop), 1),
    [activeWindowRows]
  );
  const activeWindowStats = useMemo(() => {
    if (activeWindowRows.length === 0) return null;
    const peak = activeWindowRows.reduce((a, b) => (b.stayPop > a.stayPop ? b : a));
    const low = activeWindowRows.reduce((a, b) => (b.stayPop < a.stayPop ? b : a));
    return {
      meshCount: activeWindowRows[0].commonMeshCount,
      coveragePct: activeWindowRows[0].coveragePct,
      groupCount: activeWindowRows[0].commonGroupCount,
      peak,
      low,
    };
  }, [activeWindowRows]);

  const central12Max = useMemo(
    () => Math.max(...T11_DATA.resasCentral12Hourly.map((c) => c.total), 1),
    []
  );

  const machirepoHourlyMax = useMemo(
    () =>
      Math.max(
        ...T11_DATA.machirepoHourly.flatMap((m) => [m.weekdayPop, m.holidayPop]),
        1
      ),
    []
  );
  const machirepoDailyBounds = useMemo(() => {
    const avgs = T11_DATA.machirepoDaily.map((d) => d.avgPop);
    const maxs = T11_DATA.machirepoDaily.map((d) => d.maxPop);
    const mins = T11_DATA.machirepoDaily.map((d) => d.minPop);
    return {
      minAll: Math.min(...mins),
      maxAll: Math.max(...maxs),
      avgAll: Math.round(avgs.reduce((a, b) => a + b, 0) / Math.max(avgs.length, 1)),
    };
  }, []);

  const matchedConprenoMeshSet = useMemo(() => {
    const s = new Map<string, string>();
    for (const m of T11_DATA.conprenoShelterMatches) {
      if (m.matchCount > 0 && m.meshIds) {
        for (const id of m.meshIds.split(/\s+/)) {
          if (id) s.set(id, m.name);
        }
      }
    }
    return s;
  }, []);

  const filteredConpreno = useMemo(() => {
    const q = conprenoQuery.trim().toLowerCase();
    return T11_DATA.conprenoTop100.filter((r) => {
      if (conprenoFilter === 'named' && !r.location) return false;
      if (conprenoFilter === 'matched' && !matchedConprenoMeshSet.has(r.meshId)) return false;
      if (
        q &&
        !r.location.toLowerCase().includes(q) &&
        !r.address.toLowerCase().includes(q) &&
        !r.meshId.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [conprenoFilter, conprenoQuery, matchedConprenoMeshSet]);

  const registerTotals = useMemo(
    () =>
      T11_DATA.residentRegisterTowns.reduce(
        (acc, t) => ({
          households: acc.households + t.households,
          male: acc.male + t.male,
          female: acc.female + t.female,
          total: acc.total + t.total,
        }),
        { households: 0, male: 0, female: 0, total: 0 }
      ),
    []
  );
  const filteredRegisterTowns = useMemo(() => {
    const q = registerQuery.trim().toLowerCase();
    const list = T11_DATA.residentRegisterTowns.filter((t) =>
      q ? t.town.toLowerCase().includes(q) : true
    );
    return [...list].sort((a, b) => {
      if (registerSort === 'households') return b.households - a.households;
      if (registerSort === 'row') return a.sourceRow - b.sourceRow;
      return b.total - a.total;
    });
  }, [registerQuery, registerSort]);

  const activeEventMeta = T11_DATA.eventsMeta.find((e) => e.id === selectedEventId);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>RESAS（2025-11 平日）</span>
              <span aria-hidden="true">·</span>
              <span>対象20施設 × 7災害事例</span>
              <span aria-hidden="true">·</span>
              <span>未配分グループ分離表示</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
              推計検算・時間帯推移・開設実績アーカイブ
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {(
              [
                { id: 'resas', label: 'RESAS配分検算' },
                { id: 'hourly', label: '24時間推移' },
                { id: 'history', label: '開設実績(7事例)' },
                { id: 'assumptions', label: '前提条件・感度' },
                { id: 'citations', label: '出典・利用条件' },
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
        </div>

        {subTab === 'resas' && (
          <div className="space-y-6">
            {/* 4-Condition Summary Comparison */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加4：候補条件別の配分可能部分と未配分（2025年11月平日13時台）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  複数施設にまたがる地域合計グループは分割せず未配分として分離。採用外の別区画27区画は欠測・対象外でゼロではありません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">候補条件（クリックで切替）</th>
                      <th className="py-2.5 px-4 text-right">候補施設数</th>
                      <th className="py-2.5 px-4 text-right">配分可能区画</th>
                      <th className="py-2.5 px-4 text-right">配分可能滞留人口</th>
                      <th className="py-2.5 px-4 text-right">分割不可区画</th>
                      <th className="py-2.5 px-4 text-right">分割不可滞留人口</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.resasSummaries.map((s) => {
                      const active = s.conditionKey === conditionKey;
                      const meta = SCENARIO_CONDITIONS.find((c) => c.key === s.conditionKey);
                      return (
                        <tr
                          key={s.conditionKey}
                          onClick={() => onChangeCondition(s.conditionKey)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-slate-900 text-white' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-semibold">
                            {meta?.label ?? s.conditionKey}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular">
                            {s.candidateCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular">
                            {s.allocatableMeshes}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular font-bold">
                            {s.allocatablePop.toLocaleString()}人
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular">
                            {s.splitMeshes}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular font-bold">
                            {s.unallocatablePop.toLocaleString()}人
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Unsplittable groups table if present */}
            {unallocatedGroups.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200">
                  <h2 className="text-sm font-bold text-slate-900">
                    分割できない地域合計グループ（{conditionKey}：{unallocatedGroups.length}件・計{summary.unallocatableStayPop.toLocaleString()}人）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    これらの滞留人口は個別施設に按分・合算せず、未配分グループとしてそのまま保持しています。
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                        <th className="py-2.5 px-4">集計グループID</th>
                        <th className="py-2.5 px-4 text-right">地域全体滞留推計</th>
                        <th className="py-2.5 px-4 text-right">区画数</th>
                        <th className="py-2.5 px-4">施設候補ごとの区画内訳</th>
                        <th className="py-2.5 px-4">取扱い</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unallocatedGroups.map((g, idx) => (
                        <tr key={`${g.groupId}-${idx}`}>
                          <td className="py-2.5 px-4 font-mono-tabular font-bold text-slate-900">
                            {g.groupId}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                            {g.totalStayPop.toLocaleString()}人
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-600">
                            {g.meshCount}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">
                            {g.candidateBreakdown}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                            {g.handling}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 20 Facilities Allocation Table */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="施設名・共通ID・住所で絞り込み"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div className="text-xs text-slate-500 font-mono-tabular">
                  仮定避難率 {(params.hypotheticalEvacuationRate * 100).toFixed(0)}% · 候補 {summary.candidateCount}施設
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                        <th className="py-2.5 px-4">No / 施設名</th>
                        <th className="py-2.5 px-3">市洪水/国河川</th>
                        <th className="py-2.5 px-3 text-center">P1/P2</th>
                        <th className="py-2.5 px-3 text-right">配分滞留(人)</th>
                        <th className="py-2.5 px-3 text-right">試算避難者</th>
                        <th className="py-2.5 px-3 text-right">公表最大収容</th>
                        <th className="py-2.5 px-3 text-right">試算比率</th>
                        <th className="py-2.5 px-3 text-right">2019台風最大</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredShelters.map((res) => {
                        const meta = getOccupancyMeta(res.occupancyLevel);
                        return (
                          <tr key={res.shelter.commonId} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4">
                              <button
                                type="button"
                                onClick={() => onSelectShelterOnMap(res.shelter.commonId)}
                                className="font-semibold text-slate-900 hover:text-blue-700 hover:underline cursor-pointer text-left"
                              >
                                {res.shelter.displayNo}. {res.shelter.name}
                              </button>
                              <div className="text-[10px] font-mono-tabular text-slate-400">
                                {res.shelter.commonId}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">
                              市:{res.shelter.cityFloodSymbol} / 国:{res.shelter.nationalRiverFlood || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono-tabular text-slate-600">
                              {res.shelter.windFloodPlan1 ? '1' : '0'}/{res.shelter.windFloodPlan2 ? '1' : '0'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-900">
                              {res.isCandidateInMode
                                ? `${res.allocatableStayPop.toLocaleString()}`
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                              {res.isCandidateInMode
                                ? `${res.estimatedEvacuees.toLocaleString()}`
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                              {res.shelter.capacity.toLocaleString()}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono-tabular font-bold ${meta.textClass}`}
                            >
                              {res.occupancyRate !== null
                                ? `${res.occupancyRate.toFixed(1)}%`
                                : '候補外'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                              {res.shelter.typhoon2019MaxPeople !== null
                                ? `${res.shelter.typhoon2019MaxPeople}人`
                                : '記載なし'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* RESAS 13:00 192-mesh Breakdown (20261216_04) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  RESAS 192区画・13時台（2025年11月平日）内訳検算
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  採用計165区画（66,660人）は全192区画の総数ではなく、無色を含む除外27区画は0人扱いしません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">区分</th>
                      <th className="py-2.5 px-3 text-right">対象区画数</th>
                      <th className="py-2.5 px-3 text-right">滞留人口推計</th>
                      <th className="py-2.5 px-4">備考</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.resas13Breakdown.map((row) => (
                      <tr
                        key={row.category}
                        className={row.category === '採用計' ? 'bg-slate-50 font-semibold' : ''}
                      >
                        <td className="py-2.5 px-4 text-slate-900 whitespace-nowrap">
                          {row.category}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800">
                          {row.meshCount}区画
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-900">
                          {row.stayPop !== null ? `${row.stayPop.toLocaleString()}人` : '未算出'}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-600">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 20-Shelter Detailed Standalone / Regional Breakdown (20261216_10) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  20施設最寄り圏別：単独区画・地域合計の内訳（13時台）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  担当計192区画＝採用165区画＋除外27区画。地域合計は当該集計IDのまま計上し、区画別に按分していません。
                </p>
              </div>
              <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-4">施設名</th>
                      <th className="py-2 px-2 text-right">担当</th>
                      <th className="py-2 px-2 text-right">採用</th>
                      <th className="py-2 px-2 text-right">除外</th>
                      <th className="py-2 px-3 text-right">単独(件/人)</th>
                      <th className="py-2 px-3 text-right">地域計(件/人)</th>
                      <th className="py-2 px-3 text-right">判明分計</th>
                      <th className="py-2 px-4">除外集計ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.resas20Detail.map((d) => (
                      <tr key={d.commonId} className="hover:bg-slate-50/70">
                        <td className="py-2 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {d.displayNo}. {d.shelterName}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-tabular text-slate-700">
                          {d.assignedMeshes}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-tabular text-slate-900">
                          {d.adoptedMeshes}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-tabular text-amber-700">
                          {d.excludedMeshes > 0 ? d.excludedMeshes : '0'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                          {d.standaloneCount}件 / {d.standalonePop.toLocaleString()}人
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                          {d.regionalCount}件 / {d.regionalPop.toLocaleString()}人
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                          {d.knownTotalPop.toLocaleString()}人
                        </td>
                        <td className="py-2 px-4 text-[10px] font-mono-tabular text-slate-500 max-w-[200px] truncate" title={d.excludedIds || '—'}>
                          {d.excludedIds || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 7 Split Regional-Sum Groups under Flood-O (27 meshes / 4,930 people) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加3：洪水○ 9施設時に分割される地域合計7グループ（計27区画・4,930人）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  複数施設にまたがる公表地域合計値のため、施設別の均等割り・逆算・0人埋めは行っていません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">既存集計ID</th>
                      <th className="py-2.5 px-3 text-right">対象区画数</th>
                      <th className="py-2.5 px-3 text-right">公表地域合計</th>
                      <th className="py-2.5 px-4">市記号○のみの場合の最寄り別構成（区画数）</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.resas7SplitGroups.map((g) => (
                      <tr key={g.groupId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono-tabular font-bold text-slate-900">
                          {g.groupId}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                          {g.meshCount}区画
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-slate-900">
                          {g.totalPop.toLocaleString()}人
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{g.breakdown}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 192-Mesh Audit (Flood pixel % + adoption status) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 space-y-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    192区画 採用判定・河川洪水着色率監査表（250mメッシュ）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    中心点の洪水凡例が「無着色」でも、区画内部に一部着色画素を含む場合があります。白地・無着色は安全を示しません。
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: 'all', label: 'すべて(192)' },
                        { id: 'adopted', label: '採用(165)' },
                        { id: 'excluded', label: '除外(27)' },
                        { id: 'flood', label: '中心着色あり(46)' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setMeshFilter(f.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          meshFilter === f.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={meshQuery}
                      onChange={(e) => setMeshQuery(e.target.value)}
                      placeholder="メッシュID・集計IDで検索"
                      className="pl-8 pr-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-4">メッシュID</th>
                      <th className="py-2 px-3">集計ID</th>
                      <th className="py-2 px-3">13時採用判定</th>
                      <th className="py-2 px-3 text-right">単独推計</th>
                      <th className="py-2 px-3">中心洪水凡例</th>
                      <th className="py-2 px-3 text-right">内部着色率</th>
                      <th className="py-2 px-3">最大階級</th>
                      <th className="py-2 px-3 text-right">着色時間</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMeshes.map((m) => (
                      <tr key={m.meshId} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-4 font-mono-tabular text-slate-900">
                          {m.meshId}
                        </td>
                        <td className="py-1.5 px-3 font-mono-tabular text-slate-600">
                          {m.aggId || '—'}
                        </td>
                        <td
                          className={`py-1.5 px-3 whitespace-nowrap ${
                            m.adoptionStatus === '採用'
                              ? 'text-teal-700 font-medium'
                              : 'text-amber-700 font-medium'
                          }`}
                        >
                          {m.adoptionStatus}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono-tabular text-slate-800">
                          {m.standalonePop !== null ? `${m.standalonePop.toLocaleString()}人` : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-slate-700 whitespace-nowrap">
                          {m.centerFloodLegend}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono-tabular text-slate-800">
                          {m.coloredPct.toFixed(1)}%
                        </td>
                        <td className="py-1.5 px-3 text-slate-600 whitespace-nowrap">
                          {m.maxDepthClass}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono-tabular text-slate-600">
                          {m.coloredHours}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500 font-mono-tabular">
                表示中 {filteredMeshes.length} / {T11_DATA.resas192MeshesAudit.length} 区画
              </div>
            </section>

            {/* RESAS 24h Legend Class Boundaries & Colored/Colorless Counts */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 space-y-1">
                <h2 className="text-sm font-bold text-slate-900">
                  RESAS 192区画・24時間 凡例階級境界と着色／無色区画数（平日・2025年11月）
                </h2>
                <p className="text-[11px] text-slate-500">
                  着色区画 145〜167 · 無色区画 25〜47 · 最高階級区画 14〜25。階級1〜10の境界は地図凡例の公表値であり、秘匿・階級のみ区画の個別値を逆算・補間しません（無色区画は0人ではありません）。
                </p>
              </div>
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2 px-3 whitespace-nowrap">時台</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">1/2境界</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">2/3</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">3/4</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">4/5</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">5/6</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">6/7</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">7/8</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">8/9</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">9/10境界</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">着色</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">無色</th>
                      <th className="py-2 px-3 text-right whitespace-nowrap">最高階級</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-tabular">
                    {T11_DATA.resasLegendHourly.map((row) => (
                      <tr
                        key={row.hour}
                        className={row.hour === 13 ? 'bg-blue-50/50 font-semibold' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-1.5 px-3 text-slate-800 whitespace-nowrap">{row.hour}時台</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b12}</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b23}</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b34}</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b45}</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b56}</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b67}</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b78}</td>
                        <td className="py-1.5 px-2 text-right text-slate-600">{row.b89}</td>
                        <td className="py-1.5 px-2 text-right text-slate-900">{row.b910}</td>
                        <td className="py-1.5 px-2 text-right text-teal-700">{row.coloredCount}</td>
                        <td className="py-1.5 px-2 text-right text-amber-700">{row.colorlessCount}</td>
                        <td className="py-1.5 px-3 text-right text-indigo-700">{row.topClassCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500">
                出典：21_凡例と取得状況.csv（全192区画・24時間の原本4,608行表は秘匿・階級のみ区画を含むためサマリーのみ収録）
              </div>
            </section>
          </div>
        )}

        {subTab === 'hourly' && (
          <div className="space-y-6">
            {/* Fixed-window RESAS comparison switcher (no cross-window comparison) */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    RESAS 固定範囲・3比較窓 平日推移（2025年11月）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    比較窓ごとに対象区画集合が異なるため、異なる窓をまたいだ人数比較・外挿はできません。
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
                  {(
                    [
                      { key: '00〜23時台', label: '00〜23時台 (102区画)' },
                      { key: '09〜21時台', label: '09〜21時台 (120区画)' },
                      { key: '12〜14時台', label: '12〜14時台 (150区画)' },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.key}
                      type="button"
                      onClick={() => setResasWindowKey(w.key)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        resasWindowKey === w.key
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
              {activeWindowStats && (
                <div className="text-[11px] text-slate-600 font-mono-tabular flex flex-wrap items-center gap-2 border-y border-slate-100 py-2">
                  <span>対象: 共通{activeWindowStats.meshCount}区画（全192区画の{activeWindowStats.coveragePct}%）</span>
                  <span aria-hidden="true">·</span>
                  <span>共通集計ID {activeWindowStats.groupCount}件</span>
                  <span aria-hidden="true">·</span>
                  <span>ピーク {activeWindowStats.peak.hour}時台 {activeWindowStats.peak.stayPop.toLocaleString()}人</span>
                  <span aria-hidden="true">·</span>
                  <span>ボトム {activeWindowStats.low.hour}時台 {activeWindowStats.low.stayPop.toLocaleString()}人</span>
                </div>
              )}
              <div className="overflow-x-auto pb-2">
                <div
                  className="grid gap-1.5 items-end h-48 pt-6 border-b border-slate-200"
                  style={{
                    minWidth: activeWindowRows.length > 10 ? '640px' : '280px',
                    gridTemplateColumns: `repeat(${Math.max(activeWindowRows.length, 1)}, minmax(0, 1fr))`,
                  }}
                >
                  {activeWindowRows.map((pt) => {
                    const heightPct = (pt.stayPop / activeWindowMax) * 100;
                    const is13 = pt.hour === 13;
                    return (
                      <div
                        key={pt.hour}
                        className="flex flex-col items-center justify-end h-full gap-1 group"
                        title={`${resasWindowKey} ${pt.hour}時台: ${pt.stayPop.toLocaleString()}人（共通${pt.commonMeshCount}区画）`}
                      >
                        <div className="text-[9px] font-mono-tabular text-slate-500 -mt-5">
                          {(pt.stayPop / 1000).toFixed(1)}k
                        </div>
                        <div
                          className={`w-full rounded-t-xs transition-colors ${
                            is13
                              ? 'bg-blue-600'
                              : 'bg-slate-700 hover:bg-slate-900'
                          }`}
                          style={{ height: `${Math.max(6, heightPct)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div
                  className="grid gap-1.5 text-center text-[10px] font-mono-tabular text-slate-500 mt-1.5"
                  style={{
                    minWidth: activeWindowRows.length > 10 ? '640px' : '280px',
                    gridTemplateColumns: `repeat(${Math.max(activeWindowRows.length, 1)}, minmax(0, 1fr))`,
                  }}
                >
                  {activeWindowRows.map((pt) => (
                    <span
                      key={pt.hour}
                      className={pt.hour === 13 ? 'font-bold text-blue-700' : ''}
                    >
                      {pt.hour}時
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                注意：窓を切り替えると含まれるメッシュ数が変化します（102区画／120区画／150区画）。窓間の増減は人口増減を意味しません。
              </div>
            </section>

            {/* Central 12 Meshes 24h RESAS */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  RESAS 重点12区画（駅周辺）平日24時間推移
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  全192区画のうち八王子駅周辺の重点12区画のみの合計値。13時台ピーク {Math.max(...T11_DATA.resasCentral12Hourly.map((c) => c.total)).toLocaleString()}人。
                </p>
              </div>
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[640px] grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 items-end h-32 pt-4 border-b border-slate-200">
                  {T11_DATA.resasCentral12Hourly.map((c) => {
                    const hPct = (c.total / central12Max) * 100;
                    return (
                      <div
                        key={c.hour}
                        className="flex flex-col items-center justify-end h-full"
                        title={`${c.hour}時台: ${c.total.toLocaleString()}人（重点12区画計）`}
                      >
                        <div
                          className={`w-full rounded-t-xs ${
                            c.hour === 13 ? 'bg-indigo-600' : 'bg-indigo-400/80 hover:bg-indigo-600'
                          }`}
                          style={{ height: `${Math.max(4, hPct)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="min-w-[640px] grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 text-center text-[10px] font-mono-tabular text-slate-500 mt-1">
                  {T11_DATA.resasCentral12Hourly.map((c) => (
                    <span key={c.hour} className={c.hour === 13 ? 'font-bold text-indigo-700' : ''}>
                      {c.hour}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* RESAS 3-Mesh Weekday vs Holiday Comparison (144 rows) */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    RESAS 駅周辺3区画 平日・休日24時間比較（2025年11月・出典A2・S6）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    単独区画で数値取得できた八王子駅周辺3区画（計144件）の平日・休日別推計滞留人口。
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  {(
                    [
                      { id: '5339328731', label: '駅を含む区画' },
                      { id: '5339328733', label: '駅の北隣' },
                      { id: '5339328713', label: '駅の南隣' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setResas3MeshId(opt.id)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        resas3MeshId === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span className="font-mono-tabular">メッシュID: {resas3MeshId}</span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-slate-700 inline-block" />
                    平日
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-teal-500 inline-block" />
                    休日
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[680px] grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 items-end h-36 pt-4 border-b border-slate-200">
                  {resas3MeshSeries.map((r) => {
                    const hWd = (r.weekday / resas3MeshMax) * 100;
                    const hHd = (r.holiday / resas3MeshMax) * 100;
                    const diff = r.weekday - r.holiday;
                    return (
                      <div
                        key={r.hour}
                        className="flex items-end justify-center gap-0.5 h-full"
                        title={`${r.hour}時台: 平日 ${r.weekday.toLocaleString()}人 / 休日 ${r.holiday.toLocaleString()}人 (差 ${diff >= 0 ? '+' : ''}${diff.toLocaleString()}人)`}
                      >
                        <div
                          className="w-1/2 bg-slate-700 rounded-t-xs"
                          style={{ height: `${Math.max(4, hWd)}%` }}
                        />
                        <div
                          className="w-1/2 bg-teal-500 rounded-t-xs"
                          style={{ height: `${Math.max(4, hHd)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="min-w-[680px] grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 text-center text-[10px] font-mono-tabular text-slate-500 mt-1.5">
                  {resas3MeshSeries.map((r) => (
                    <span key={r.hour} className={r.hour === 13 ? 'font-bold text-teal-700' : ''}>
                      {r.hour}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-slate-600">
                {(() => {
                  const h13 = resas3MeshSeries.find((r) => r.hour === 13);
                  if (!h13) return null;
                  const diff13 = h13.weekday - h13.holiday;
                  return (
                    <>
                      <span>13時台参考: 平日 {h13.weekday.toLocaleString()}人</span>
                      <span aria-hidden="true">·</span>
                      <span>休日 {h13.holiday.toLocaleString()}人</span>
                      <span aria-hidden="true">·</span>
                      <span>差（平日−休日） {diff13 >= 0 ? '+' : ''}{diff13.toLocaleString()}人</span>
                    </>
                  );
                })()}
              </div>
            </section>

            {/* Pedestrian 32-point passing counts */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  八王子市 中心市街地32地点 平日延べ通過カウント（2025年11月25日）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  各地点を通過した延べ人数であり、同一人物の重複を含みます。RESAS滞留人口や避難者数には加算しません。
                </p>
              </div>
              <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5 items-end h-40 pt-4 border-b border-slate-200">
                {T11_DATA.pedestrianHourlyTotal.map((p) => {
                  const hPct = (p.totalPassings / maxPedestrian) * 100;
                  return (
                    <div
                      key={p.hour}
                      className="flex flex-col items-center justify-end h-full"
                      title={`${p.hour}時台: 延べ${p.totalPassings.toLocaleString()}人`}
                    >
                      <div className="text-[9px] font-mono-tabular text-slate-500 mb-1">
                        {(p.totalPassings / 1000).toFixed(0)}k
                      </div>
                      <div
                        className="w-full bg-teal-600/85 hover:bg-teal-700 rounded-t-xs"
                        style={{ height: `${Math.max(4, hPct)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5 text-center text-[10px] font-mono-tabular text-slate-500">
                {T11_DATA.pedestrianHourlyTotal.map((p) => (
                  <span key={p.hour}>{p.hour}時</span>
                ))}
              </div>
            </section>

            {/* Pedestrian 2024 vs 2025 comparison */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    中心市街地32地点 2024年・2025年 平日1日比較（延べ通過人数）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    2024-11-26（火）と2025-11-25（火）の各1日のみの比較であり、長期トレンドやRESAS滞留人口への換算には使用できません。
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-slate-400 inline-block" />
                    2024-11-26
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-teal-600 inline-block" />
                    2025-11-25
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <div className="min-w-[620px] grid grid-cols-[repeat(13,minmax(0,1fr))] gap-2 items-end h-36 pt-3 border-b border-slate-200">
                  {T11_DATA.pedestrianYearCompare.map((p) => {
                    const h24 = (p.y2024 / maxPedestrianCompare) * 100;
                    const h25 = (p.y2025 / maxPedestrianCompare) * 100;
                    return (
                      <div
                        key={p.hour}
                        className="flex items-end justify-center gap-0.5 h-full"
                        title={`${p.hour}時台: 2024年 ${p.y2024.toLocaleString()} / 2025年 ${p.y2025.toLocaleString()} (差 ${(p.y2025 - p.y2024 >= 0 ? '+' : '') + (p.y2025 - p.y2024).toLocaleString()})`}
                      >
                        <div
                          className="w-1/2 bg-slate-400 rounded-t-xs"
                          style={{ height: `${Math.max(4, h24)}%` }}
                        />
                        <div
                          className="w-1/2 bg-teal-600 rounded-t-xs"
                          style={{ height: `${Math.max(4, h25)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="min-w-[620px] grid grid-cols-[repeat(13,minmax(0,1fr))] gap-2 text-center text-[10px] font-mono-tabular text-slate-500 mt-1.5">
                  {T11_DATA.pedestrianYearCompare.map((p) => {
                    const diff = p.y2025 - p.y2024;
                    return (
                      <div key={p.hour} className="leading-tight">
                        <div className="font-semibold text-slate-700">{p.hour}時</div>
                        <div className={diff >= 0 ? 'text-teal-700' : 'text-slate-500'}>
                          {diff >= 0 ? '+' : ''}
                          {(diff / 1000).toFixed(1)}k
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="overflow-x-auto border-t border-slate-100 pt-3">
                <table className="w-full text-left border-collapse text-xs font-mono-tabular">
                  <thead>
                    <tr className="text-[11px] font-sans font-semibold text-slate-500 border-b border-slate-100">
                      <th className="py-1.5 px-2">時台</th>
                      <th className="py-1.5 px-2 text-right">2024-11-26</th>
                      <th className="py-1.5 px-2 text-right">2025-11-25</th>
                      <th className="py-1.5 px-2 text-right">差（2025−2024）</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.pedestrianYearCompare
                      .filter((p) => p.hour === 12 || p.hour === 13 || p.hour === 17 || p.hour === 18)
                      .map((p) => {
                        const diff = p.y2025 - p.y2024;
                        return (
                          <tr key={p.hour}>
                            <td className="py-1.5 px-2 text-slate-700">{p.hour}時台</td>
                            <td className="py-1.5 px-2 text-right text-slate-600">
                              {p.y2024.toLocaleString()}
                            </td>
                            <td className="py-1.5 px-2 text-right font-semibold text-slate-900">
                              {p.y2025.toLocaleString()}
                            </td>
                            <td
                              className={`py-1.5 px-2 text-right font-semibold ${
                                diff >= 0 ? 'text-teal-700' : 'text-slate-600'
                              }`}
                            >
                              {diff >= 0 ? '+' : ''}
                              {diff.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Pedestrian Weekday vs Holiday comparison */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    中心市街地32地点 平日・休日 延べ通過人数比較（2025年11月）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    平日（2025-11-25 火）と休日（2025-11-23 日）の各1日カウント。同一人物の重複を含み、RESAS滞留人口とは合算しません。
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-slate-700 inline-block" />
                    平日 (11/25)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-amber-500 inline-block" />
                    休日 (11/23)
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <div className="min-w-[620px] grid grid-cols-[repeat(13,minmax(0,1fr))] gap-2 items-end h-36 pt-3 border-b border-slate-200">
                  {T11_DATA.pedestrianWeekdayHoliday.map((p) => {
                    const hWd = (p.weekday / maxPedestrianWdHd) * 100;
                    const hHd = (p.holiday / maxPedestrianWdHd) * 100;
                    return (
                      <div
                        key={p.hour}
                        className="flex items-end justify-center gap-0.5 h-full"
                        title={`${p.hour}時台: 平日 ${p.weekday.toLocaleString()} / 休日 ${p.holiday.toLocaleString()} (休日−平日 ${(p.holiday - p.weekday >= 0 ? '+' : '') + (p.holiday - p.weekday).toLocaleString()})`}
                      >
                        <div
                          className="w-1/2 bg-slate-700 rounded-t-xs"
                          style={{ height: `${Math.max(4, hWd)}%` }}
                        />
                        <div
                          className="w-1/2 bg-amber-500 rounded-t-xs"
                          style={{ height: `${Math.max(4, hHd)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="min-w-[620px] grid grid-cols-[repeat(13,minmax(0,1fr))] gap-2 text-center text-[10px] font-mono-tabular text-slate-500 mt-1.5">
                  {T11_DATA.pedestrianWeekdayHoliday.map((p) => {
                    const diff = p.holiday - p.weekday;
                    return (
                      <div key={p.hour} className="leading-tight">
                        <div className="font-semibold text-slate-700">{p.hour}時</div>
                        <div className={diff >= 0 ? 'text-amber-700' : 'text-slate-500'}>
                          {diff >= 0 ? '+' : ''}
                          {(diff / 1000).toFixed(1)}k
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Daytime Population (Added 6: 2020 Census Table 11) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加6：八王子駅2km円 × 町丁別昼間人口（2020年国勢調査・東京都第11表）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  通勤・通学ベースの推計であり、2025年RESAS滞留人口とは合算・比較換算しません。39町丁合計・67町丁合計のいずれも正確な2km円内人口ではありません。
                </p>
              </div>
              <div className="overflow-x-auto border-b border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">集計範囲</th>
                      <th className="py-2.5 px-3 text-right">町丁数</th>
                      <th className="py-2.5 px-3 text-right">昼間人口</th>
                      <th className="py-2.5 px-3 text-right">常住人口</th>
                      <th className="py-2.5 px-3 text-right">昼間−常住</th>
                      <th className="py-2.5 px-3 text-right">昼夜比</th>
                      <th className="py-2.5 px-4">注意</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.daytimePopSummary.map((row) => (
                      <tr key={row.scope} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {row.scope}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                          {row.townCount > 0 ? row.townCount : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-slate-900">
                          {row.daytimePop.toLocaleString()}人
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                          {row.residentialPop.toLocaleString()}人
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono-tabular font-semibold ${
                            row.diff >= 0 ? 'text-blue-700' : 'text-slate-600'
                          }`}
                        >
                          {row.diff >= 0 ? '+' : ''}
                          {row.diff.toLocaleString()}人
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800">
                          {row.ratioPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-500">
                          {row.caution}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: 'all', label: 'すべて(67)' },
                        { id: 'inside', label: '全部が円内(39)' },
                        { id: 'partial', label: '一部が円内(28)' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setDaytimeFilter(f.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          daytimeFilter === f.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={daytimeQuery}
                      onChange={(e) => setDaytimeQuery(e.target.value)}
                      placeholder="町丁名で検索"
                      className="pl-8 pr-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDaytimeSort((prev) => (prev === 'diff' ? 'dist' : 'diff'))
                  }
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  並び順: {daytimeSort === 'diff' ? '昼間−常住差の大きい順' : '駅代表点距離が近い順'}
                </button>
              </div>
              <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-4">町丁目</th>
                      <th className="py-2 px-3 whitespace-nowrap">2km円関係</th>
                      <th className="py-2 px-3 text-right whitespace-nowrap">代表点距離</th>
                      <th className="py-2 px-3 text-right">昼間人口</th>
                      <th className="py-2 px-3 text-right">常住人口</th>
                      <th className="py-2 px-3 text-right">昼間−常住</th>
                      <th className="py-2 px-3 text-right">昼夜比</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDaytimeTowns.map((t) => (
                      <tr
                        key={t.keyCode}
                        className={
                          t.town === '旭町' ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'
                        }
                      >
                        <td className="py-2 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {t.town}
                        </td>
                        <td className="py-2 px-3 text-[11px] whitespace-nowrap">
                          <span
                            className={
                              t.relation === '全部が円内'
                                ? 'text-slate-700'
                                : 'text-amber-700'
                            }
                          >
                            {t.relation}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular text-slate-600 whitespace-nowrap">
                          {t.repDistM.toFixed(0)}m
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-slate-900">
                          {t.daytimePop.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular text-slate-600">
                          {t.residentialPop.toLocaleString()}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono-tabular font-semibold ${
                            t.diff >= 0 ? 'text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          {t.diff >= 0 ? '+' : ''}
                          {t.diff.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular text-slate-800">
                          {t.ratioPct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Metro Tokyo Estimate Ref */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  参考：東京都被害想定（八王子駅2km四方・滞留者区分）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  2018年PT調査ベースのモデル想定であり、2025年RESAS滞留人口とは範囲・時点・定義が異なります。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">指標</th>
                      <th className="py-2.5 px-4 text-right">人数</th>
                      <th className="py-2.5 px-4">対象時点・制限</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.metroEstimateRef.map((m, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {m.indicator}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-800 whitespace-nowrap">
                          {m.people !== null ? `${m.people.toLocaleString()}人` : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 leading-relaxed">
                          {m.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Machirepo 2026-11 */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    マチレポ 2026年11月 時間帯別来訪者数（P-T11_八王子駅周辺）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    平日・休日別の24時間平均と、同月30日間の日別範囲サマリー。RESAS・歩行量・住民基本台帳とは別集計です。
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-slate-700 inline-block" />
                    平日平均
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-sky-500 inline-block" />
                    休日平均
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 leading-relaxed">
                注意：CSVに正式な中心座標・半径・境界・面積の定義は含まれません。旧「約2.8km」は画面縮尺（zoom13・約180px・約15.5m/px）からの未確認概算、地図表示中心（35.655072, 139.339895）も未検証値です。2km設計円やRESAS滞留人口と同一視・合算せず、24時間分の合計を1日の実人数としません。
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-slate-600">
                <span>平日19日・休日11日（土日＋11/3・11/23）</span>
                <span aria-hidden="true">·</span>
                <span>滞在時間全8区分（5分〜24時間）</span>
                <span aria-hidden="true">·</span>
                <span>平日最大 7時台 221,590人</span>
                <span aria-hidden="true">·</span>
                <span>休日最大 17時台 212,325人</span>
                <span aria-hidden="true">·</span>
                <span>再集計絶対差 最大約0.55人</span>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="min-w-[680px] grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 items-end h-40 pt-4 border-b border-slate-200">
                  {T11_DATA.machirepoHourly.map((m) => {
                    const hWd = (m.weekdayPop / machirepoHourlyMax) * 100;
                    const hHd = (m.holidayPop / machirepoHourlyMax) * 100;
                    const diff = m.weekdayPop - m.holidayPop;
                    return (
                      <div
                        key={m.hour}
                        className="flex items-end justify-center gap-0.5 h-full"
                        title={`${m.hour}時台: 平日 ${m.weekdayPop.toLocaleString()}人 / 休日 ${m.holidayPop.toLocaleString()}人 (差 ${diff >= 0 ? '+' : ''}${diff.toLocaleString()}人)`}
                      >
                        <div
                          className="w-1/2 bg-slate-700 rounded-t-xs"
                          style={{ height: `${Math.max(4, hWd)}%` }}
                        />
                        <div
                          className="w-1/2 bg-sky-500 rounded-t-xs"
                          style={{ height: `${Math.max(4, hHd)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="min-w-[680px] grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 text-center text-[10px] font-mono-tabular text-slate-500 mt-1.5">
                  {T11_DATA.machirepoHourly.map((m) => (
                    <span key={m.hour} className={m.hour === 13 ? 'font-bold text-sky-700' : ''}>
                      {m.hour}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-600 font-mono-tabular flex flex-wrap items-center gap-2 pt-1">
                <span>月間日別30日サマリー: 時間平均 {machirepoDailyBounds.avgAll.toLocaleString()}人</span>
                <span aria-hidden="true">·</span>
                <span>最小 {machirepoDailyBounds.minAll.toLocaleString()}人</span>
                <span aria-hidden="true">·</span>
                <span>最大 {machirepoDailyBounds.maxAll.toLocaleString()}人</span>
              </div>
              <div className="overflow-x-auto max-h-[220px] overflow-y-auto border border-slate-200 rounded-md">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-1.5 px-3">日</th>
                      <th className="py-1.5 px-2">曜</th>
                      <th className="py-1.5 px-3 text-right">24h平均</th>
                      <th className="py-1.5 px-3 text-right">最小</th>
                      <th className="py-1.5 px-3 text-right">最大</th>
                      <th className="py-1.5 px-3 text-right">ピーク時台</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-tabular">
                    {T11_DATA.machirepoDaily.map((d) => (
                      <tr
                        key={d.day}
                        className={d.weekday === '土' || d.weekday === '日' ? 'bg-sky-50/40' : ''}
                      >
                        <td className="py-1.5 px-3 text-slate-800">11/{d.day}</td>
                        <td className="py-1.5 px-2 font-sans text-slate-600">{d.weekday}</td>
                        <td className="py-1.5 px-3 text-right text-slate-900">
                          {d.avgPop.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right text-slate-600">
                          {d.minPop.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right font-semibold text-slate-900">
                          {d.maxPop.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right text-slate-600">{d.peakHour}時</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Machirepo Public Statistics (Radius Night Pop & Households) */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900">
                    マチレポ公的統計：半径別 夜間人口・世帯数（2020〜2022年・出典S10）
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    中心概算 35.656044, 139.3391
                  </span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <tr>
                        <th className="py-1.5 px-3">半径</th>
                        <th className="py-1.5 px-3 text-right">夜間人口</th>
                        <th className="py-1.5 px-3 text-right">世帯数</th>
                        <th className="py-1.5 px-3">画面の分析対象期間</th>
                        <th className="py-1.5 px-3">出典</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-tabular">
                      {T11_DATA.machirepoPublicStats.map((st) => (
                        <tr key={st.radiusM} className="hover:bg-slate-50/70">
                          <td className="py-1.5 px-3 text-slate-900 font-semibold">
                            {st.radiusM.toLocaleString()}m
                          </td>
                          <td className="py-1.5 px-3 text-right text-slate-900">
                            {st.nightPop.toLocaleString()}人
                          </td>
                          <td className="py-1.5 px-3 text-right text-slate-700">
                            {st.households.toLocaleString()}世帯
                          </td>
                          <td className="py-1.5 px-3 font-sans text-slate-600">{st.period}</td>
                          <td className="py-1.5 px-3 font-sans text-slate-500">{st.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-500">
                  ※チーム登録枠確認：3 / 5件（八王子駅周辺・町田駅周辺・高尾山周辺）。新規登録・編集なし。
                </p>
              </div>
            </section>

            {/* Conpreno 2026-11-18 13:00-14:00 Top 100 */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 space-y-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    コンプレノ 2026-11-18 13時台 100mメッシュ順位（上位100件・約12.5 km²）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    八王子市・日野市にかかる円範囲。順位のみで<strong>人数列はありません</strong>。Location空欄74件は原本どおりです。
                  </p>
                </div>
                <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                  20施設との名称のみ一致5件（大和田市民センター14位・大和田小学校29位・南多摩中等教育学校69位・第五中学校90位・子安市民センター99位）は、所在地一致・施設内人数・開設状況を示しません。
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: 'all', label: 'すべて(100)' },
                        { id: 'named', label: '名称あり(26)' },
                        { id: 'matched', label: '20施設同名一致(5)' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setConprenoFilter(f.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          conprenoFilter === f.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={conprenoQuery}
                      onChange={(e) => setConprenoQuery(e.target.value)}
                      placeholder="地点名・住所・MeshIdで検索"
                      className="pl-8 pr-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-4 text-right">順位</th>
                      <th className="py-2 px-3">Location（原本）</th>
                      <th className="py-2 px-3">Address</th>
                      <th className="py-2 px-3">MeshId (100m)</th>
                      <th className="py-2 px-4">20施設名称照合</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredConpreno.map((row) => {
                      const matchedName = matchedConprenoMeshSet.get(row.meshId);
                      return (
                        <tr
                          key={row.meshId}
                          className={matchedName ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}
                        >
                          <td className="py-1.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                            {row.rank}
                          </td>
                          <td className="py-1.5 px-3 text-slate-800">
                            {row.location || <span className="text-slate-400">（空欄）</span>}
                          </td>
                          <td className="py-1.5 px-3 text-slate-600">{row.address}</td>
                          <td className="py-1.5 px-3 font-mono-tabular text-slate-600">
                            {row.meshId}
                          </td>
                          <td className="py-1.5 px-4 text-[11px] whitespace-nowrap">
                            {matchedName ? (
                              <span className="text-blue-700 font-semibold">
                                同名一致（{matchedName}）
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500">
                取得日 2026-12-14 · 原本 SHA-256: bbeb7b96...349 · 表示中 {filteredConpreno.length} / 100件
              </div>

              {/* Conpreno Check Notes (superseded / supplementary reference) */}
              <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/40 space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  コンプレノ事前確認記録（旧版・追補参照・4件）
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-md bg-white">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <tr>
                        <th className="py-1.5 px-3 whitespace-nowrap">機能</th>
                        <th className="py-1.5 px-3 whitespace-nowrap">場所</th>
                        <th className="py-1.5 px-3">確認内容</th>
                        <th className="py-1.5 px-3">計画上の用途・制限</th>
                        <th className="py-1.5 px-3 whitespace-nowrap">出典</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {T11_DATA.conprenoCheckNotes.map((n, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="py-1.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            {n.feature}
                          </td>
                          <td className="py-1.5 px-3 text-slate-700 whitespace-nowrap">
                            {n.location}
                          </td>
                          <td className="py-1.5 px-3 text-slate-600 leading-snug">{n.finding}</td>
                          <td className="py-1.5 px-3 text-slate-600 leading-snug">
                            {n.plannedUse}
                          </td>
                          <td className="py-1.5 px-3 text-slate-500 whitespace-nowrap">
                            {n.source}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Basic Resident Register 2026-10-31 (199 towns, S8) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      八王子市 住民基本台帳 町丁別人口（2026年10月31日・199町丁・出典S8）
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      登録居住者数であり、2020年国勢調査の昼間人口（追加6）や2025年RESAS滞留人口とは定義・時点が異なります。
                    </p>
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-700">
                    総数 {registerTotals.total.toLocaleString()}人 · {registerTotals.households.toLocaleString()}世帯
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={registerQuery}
                      onChange={(e) => setRegisterQuery(e.target.value)}
                      placeholder="町丁名で検索"
                      className="pl-8 pr-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: 'total', label: '人口総数順' },
                        { id: 'households', label: '世帯数順' },
                        { id: 'row', label: '元表順' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setRegisterSort(s.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          registerSort === s.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-4">町丁</th>
                      <th className="py-2 px-3 text-right">世帯数</th>
                      <th className="py-2 px-3 text-right">男性</th>
                      <th className="py-2 px-3 text-right">女性</th>
                      <th className="py-2 px-3 text-right">人口総数</th>
                      <th className="py-2 px-4">基準日</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-tabular">
                    {filteredRegisterTowns.map((t) => (
                      <tr key={t.town} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-4 font-sans font-semibold text-slate-900 whitespace-nowrap">
                          {t.town}
                        </td>
                        <td className="py-1.5 px-3 text-right text-slate-700">
                          {t.households.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right text-slate-600">
                          {t.male.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right text-slate-600">
                          {t.female.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right font-semibold text-slate-900">
                          {t.total.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-4 text-slate-500 text-[11px]">{t.baseDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500 font-mono-tabular">
                表示中 {filteredRegisterTowns.length} / {T11_DATA.residentRegisterTowns.length} 町丁（出典S8）
              </div>
            </section>
          </div>
        )}

        {subTab === 'history' && (
          <div className="space-y-6">
            {/* 7 Events x 20 Shelters selector & table */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    追加8：過去7事例 × 対象20施設 開設実績照合
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    「対象資料に記載なし」は未開設・閉鎖・0人とは判定しません。例：2024年台風10号の第四小学校は「開設・0人」。
                  </p>
                </div>
                <select
                  aria-label="災害事例を選択"
                  value={selectedEventId}
                  onChange={(e) => onChangeEventId(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-slate-900 font-medium"
                >
                  {T11_DATA.eventsMeta.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}（{ev.range}）
                    </option>
                  ))}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">施設名</th>
                      <th className="py-2.5 px-3">実績判定</th>
                      <th className="py-2.5 px-3">開設 / 閉鎖時刻</th>
                      <th className="py-2.5 px-3 text-right">報告人数(世帯)</th>
                      <th className="py-2.5 px-4">注記・意味</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shelterResults.map((res) => {
                      const rec = res.selectedEventRecord;
                      const badge = getOpeningStatusBadge(rec?.status);
                      return (
                        <tr key={res.shelter.commonId} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                            {res.shelter.displayNo}. {res.shelter.name}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className={badge.className}>{badge.shortLabel}</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap">
                            {rec?.openTime || '—'} / {rec?.closeTime || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap">
                            {rec?.evacuees !== null && rec?.evacuees !== undefined
                              ? `${rec.evacuees}人${rec.households !== null ? ` (${rec.households}世帯)` : ''}`
                              : '—'}
                          </td>
                          <td className="py-2.5 px-4 text-[11px] text-slate-500 leading-snug">
                            {rec?.note || rec?.countTiming || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {activeEventMeta?.sourceUrlOpen && (
                <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-4 text-[11px]">
                  <a
                    href={activeEventMeta.sourceUrlOpen}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                  >
                    <span>市資料（開設等）</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  {activeEventMeta.sourceUrlClose && (
                    <a
                      href={activeEventMeta.sourceUrlClose}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                    >
                      <span>市資料（最終報等）</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </section>

            {/* 2024 Typhoon 10 Timeline */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  2024年台風10号 市全域7時点の推移
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">時点（JST）</th>
                      <th className="py-2.5 px-3 text-right">開設施設</th>
                      <th className="py-2.5 px-3 text-right">受入施設</th>
                      <th className="py-2.5 px-3 text-right">避難者数</th>
                      <th className="py-2.5 px-3 text-right">世帯数</th>
                      <th className="py-2.5 px-4">注記</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.typhoon2024Timeline.map((pt) => (
                      <tr key={pt.timestamp}>
                        <td className="py-2.5 px-4 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                          {pt.timestamp}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {pt.openCount ?? '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {pt.acceptingCount ?? '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-slate-900">
                          {pt.evacuees !== null ? `${pt.evacuees}人` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {pt.households ?? '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-500">
                          {pt.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 2011 Earthquake 13 shelters timeline */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  参考：2011年東日本大震災 帰宅困難者13施設 同時刻表
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  当時の受入記録であり、現在の公表最大収容人数・実効避難率への直接転用はできません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">当時の施設名</th>
                      <th className="py-2.5 px-3 text-right">原表最大</th>
                      <th className="py-2.5 px-3 text-right">3/11 22:52</th>
                      <th className="py-2.5 px-3 text-right">3/12 04:00</th>
                      <th className="py-2.5 px-3 text-right">09:00</th>
                      <th className="py-2.5 px-3 text-right">10:00</th>
                      <th className="py-2.5 px-3 text-right">11:40</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-tabular">
                    {T11_DATA.eq2011Shelters.map((row) => (
                      <tr key={row.name}>
                        <td className="py-2 px-4 font-sans font-medium text-slate-900">
                          {row.name}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-600">
                          {row.maxCapacityRecord}
                        </td>
                        <td className="py-2 px-3 text-right">{row.t2252}</td>
                        <td className="py-2 px-3 text-right">{row.t0400}</td>
                        <td className="py-2 px-3 text-right">{row.t0900}</td>
                        <td className="py-2 px-3 text-right">{row.t1000}</td>
                        <td className="py-2 px-3 text-right">{row.t1140}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 2011 Earthquake Station Crowding & Full Capacity FAX Log */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加2：2011年東日本大震災 駅周辺滞留・満員報告ログ（14件）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  当時の市記録に基づく時系列抜粋。サザンスカイタワー等のフロア別人数と事務局報告人数は重複可能性があるため合算しないでください。空欄は0人を意味しません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">時刻（粒度）</th>
                      <th className="py-2.5 px-3">場所</th>
                      <th className="py-2.5 px-3">記録区分</th>
                      <th className="py-2.5 px-3 text-right">記載人数</th>
                      <th className="py-2.5 px-4">内容・注記</th>
                      <th className="py-2.5 px-3 text-right">原典</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.eq2011Log.map((row, idx) => {
                      const isKey =
                        row.location.includes('子安市民') ||
                        (row.minPeople !== null && row.minPeople >= 1000);
                      const peopleText =
                        row.minPeople === null && row.maxPeople === null
                          ? '—'
                          : row.minPeople === row.maxPeople
                          ? `${row.minPeople?.toLocaleString()}人`
                          : `${row.minPeople?.toLocaleString() ?? ''}〜${row.maxPeople?.toLocaleString() ?? ''}人`;
                      return (
                        <tr
                          key={`${row.timestamp}-${idx}`}
                          className={isKey ? 'bg-amber-50/50' : 'hover:bg-slate-50/70'}
                        >
                          <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap text-slate-900">
                            {row.timestamp}
                            <span className="text-[10px] text-slate-400 ml-1">
                              ({row.precision})
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            {row.location}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {row.recordType}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                            {peopleText}
                          </td>
                          <td className="py-2.5 px-4 text-[11px] text-slate-600 leading-snug">
                            {row.note}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            {row.sourceUrl && (
                              <a
                                href={row.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                              >
                                <span>PDF</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Citywide Full Facility Archives Toggle */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    市全域の過去全施設・追加実績一覧
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    対象20施設と共通IDで一致する行を強調表示しています。他地区を含む全市記録です。
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 't2019', label: '2019台風19号(36施設)' },
                      { id: 't2024', label: '2024台風10号(26施設)' },
                      { id: 'e2026', label: '2026年3事例(14件)' },
                      { id: 'additional', label: '追加実績・発令対象(14件)' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCityHistoryTab(tab.id)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        cityHistoryTab === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {cityHistoryTab === 't2019' && (
                <div>
                  <div className="px-5 py-2.5 bg-amber-50/60 border-b border-amber-200/70 text-[11px] text-amber-900">
                    注意：各施設のピーク時刻が異なるため、36施設の各最大人数を単純合計した{' '}
                    <span className="font-mono-tabular font-bold">
                      {typhoon2019RowSum.toLocaleString()}人
                    </span>{' '}
                    は「同時ピーク避難者数」ではありません。
                  </div>
                  <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <tr>
                          <th className="py-2 px-4">順 / 区分</th>
                          <th className="py-2 px-3">施設名（共通ID）</th>
                          <th className="py-2 px-3">開設 / 閉鎖</th>
                          <th className="py-2 px-3 text-right">最大人数(世帯)</th>
                          <th className="py-2 px-4">備考</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {T11_DATA.typhoon2019All36.map((row) => {
                          const isTarget = target20Ids.has(row.commonId);
                          return (
                            <tr
                              key={`${row.order}-${row.name}`}
                              className={isTarget ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}
                            >
                              <td className="py-2 px-4 font-mono-tabular whitespace-nowrap text-slate-600">
                                {row.order} · {row.openType}
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-slate-900">
                                  {row.name}
                                  {isTarget && (
                                    <span className="ml-2 text-[10px] font-semibold text-blue-700">
                                      対象20
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono-tabular text-slate-400">
                                  {row.commonId || '共通ID未照合'}
                                </div>
                              </td>
                              <td className="py-2 px-3 font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap">
                                {row.openTime || '—'} / {row.closeTime || '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-900 font-semibold">
                                {row.maxPeople.toLocaleString()}人
                                <span className="font-normal text-slate-500 ml-1">
                                  ({row.maxHouseholds})
                                </span>
                              </td>
                              <td className="py-2 px-4 text-[11px] text-slate-500">
                                {row.note || row.source}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {cityHistoryTab === 't2024' && (
                <div>
                  <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                    2024年8月30日15:00時点の全26施設記録。第四小学校など「開設・0人」は未開設とは区別して記録しています。103÷92,172（約0.112%）は同一母集団の避難率ではありません。
                  </div>
                  <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <tr>
                          <th className="py-2 px-4">No</th>
                          <th className="py-2 px-3">施設名（共通ID）</th>
                          <th className="py-2 px-3">開設時刻</th>
                          <th className="py-2 px-3">判定</th>
                          <th className="py-2 px-3 text-right">15時 人数(世帯)</th>
                          <th className="py-2 px-3">翌日継続状況</th>
                          <th className="py-2 px-3 text-right">資料</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {T11_DATA.typhoon2024All26.map((row) => {
                          const isTarget = target20Ids.has(row.commonId);
                          const isZeroOpen = row.evacuees === 0;
                          return (
                            <tr
                              key={`${row.no}-${row.name}`}
                              className={
                                isTarget
                                  ? 'bg-blue-50/50'
                                  : isZeroOpen
                                  ? 'bg-amber-50/40'
                                  : 'hover:bg-slate-50/70'
                              }
                            >
                              <td className="py-2 px-4 font-mono-tabular text-slate-500">
                                {row.no}
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-slate-900">
                                  {row.name}
                                  {isTarget && (
                                    <span className="ml-2 text-[10px] font-semibold text-blue-700">
                                      対象20
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {row.address} · <span className="font-mono-tabular">{row.commonId || '—'}</span>
                                </div>
                              </td>
                              <td className="py-2 px-3 font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap">
                                {row.openTime}
                              </td>
                              <td
                                className={`py-2 px-3 whitespace-nowrap font-semibold ${
                                  isZeroOpen ? 'text-amber-800' : 'text-emerald-700'
                                }`}
                              >
                                {row.statusLabel}
                              </td>
                              <td className="py-2 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-900 font-semibold">
                                {row.evacuees}人
                                <span className="font-normal text-slate-500 ml-1">
                                  ({row.households})
                                </span>
                              </td>
                              <td className="py-2 px-3 text-[11px] text-slate-600">
                                {row.day2Status}
                                {row.day2People18 !== null ? ` (${row.day2People18}人)` : ''}
                              </td>
                              <td className="py-2 px-3 text-right whitespace-nowrap">
                                {row.report1Url && (
                                  <a
                                    href={row.report1Url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                                  >
                                    <span>PDF</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {cityHistoryTab === 'e2026' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <tr>
                        <th className="py-2.5 px-4">事例名</th>
                        <th className="py-2.5 px-3">施設名（共通ID）</th>
                        <th className="py-2.5 px-3">開設 / 閉鎖</th>
                        <th className="py-2.5 px-3 text-right">人数</th>
                        <th className="py-2.5 px-4">読取方法・出典</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {T11_DATA.events2026Detail.map((row, idx) => {
                        const isTarget = target20Ids.has(row.commonId);
                        return (
                          <tr
                            key={`${row.event}-${row.name}-${idx}`}
                            className={isTarget ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}
                          >
                            <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                              {row.event}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-semibold text-slate-900">{row.name}</span>
                              {isTarget && (
                                <span className="ml-2 text-[10px] font-semibold text-blue-700">
                                  対象20
                                </span>
                              )}
                              <div className="text-[10px] font-mono-tabular text-slate-400">
                                {row.commonId || '—'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap">
                              {row.openTime || '—'} / {row.closeTime || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-slate-900">
                              {row.people}人
                            </td>
                            <td className="py-2.5 px-4 text-[11px] text-slate-500">
                              {row.readMethod} · {row.source}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {cityHistoryTab === 'additional' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <tr>
                        <th className="py-2.5 px-4">事例・対象範囲</th>
                        <th className="py-2.5 px-3">時点</th>
                        <th className="py-2.5 px-3">指標</th>
                        <th className="py-2.5 px-3 text-right">人数 / 世帯 / 施設</th>
                        <th className="py-2.5 px-4">注記</th>
                        <th className="py-2.5 px-3 text-right">原典</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {T11_DATA.additionalFloodEvents.map((row, idx) => (
                        <tr key={`${row.event}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-slate-900">{row.event}</div>
                            <div className="text-[11px] text-slate-500">{row.scope}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap">
                            {row.timestamp}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                            {row.indicator}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-900">
                            {row.people !== null ? `${row.people.toLocaleString()}人` : '—'} /{' '}
                            {row.households !== null ? `${row.households.toLocaleString()}世帯` : '—'} /{' '}
                            {row.facilities !== null ? `${row.facilities}施設` : '—'}
                          </td>
                          <td className="py-2.5 px-4 text-[11px] text-slate-500 leading-snug">
                            {row.note}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            {row.sourceUrl && (
                              <a
                                href={row.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                              >
                                <span>PDF</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {subTab === 'assumptions' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    感度分析パラメータ（試算用の仮定値）
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    過去実績の避難率（例：103÷92,172など）は八王子駅周辺へ直接転用せず、仮定値としてスライダーで感度確認できます。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeParams(DEFAULT_SIMULATION_PARAMS)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>初期値に戻す</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <label htmlFor="hyp-rate" className="font-semibold text-slate-800">
                      仮定避難率（RESAS配分滞留人口に対する割合）
                    </label>
                    <span className="font-mono-tabular font-bold text-slate-900">
                      {Math.round(params.hypotheticalEvacuationRate * 100)}%
                    </span>
                  </div>
                  <input
                    id="hyp-rate"
                    type="range"
                    min={2}
                    max={40}
                    step={1}
                    value={Math.round(params.hypotheticalEvacuationRate * 100)}
                    onChange={(e) =>
                      onChangeParams({
                        ...params,
                        hypotheticalEvacuationRate: Number(e.target.value) / 100,
                      })
                    }
                    className="w-full accent-slate-900 cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <label htmlFor="walk-speed" className="font-semibold text-slate-800">
                      推計歩行速度（分速）
                    </label>
                    <span className="font-mono-tabular font-bold text-slate-900">
                      {params.walkingSpeedMetersPerMin}m/分
                    </span>
                  </div>
                  <input
                    id="walk-speed"
                    type="range"
                    min={50}
                    max={100}
                    step={5}
                    value={params.walkingSpeedMetersPerMin}
                    onChange={(e) =>
                      onChangeParams({
                        ...params,
                        walkingSpeedMetersPerMin: Number(e.target.value),
                      })
                    }
                    className="w-full accent-slate-900 cursor-pointer"
                  />
                </div>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs text-slate-600 leading-relaxed">
              <div className="p-5 space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  1. 「未確認」をゼロにしないデータ原則
                </h3>
                <p>
                  施設別の飲料水・食料・毛布の現物数量は公開資料上で未確認（確認済0/20）のため、在庫ゼロや倉庫面積からの換算は行わず「未確認」と表示します。
                </p>
              </div>
              <div className="p-5 space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  2. 浸水想定・指定・実開設の分離
                </h3>
                <p>
                  市の洪水内水記号（○/△/―）、国交省代表点の河川洪水、一時屋内プラン1・2、過去7事例の開設実績はすべて別項目で表示します。浸水想定外や「資料記載なし」は安全・閉鎖を意味しません。
                </p>
              </div>
              <div className="p-5 space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  3. 異なる人流・人口統計の非合算
                </h3>
                <p>
                  RESAS滞留人口（2025年11月）、2020年国勢調査常住人口（192メッシュ計120,941人）、市中心市街地32地点の延べ通過カウント、東京都被害想定の2km四方推計はそれぞれ定義・時点が異なるため合算・補完・按分しません。
                </p>
              </div>
              <div className="p-5 space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  4. 旧資料（約60%等の避難時系列）の採用保留
                </h3>
                <p>
                  旧CSV16に記載された「避難所生活比率 約60%」および発災後タイムラインは、出典頁（東京都被害想定 r07sousoku.pdf#page=34）で原文数値を確認できないため採用保留としています。
                </p>
              </div>
            </section>

            {/* Evacuation Rate Denominator Rules */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加2：避難率の分母と推計への適用可否ルール（7区分）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  分子・分母の定義が一致しない割合（例：2024年台風10号の103÷92,172）は本アプリの実効避難率として自動適用しません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2.5 px-4">対象</th>
                      <th className="py-2.5 px-3">分子 / 分母</th>
                      <th className="py-2.5 px-3">確認結果</th>
                      <th className="py-2.5 px-4">本モデルでの扱い</th>
                      <th className="py-2.5 px-3 text-right">出典</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.evacRateRules.map((row, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/60">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {row.target}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-700 leading-relaxed min-w-[200px]">
                          <div><span className="font-semibold text-slate-500">分子:</span> {row.numerator}</div>
                          <div className="mt-1"><span className="font-semibold text-slate-500">分母:</span> {row.denominator}</div>
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-600 leading-relaxed min-w-[200px]">
                          {row.finding}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-900 font-medium leading-relaxed min-w-[180px]">
                          {row.recommendation}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {row.sourceUrl && (
                            <a
                              href={row.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                            >
                              <span>原典</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Hachioji Senior Survey */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加4：八王子市65歳以上 避難意向・経路認知調査（2020年・19項目）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  意向・認知の回答であり、災害種別ごとの実際の避難行動や指定避難所利用率ではありません。
                </p>
              </div>
              <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-4">設問</th>
                      <th className="py-2 px-3">回答</th>
                      <th className="py-2 px-3 text-right">回答数 / 分母</th>
                      <th className="py-2 px-3 text-right">割合</th>
                      <th className="py-2 px-4">調査対象・注記</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.hachiojiSeniorSurvey.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {row.question}
                        </td>
                        <td className="py-2 px-3 text-slate-800">{row.answer}</td>
                        <td className="py-2 px-3 text-right font-mono-tabular text-slate-600 whitespace-nowrap">
                          {row.count.toLocaleString()} / {row.denominator.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                          {row.pct.toFixed(1)}%
                        </td>
                        <td className="py-2 px-4 text-[11px] text-slate-500">
                          {row.period}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Public Evacuation Surveys (3 other regions) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  追加3：地震・洪水の避難先別 公的調査（他地域3件・13項目）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  熊本市・千曲川流域・高崎市等の被災者アンケート参考値。被害規模や地域特性が異なるため、八王子駅周辺の割合には直接転用できません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2.5 px-4">災害・調査</th>
                      <th className="py-2.5 px-3">避難先区分</th>
                      <th className="py-2.5 px-3 text-right">件数 / 分母</th>
                      <th className="py-2.5 px-3 text-right">公表割合</th>
                      <th className="py-2.5 px-4">制限・注記</th>
                      <th className="py-2.5 px-3 text-right">原典</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.publicEvacSurveys.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{row.disaster}</div>
                          <div className="text-[11px] text-slate-500">{row.region}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-800">{row.response}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600 whitespace-nowrap">
                          {row.count.toLocaleString()} / {row.denominator.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                          {row.publishedPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-500 leading-snug">
                          {row.note}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {row.sourceUrl && (
                            <a
                              href={row.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                            >
                              <span>PDF</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {subTab === 'citations' && (
          <div className="space-y-6">
            {/* T-11 Team Usability Summary (2026-12-16) */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    T-11 班共有用｜データの利用可否サマリー（2026-12-16）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    プロトタイプ試験・地図表示には使用可能。実災害の避難人数・備蓄日数・通行可否の予測には未到達です。
                  </p>
                </div>
                <div className="text-[11px] font-mono-tabular text-slate-700 flex flex-wrap items-center gap-2">
                  <span>対象100ファイル:</span>
                  <span className="text-teal-700 font-semibold">そのまま使える 22件</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700">参考のみ 69件</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500">旧版・置換 6件</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 font-semibold">採用保留 3件</span>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-3 whitespace-nowrap">機能</th>
                      <th className="py-2 px-3 whitespace-nowrap">判定</th>
                      <th className="py-2 px-3">確認済み範囲・未取得項目・次の確認</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2 px-3 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">F-01</td>
                      <td className="py-2 px-3 text-teal-700 font-semibold whitespace-nowrap">そのまま使える（限定）</td>
                      <td className="py-2 px-3 text-slate-700 text-[11px] leading-snug">
                        RESAS平日24時間と地震・風水害区分。時刻の増減比較は同一固定範囲内で行う。
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">F-02</td>
                      <td className="py-2 px-3 text-amber-700 font-semibold whitespace-nowrap">未取得あり</td>
                      <td className="py-2 px-3 text-slate-700 text-[11px] leading-snug">
                        地震・洪水別の実効避難率、マチレポ正式境界・半径・小地域来訪者数は未取得。旧「約60%」は根拠未確認のため採用保留。
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">F-03</td>
                      <td className="py-2 px-3 text-teal-700 font-semibold whitespace-nowrap">試算可／一部未取得</td>
                      <td className="py-2 px-3 text-slate-700 text-[11px] leading-snug">
                        平日13時台の採用165区画66,660人（洪水○9施設: 配分可能61,730人・分割不能4,930人/27区画7グループ・別集計外27区画）。秘匿個別値は逆算しない。
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">F-04 / F-05</td>
                      <td className="py-2 px-3 text-amber-700 font-semibold whitespace-nowrap">位置可／在庫未取得</td>
                      <td className="py-2 px-3 text-slate-700 text-[11px] leading-snug">
                        20施設の位置・指定・開設プラン（2026-11-26更新一致）・収容規模は表示可能。水・食料・毛布の施設別現物数量は0/20未確認。<strong>八王子市生活安全部防災課（042-620-7207）へ2026年12月16日送信済み・回答待ち</strong>（12月21日午後に大学メール確認予定）。備蓄日数は未計算。
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">F-06</td>
                      <td className="py-2 px-3 text-teal-700 font-semibold whitespace-nowrap">比較可／門未確定</td>
                      <td className="py-2 px-3 text-slate-700 text-[11px] leading-snug">
                        Googleマップ3施設9経路・第四小4/5/6分の境界試験。実災害時の門・受付位置（第一小・第四小・子安市民センター）は同照会で確認中・現地実測なし。
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 leading-relaxed">
                旧版の扱い：旧「収録データ一覧」「最初にお読みください」「192区画の取得状況」「コンプレノ確認結果」は追補参照として残存。<strong>旧出典表C10は個人用リンクのため一次出典には使用しません。</strong>市ハンドブックの防災倉庫備蓄一覧Excelは空欄の記録様式です。
              </div>
            </section>

            {/* Drive Catalog (89 rows) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      収録原本 Driveリンク一覧（全{T11_DATA.driveCatalog.length}件）
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      既存原本 78件 · 追加3 6件 · 旧版・追補参照 5件
                    </p>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    表示中 {filteredDriveCatalog.length}件
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(['all', '既存原本', '追加3', '旧版・追補参照'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setDriveFilter(cat)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          driveFilter === cat
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat === 'all' ? 'すべて' : cat}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={driveQuery}
                      onChange={(e) => setDriveQuery(e.target.value)}
                      placeholder="ファイル名・パスで検索"
                      className="pl-8 pr-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2 px-4">収録パス</th>
                      <th className="py-2 px-3 whitespace-nowrap">区分</th>
                      <th className="py-2 px-4 text-right whitespace-nowrap">リンク</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDriveCatalog.map((row) => (
                      <tr key={row.path} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-4 text-slate-800 break-all">{row.path}</td>
                        <td
                          className={`py-1.5 px-3 text-[11px] whitespace-nowrap font-medium ${
                            row.category === '旧版・追補参照'
                              ? 'text-amber-700'
                              : row.category === '追加3'
                                ? 'text-blue-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {row.category}
                        </td>
                        <td className="py-1.5 px-4 text-right whitespace-nowrap">
                          {row.url && (
                            <a
                              href={row.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                            >
                              <span>開く</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* GSI Terms of Use */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <h2 className="text-sm font-bold text-slate-900">
                  国土地理院 指定緊急避難場所・指定避難所データ ご利用上の注意
                </h2>
                <a
                  href="https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                >
                  <span>コンテンツ利用規約</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                <li>
                  本データは災害対策基本法第49条の4・第49条の7に基づき市町村が登録した情報です。最新でない場合や未掲載の場合があるため、最新かつ詳細の状況は必ず当該市町村にご確認ください。
                </li>
                <li>
                  「指定緊急避難場所」と「指定避難所」の違い、および指定緊急避難場所が災害種別ごとに指定されていることを理解した上でご利用ください。
                </li>
                <li>本データは随時更新されますので、利用される場合はご注意ください。</li>
                <li>
                  本データを用いた情報を第三者に提供する場合は、上記1〜3の注意事項が正確に伝わるよう十分にご留意ください。
                </li>
              </ol>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                <p>
                  ※指定緊急避難場所：災害の危険から命を守るために緊急的に避難する場所（土砂災害・洪水・津波・地震等の災害種別ごとに指定）。
                </p>
                <p>
                  ※指定避難所：災害が発生した場合に避難をしてきた被災者が一定期間滞在するための施設。
                </p>
              </div>
            </section>

            {/* Consolidated Citations (54 total incl. S1–S18) */}
            {groupedCitations.map(([groupName, rows]) => (
              <section
                key={groupName}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden"
              >
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold text-slate-900">{groupName}</h2>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    {rows.length}件
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((c, idx) => (
                        <tr key={`${c.id}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono-tabular font-semibold text-slate-500 whitespace-nowrap w-16">
                            {c.id}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 min-w-[180px]">
                            {c.source}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 text-[11px] leading-snug">
                            {c.section}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular text-[11px] text-slate-400 whitespace-nowrap">
                            {c.checkedDate}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            {c.url && (
                              <a
                                href={c.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                              >
                                <span>リンク</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

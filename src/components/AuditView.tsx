import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  AreaAssignmentResult,
  DisasterType,
  ShelterSimulationResult,
  SimulationSummary,
  TimeSlotId,
} from '../types/simulation';
import { DISASTER_INFO, TIME_SLOTS } from '../data/hachiojiData';
import { getOccupancyMeta } from '../utils/simulationEngine';

interface AuditViewProps {
  disaster: DisasterType;
  timeSlot: TimeSlotId;
  areaAssignments: AreaAssignmentResult[];
  shelterResults: ShelterSimulationResult[];
  summary: SimulationSummary;
  evacuationRate: number;
  onSelectShelterOnMap: (shelterId: string) => void;
}

export function AuditView({
  disaster,
  timeSlot,
  areaAssignments,
  shelterResults,
  summary,
  evacuationRate,
  onSelectShelterOnMap,
}: AuditViewProps) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'areas' | 'shelters'>('areas');

  const activeTimeSlot = TIME_SLOTS.find((t) => t.id === timeSlot);
  const disasterMeta = DISASTER_INFO[disaster];

  const filteredAreas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return areaAssignments;
    return areaAssignments.filter(
      (a) =>
        a.areaName.toLowerCase().includes(q) ||
        (a.assignedShelterName ?? '').toLowerCase().includes(q)
    );
  }, [areaAssignments, query]);

  const filteredShelters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return shelterResults;
    return shelterResults.filter(
      (r) =>
        r.shelter.name.toLowerCase().includes(q) ||
        r.shelter.address.toLowerCase().includes(q)
    );
  }, [shelterResults, query]);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span>{disasterMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTimeSlot?.label}（{activeTimeSlot?.range}）</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
              推計ロジック検算・一覧テーブル
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              計算式：<span className="font-mono-tabular font-semibold text-slate-800">推計避難者数 ＝ ROUND(滞留人口 × {(evacuationRate * 100).toFixed(0)}%)</span> ／ 各エリア中心から最寄りの開設可能避難所へ割り当て
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setActiveTab('areas')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'areas'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              エリア別推計（13地区）
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shelters')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'shelters'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              避難所別集計（14施設）
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="エリア名または避難所名で絞り込み"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
            />
          </div>
          <div className="text-xs text-slate-500 font-mono-tabular shrink-0">
            総滞留人口 {summary.totalStayPopulation.toLocaleString()}人 → 総推計避難者 {summary.totalEstimatedEvacuees.toLocaleString()}人
          </div>
        </div>

        {activeTab === 'areas' ? (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">エリア名</th>
                    <th className="py-2.5 px-4 text-right">滞留人口（平日）</th>
                    <th className="py-2.5 px-4 text-right">避難率</th>
                    <th className="py-2.5 px-4 text-right">推計避難者数</th>
                    <th className="py-2.5 px-4">割り当て避難所（最寄り）</th>
                    <th className="py-2.5 px-4 text-right">中心間距離</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredAreas.map((area) => (
                    <tr key={area.areaId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {area.areaName}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                        {area.stayPopulation.toLocaleString()}人
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-500">
                        {(area.evacuationRate * 100).toFixed(0)}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                        {area.estimatedEvacuees.toLocaleString()}人
                      </td>
                      <td className="py-2.5 px-4">
                        {area.assignedShelterId ? (
                          <button
                            type="button"
                            onClick={() => onSelectShelterOnMap(area.assignedShelterId!)}
                            className="text-blue-700 hover:underline font-medium cursor-pointer text-left"
                          >
                            {area.assignedShelterName}
                          </button>
                        ) : (
                          <span className="text-slate-400">なし</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-600">
                        {area.distanceMeters !== null ? `${area.distanceMeters}m` : '—'}
                      </td>
                    </tr>
                  ))}
                  {filteredAreas.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        該当するエリアがありません
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50 text-xs font-bold text-slate-900">
                    <td className="py-2.5 px-4">合計（表示対象）</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {filteredAreas
                        .reduce((s, a) => s + a.stayPopulation, 0)
                        .toLocaleString()}
                      人
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">—</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">
                      {filteredAreas
                        .reduce((s, a) => s + a.estimatedEvacuees, 0)
                        .toLocaleString()}
                      人
                    </td>
                    <td colSpan={2} className="py-2.5 px-4 text-slate-500 font-normal">
                      手計算の検算用（ROUND合計）
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">避難所名</th>
                    <th className="py-2.5 px-4">判定区分</th>
                    <th className="py-2.5 px-4 text-right">推定避難者数</th>
                    <th className="py-2.5 px-4 text-right">収容人数</th>
                    <th className="py-2.5 px-4 text-right">充足率</th>
                    <th className="py-2.5 px-4 text-right">備蓄持ち日数</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredShelters.map((res) => {
                    const meta = getOccupancyMeta(res.occupancyLevel);
                    return (
                      <tr key={res.shelter.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => onSelectShelterOnMap(res.shelter.id)}
                            className="font-semibold text-slate-900 hover:text-blue-700 hover:underline cursor-pointer text-left"
                          >
                            {res.shelter.name}
                          </button>
                          <div className="text-[11px] text-slate-500">
                            {res.shelter.address}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 font-semibold">
                          <span className={meta.textClass}>{meta.shortLabel}</span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-900 font-semibold">
                          {res.isExcludedByFlood
                            ? '—'
                            : `${res.estimatedEvacuees.toLocaleString()}人`}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                          {res.shelter.capacity.toLocaleString()}人
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono-tabular font-bold ${meta.textClass}`}
                        >
                          {res.occupancyRate !== null
                            ? `${res.occupancyRate.toFixed(1)}%`
                            : '対象外'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                          {res.stockpileStatusText}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

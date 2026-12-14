import { ExternalLink, MapPin, ShieldAlert, X } from 'lucide-react';
import { ShelterSimulationResult } from '../types/simulation';
import { getOccupancyMeta } from '../utils/simulationEngine';

interface ShelterDetailPanelProps {
  result: ShelterSimulationResult;
  currentLocation: { lat: number; lng: number };
  onClose: () => void;
}

export function ShelterDetailPanel({
  result,
  currentLocation,
  onClose,
}: ShelterDetailPanelProps) {
  const { shelter } = result;
  const meta = getOccupancyMeta(result.occupancyLevel);

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${shelter.lat},${shelter.lng}&travelmode=walking`;

  const formatMetricOrUnknown = (val: number | null, unit: string) => {
    if (val === null) return '不明';
    return `${val.toLocaleString()}${unit}`;
  };

  return (
    <div className="bg-white border-t border-slate-200 flex flex-col">
      <div className="px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span>{shelter.category}</span>
            <span aria-hidden="true">·</span>
            <span>{shelter.elevationNote}</span>
          </div>
          <h3 className="text-base font-bold text-slate-900 mt-0.5 truncate">
            {shelter.name}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{shelter.address}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="避難所詳細を閉じる"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Status Indicator (Color + Explicit Text Label) */}
        <div
          className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between ${meta.badgeClass}`}
        >
          <span>判定区分：{meta.label}</span>
          {!result.isExcludedByFlood && result.occupancyRate !== null && (
            <span className="font-mono-tabular text-sm">
              {result.occupancyRate.toFixed(1)}%
            </span>
          )}
        </div>

        {result.isExcludedByFlood ? (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-slate-600 shrink-0" />
              <span>洪水シナリオのため候補から除外されています</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              {shelter.floodRiskNote}。この避難所周辺エリアの避難者は、最寄りの浸水想定区域外の避難所へ自動的に振り分けられています。
            </p>
          </div>
        ) : (
          <>
            {/* F-05 4 Core Metrics: 推定避難者数・収容人数・充足率・持ち日数 */}
            <div className="grid grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">推定避難者数</div>
                <div className="text-lg font-bold text-slate-900 font-mono-tabular mt-0.5">
                  {result.estimatedEvacuees.toLocaleString()}
                  <span className="text-xs font-normal text-slate-500 ml-1">人</span>
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">収容人数</div>
                <div className="text-lg font-bold text-slate-900 font-mono-tabular mt-0.5">
                  {shelter.capacity.toLocaleString()}
                  <span className="text-xs font-normal text-slate-500 ml-1">人</span>
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">充足率</div>
                <div className={`text-lg font-bold font-mono-tabular mt-0.5 ${meta.textClass}`}>
                  {result.occupancyRate !== null
                    ? `${result.occupancyRate.toFixed(1)}%`
                    : '不明'}
                </div>
              </div>
              <div className="bg-white p-3">
                <div className="text-[11px] text-slate-500">備蓄の持ち日数</div>
                <div
                  className={`text-lg font-bold font-mono-tabular mt-0.5 ${
                    result.stockpileDays === null
                      ? 'text-slate-500'
                      : result.stockpileDays < 2
                      ? 'text-red-700'
                      : 'text-slate-900'
                  }`}
                >
                  {result.stockpileStatusText}
                </div>
              </div>
            </div>

            {/* Stockpile Breakdown (supports "不明" gracefully) */}
            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-semibold text-slate-800 mb-2">
                備蓄推計内訳
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-50 rounded-md px-2.5 py-2 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">飲料水</div>
                  <div className="font-semibold text-slate-900 font-mono-tabular mt-0.5">
                    {formatMetricOrUnknown(shelter.stockpile.waterLiters, ' L')}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-md px-2.5 py-2 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">非常食</div>
                  <div
                    className={`font-semibold font-mono-tabular mt-0.5 ${
                      shelter.stockpile.foodMeals === null
                        ? 'text-slate-500'
                        : 'text-slate-900'
                    }`}
                  >
                    {formatMetricOrUnknown(shelter.stockpile.foodMeals, ' 食')}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-md px-2.5 py-2 border border-slate-200/70">
                  <div className="text-[11px] text-slate-500">毛布</div>
                  <div className="font-semibold text-slate-900 font-mono-tabular mt-0.5">
                    {formatMetricOrUnknown(shelter.stockpile.blankets, ' 枚')}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                {shelter.stockpile.allocationNote}
              </p>
            </div>

            {/* Assigned Areas */}
            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-semibold text-slate-800 mb-1.5">
                割り当てエリア（{result.assignedAreas.length}件）
              </div>
              {result.assignedAreas.length === 0 ? (
                <p className="text-xs text-slate-500">
                  この避難所が最寄りとなる割り当てエリアはありません（周辺エリアの受け皿・推薦候補として待機中）。
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {result.assignedAreas.map((area) => (
                    <li
                      key={area.areaId}
                      className="px-3 py-2 bg-white flex items-center justify-between text-xs gap-2"
                    >
                      <span className="text-slate-700 truncate">{area.areaName}</span>
                      <span className="font-mono-tabular font-semibold text-slate-900 shrink-0">
                        {area.estimatedEvacuees.toLocaleString()}人
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        {/* Flood & Google Maps Link */}
        <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500 truncate">
            {shelter.floodRiskNote}
          </span>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <span>Google マップで経路</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}

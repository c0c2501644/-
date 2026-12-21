import { ExternalLink, MapPin, X } from 'lucide-react';
import { ShelterSimulationResult } from '../types/simulation';
import {
  getOccupancyMeta,
  getOpeningStatusBadge,
} from '../utils/simulationEngine';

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
  const { shelter, selectedEventRecord } = result;
  const meta = getOccupancyMeta(result.occupancyLevel);
  const openBadge = getOpeningStatusBadge(selectedEventRecord?.status);

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${shelter.lat},${shelter.lng}&travelmode=walking`;

  return (
    <div className="bg-white border-t border-slate-200 flex flex-col">
      <div className="px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 font-mono-tabular">
            <span>No.{shelter.displayNo}</span>
            <span aria-hidden="true">·</span>
            <span>{shelter.commonId}</span>
            <span aria-hidden="true">·</span>
            <span>駅直線 {Math.round(shelter.stationDistanceM)}m</span>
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
        {/* Simulation Status */}
        <div
          className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between ${meta.badgeClass}`}
        >
          <span>比較条件判定：{meta.label}</span>
          {result.isCandidateInMode && result.occupancyRate !== null && (
            <span className="font-mono-tabular text-sm">
              {result.occupancyRate.toFixed(1)}%
            </span>
          )}
        </div>

        {/* 4 Core Metrics */}
        <div className="grid grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
          <div className="bg-white p-3">
            <div className="text-[11px] text-slate-500">RESAS配分滞留(13時)</div>
            <div className="text-base font-bold text-slate-900 font-mono-tabular mt-0.5">
              {result.isCandidateInMode
                ? `${result.allocatableStayPop.toLocaleString()}人`
                : '候補外'}
            </div>
            {result.isCandidateInMode && (
              <div className="text-[10px] text-slate-500 font-mono-tabular">
                {result.assignedMeshCount}区画 / 未配分関連 {result.unallocatedGroupCount}組
              </div>
            )}
          </div>
          <div className="bg-white p-3">
            <div className="text-[11px] text-slate-500">公表最大収容人数</div>
            <div className="text-base font-bold text-slate-900 font-mono-tabular mt-0.5">
              {shelter.capacity.toLocaleString()}
              <span className="text-xs font-normal text-slate-500 ml-0.5">人</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono-tabular">
              2019台風19号最大: {shelter.typhoon2019MaxPeople !== null ? `${shelter.typhoon2019MaxPeople}人` : '記載なし'}
            </div>
          </div>
          <div className="bg-white p-3">
            <div className="text-[11px] text-slate-500">試算避難者数（仮定率）</div>
            <div className="text-base font-bold text-slate-900 font-mono-tabular mt-0.5">
              {result.isCandidateInMode
                ? `${result.estimatedEvacuees.toLocaleString()}人`
                : '—'}
            </div>
          </div>
          <div className="bg-white p-3">
            <div className="text-[11px] text-slate-500">施設別 実備蓄数量</div>
            <div className="text-base font-bold text-slate-500 font-mono-tabular mt-0.5">
              未確認
            </div>
            <div className="text-[10px] text-slate-400">在庫ゼロではありません</div>
          </div>
        </div>

        {/* Distinct Attributes: Hazard vs Designation vs History */}
        <div className="border-t border-slate-100 pt-3 space-y-2">
          <div className="text-xs font-semibold text-slate-800">
            浸水想定・指定区分（それぞれ別項目）
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <div className="flex justify-between gap-2 border-b border-slate-100 pb-1">
              <dt className="text-slate-500">市洪水内水記号</dt>
              <dd className="font-semibold text-slate-900">{shelter.cityFloodSymbol}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-100 pb-1">
              <dt className="text-slate-500">国交省河川代表点</dt>
              <dd className="font-semibold text-slate-900 truncate">
                {shelter.nationalRiverFlood || '未確認'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-100 pb-1">
              <dt className="text-slate-500">市土砂記号</dt>
              <dd className="font-semibold text-slate-900">{shelter.cityLandslideSymbol}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-100 pb-1">
              <dt className="text-slate-500">一時屋内プラン</dt>
              <dd className="font-semibold text-slate-900 font-mono-tabular">
                P1:{shelter.windFloodPlan1 ? '○' : '×'} / P2:{shelter.windFloodPlan2 ? '○' : '×'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-100 pb-1">
              <dt className="text-slate-500">通常屋内面積</dt>
              <dd className="font-mono-tabular text-slate-900">
                {shelter.normalAreaM2 !== null ? `${shelter.normalAreaM2}㎡` : '未確認'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-100 pb-1">
              <dt className="text-slate-500">最大屋内面積</dt>
              <dd className="font-mono-tabular text-slate-900">
                {shelter.maxAreaM2 !== null ? `${shelter.maxAreaM2}㎡` : '未確認'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Selected Historical Event Record */}
        {selectedEventRecord && (
          <div className="border-t border-slate-100 pt-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                事例実績：{selectedEventRecord.eventName}
              </span>
              <span className={`text-[11px] ${openBadge.className}`}>
                {openBadge.shortLabel}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200/80 rounded-md p-2.5 text-[11px] text-slate-700 space-y-1">
              <div>
                判定: <span className="font-semibold">{selectedEventRecord.status}</span>
              </div>
              {(selectedEventRecord.openTime || selectedEventRecord.closeTime) && (
                <div className="font-mono-tabular text-slate-600">
                  開設: {selectedEventRecord.openTime || '時刻不明'} / 閉鎖:{' '}
                  {selectedEventRecord.closeTime || '未確認'}
                </div>
              )}
              {selectedEventRecord.evacuees !== null && (
                <div className="font-mono-tabular text-slate-900 font-semibold">
                  報告人数: {selectedEventRecord.evacuees}人
                  {selectedEventRecord.households !== null
                    ? `（${selectedEventRecord.households}世帯）`
                    : ''}
                  {selectedEventRecord.countTiming && (
                    <span className="font-normal text-slate-500 ml-1">
                      · {selectedEventRecord.countTiming}
                    </span>
                  )}
                </div>
              )}
              {selectedEventRecord.note && (
                <div className="text-slate-500 leading-relaxed">
                  {selectedEventRecord.note}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Equipment & Warehouse */}
        <div className="border-t border-slate-100 pt-3 space-y-2">
          <div className="text-xs font-semibold text-slate-800">
            設備・防災倉庫（実備蓄数量とは別項目）
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
              <div className="text-slate-500">防災倉庫（No.{shelter.warehouse.no || '—'}）</div>
              <div className="font-semibold text-slate-900 font-mono-tabular mt-0.5">
                {shelter.warehouse.floorAreaM2 !== null
                  ? `${shelter.warehouse.floorAreaM2}㎡`
                  : '未確認'}
                {shelter.warehouse.locationNote
                  ? ` · ${shelter.warehouse.locationNote}`
                  : ''}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                水・食料・毛布数量は未確認
              </div>
            </div>
            <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
              <div className="text-slate-500">炊き出し設備</div>
              <div className="font-semibold text-slate-900 mt-0.5 font-mono-tabular">
                {shelter.cooking.mealsPerBatch !== null
                  ? `1回 ${shelter.cooking.mealsPerBatch.toLocaleString()}食 (${shelter.cooking.heatSource})`
                  : shelter.cooking.status || '未確認'}
              </div>
            </div>
            <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
              <div className="text-slate-500">災害用トイレ</div>
              <div className="font-semibold text-slate-900 mt-0.5 font-mono-tabular">
                {shelter.disasterToilet.status === '掲載あり'
                  ? `${shelter.disasterToilet.type || ''} 仮設${shelter.disasterToilet.tempUnits ?? '—'} / マンホール${shelter.disasterToilet.manholePorts ?? '—'}`
                  : shelter.disasterToilet.status || '掲載確認できず'}
              </div>
            </div>
            <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
              <div className="text-slate-500">太陽光・蓄電池</div>
              <div className="font-semibold text-slate-900 mt-0.5 font-mono-tabular">
                {shelter.solarRecords.length > 0
                  ? `${shelter.solarRecords[0].solarKw ?? '—'}kW / ${shelter.solarRecords[0].batteryKwh ?? '—'}kWh${shelter.solarRecords.length > 1 ? ` (他${shelter.solarRecords.length - 1}行)` : ''}`
                  : '未確認'}
              </div>
            </div>
          </div>
        </div>

        {/* Entrance & Wheelchair Toilet if verified (3 major facilities + 5 WC facilities) */}
        {(shelter.entranceInfo || shelter.wheelchairToilets.length > 0) && (
          <div className="border-t border-slate-100 pt-3 space-y-1.5 text-[11px]">
            <div className="text-xs font-semibold text-slate-800">
              入口候補・バリアフリー確認（平常時資料）
            </div>
            {shelter.entranceInfo && (
              <div className="text-slate-600 leading-relaxed space-y-1">
                <div>
                  公道終点（対象 {shelter.entranceInfo.targetRoutes}）: {shelter.entranceInfo.roadEndpointDesc}
                </div>
                <div>
                  災害時の開放門・正式受付・段差なし経路: <strong className="text-slate-900">未確認</strong>
                </div>
                <div className="text-slate-500">
                  平常時参考: {shelter.entranceInfo.normalEntranceNote}
                </div>
              </div>
            )}
            {shelter.wheelchairToilets.length > 0 && (
              <div className="pt-1 text-slate-700">
                車いす対応トイレ照合: <strong className="font-mono-tabular">{shelter.wheelchairToilets.length}件</strong>
                （150cm転回: {shelter.wheelchairToiletSummary.turn150cmFloors || '未確認'} / 介助ベッド: {shelter.wheelchairToiletSummary.careBedFloors || '未確認'}）
              </div>
            )}
          </div>
        )}

        <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
          <a
            href={shelter.sourceUrl || googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
          >
            <span>市公表原典</span>
            <ExternalLink className="w-3 h-3" />
          </a>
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

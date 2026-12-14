import { ArrowRight, Crosshair, ExternalLink, MapPin, Navigation } from 'lucide-react';
import {
  DisasterType,
  PresetLocation,
  RecommendedShelter,
  TimeSlotId,
} from '../types/simulation';
import { DISASTER_INFO, PRESET_LOCATIONS, TIME_SLOTS } from '../data/hachiojiData';

interface RecommendationViewProps {
  disaster: DisasterType;
  timeSlot: TimeSlotId;
  currentLocation: { id?: string; name: string; lat: number; lng: number };
  onSelectPresetLocation: (preset: PresetLocation) => void;
  onStartPickOnMap: () => void;
  recommended: RecommendedShelter[];
  nearestAlternative: RecommendedShelter | null;
  onInspectOnMap: (shelterId: string) => void;
}

export function RecommendationView({
  disaster,
  timeSlot,
  currentLocation,
  onSelectPresetLocation,
  onStartPickOnMap,
  recommended,
  nearestAlternative,
  onInspectOnMap,
}: RecommendationViewProps) {
  const activeTimeSlot = TIME_SLOTS.find((t) => t.id === timeSlot);
  const disasterMeta = DISASTER_INFO[disaster];

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Header section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span>{disasterMeta.shortLabel}シナリオ</span>
              <span aria-hidden="true">·</span>
              <span>{activeTimeSlot?.label}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTimeSlot?.range}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
              余力のある避難所の推薦（最大3件）
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              充足率80%未満かつ現在地から徒歩5分以内（推計徒歩距離400m以内）の条件を満たす開設可能避難所を、近い順に最大3件提示します。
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

        {/* Current Location Selector */}
        <section aria-labelledby="origin-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 id="origin-heading" className="text-sm font-semibold text-slate-900">
              現在の出発地点
            </h2>
            <div className="text-xs text-slate-600 flex items-center gap-1.5 font-mono-tabular">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{currentLocation.name}</span>
              <span className="text-slate-400">
                ({currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PRESET_LOCATIONS.map((preset) => {
              const isSelected = currentLocation.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPresetLocation(preset)}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white border-blue-600 ring-1 ring-blue-600'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {preset.name}
                    </span>
                    {isSelected && (
                      <span className="text-[11px] font-semibold text-blue-700 shrink-0">
                        選択中
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recommended Shelters List (Max 3) */}
        <section aria-labelledby="rec-results-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="rec-results-heading" className="text-sm font-semibold text-slate-900">
              推薦候補（条件：充足率 80%未満 · 徒歩 5分以内{disaster === 'flood' ? ' · 浸水区域外' : ''}）
            </h2>
            <span className="text-xs text-slate-500 font-mono-tabular">
              該当 {recommended.length} 件 / 最大 3 件
            </span>
          </div>

          {recommended.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  徒歩5分以内に充足率80%未満の避難所が見つかりませんでした
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {disaster === 'flood'
                    ? '現在地周辺の近い避難所が洪水浸水想定区域に該当して除外されているか、混雑率が80%以上となっています。'
                    : '現在地周辺の近い避難所はすでに混雑（80%以上）しています。無駄足を防ぐため、少し離れた余力ある避難所をご確認ください。'}
                </p>
              </div>

              {nearestAlternative && (
                <div className="border-t border-slate-200 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      最寄りの余力あり（80%未満）代替候補
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {nearestAlternative.shelterResult.shelter.name}
                    </div>
                    <div className="text-xs text-slate-600 font-mono-tabular mt-1 flex flex-wrap items-center gap-2">
                      <span>徒歩約 {nearestAlternative.walkingMinutes}分（{nearestAlternative.walkingDistanceMeters}m）</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-semibold">
                        充足率 {nearestAlternative.shelterResult.occupancyRate?.toFixed(1)}%
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        備蓄 {nearestAlternative.shelterResult.stockpileStatusText}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectOnMap(nearestAlternative.shelterResult.shelter.id)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>地図でルート確認</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 overflow-hidden">
              {recommended.map((item, idx) => {
                const { shelterResult, walkingDistanceMeters, walkingMinutes } = item;
                const { shelter } = shelterResult;
                const gmapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${shelter.lat},${shelter.lng}&travelmode=walking`;

                return (
                  <div
                    key={shelter.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular font-semibold text-slate-900">
                          第{idx + 1}候補
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{shelter.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{shelter.address}</span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {shelter.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-900 font-semibold font-mono-tabular">
                          <Navigation className="w-3.5 h-3.5 text-blue-600" />
                          <span>徒歩約 {walkingMinutes}分（{walkingDistanceMeters}m）</span>
                        </div>
                        <div className="font-mono-tabular text-emerald-700 font-semibold">
                          充足率 {shelterResult.occupancyRate?.toFixed(1)}%（余力あり）
                        </div>
                        <div className="font-mono-tabular text-slate-600">
                          残り受入目安 {shelterResult.remainingCapacity?.toLocaleString()}人
                        </div>
                        <div className="font-mono-tabular text-slate-600">
                          備蓄持ち日数 {shelterResult.stockpileStatusText}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectOnMap(shelter.id)}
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

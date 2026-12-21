import { ChevronLeft, ExternalLink, Footprints, MapPin } from 'lucide-react';
import {
  RecommendedShelter,
  ShelterSimulationResult,
  SimulationParameters,
} from '../types/simulation';
import {
  CROWD_META,
  getCrowdLevel,
  googleMapsWalkingUrl,
  walkingMinutesTo,
} from '../utils/displayLabels';

type LatLng = { lat: number; lng: number; isDeviceLocation?: boolean };

export function CrowdBadge({ result }: { result: ShelterSimulationResult }) {
  const meta = CROWD_META[getCrowdLevel(result)];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-bold ${meta.badgeClass}`}>
      {meta.label}
    </span>
  );
}

function RouteButton({ from, to }: { from: LatLng; to: LatLng }) {
  return (
    <a
      href={googleMapsWalkingUrl(from, to)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center gap-1.5 min-h-12 px-4 rounded-xl bg-blue-600 text-white font-bold active:bg-blue-700"
    >
      経路を見る
      <ExternalLink className="w-4 h-4" aria-hidden="true" />
    </a>
  );
}

/* ---------- 推薦の一覧 ---------- */

interface ResultsPanelProps {
  origin: LatLng;
  recommended: RecommendedShelter[];
  nearestAlternative: RecommendedShelter | null;
  onSelect: (commonId: string) => void;
}

export function ResultsPanel({ origin, recommended, nearestAlternative, onSelect }: ResultsPanelProps) {
  if (recommended.length === 0) {
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-amber-50 p-3 text-base font-semibold text-amber-900">
          歩いて5分以内に、空いている避難所はありません。
        </p>
        {nearestAlternative ? (
          <>
            <p className="text-sm text-slate-600">いちばん近い、空いている避難所:</p>
            <ShelterCard entry={nearestAlternative} origin={origin} onSelect={onSelect} />
          </>
        ) : (
          <p className="text-sm text-slate-600">
            この災害で空いている避難所が見つかりません。地図で混み具合を確認し、市の情報を確認してください。
          </p>
        )}
      </div>
    );
  }
  return (
    <ol className="space-y-3">
      {recommended.map((entry, i) => (
        <li key={entry.shelterResult.shelter.commonId}>
          <ShelterCard entry={entry} origin={origin} onSelect={onSelect} rank={i + 1} />
        </li>
      ))}
    </ol>
  );
}

function ShelterCard({
  entry,
  origin,
  onSelect,
  rank,
}: {
  entry: RecommendedShelter;
  origin: LatLng;
  onSelect: (commonId: string) => void;
  rank?: number;
}) {
  const { shelter } = entry.shelterResult;
  const minutes = entry.gmapTestMatch?.displayMinutes ?? entry.walkingMinutes;
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <button
        type="button"
        onClick={() => onSelect(shelter.commonId)}
        className="w-full text-left"
      >
        <div className="flex items-center gap-2">
          {rank !== undefined && (
            <span className="shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center">
              {rank}
            </span>
          )}
          <span className="text-lg font-bold">{shelter.name}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-base font-semibold">
            <Footprints className="w-4 h-4" aria-hidden="true" />
            徒歩 約{minutes}分
          </span>
          <CrowdBadge result={entry.shelterResult} />
        </div>
      </button>
      <div className="mt-3 flex gap-2">
        <RouteButton from={origin} to={shelter} />
        <button
          type="button"
          onClick={() => onSelect(shelter.commonId)}
          className="min-h-12 px-4 rounded-xl border border-slate-300 font-semibold"
        >
          くわしく
        </button>
      </div>
    </div>
  );
}

/* ---------- 避難所の詳細 ---------- */

interface DetailPanelProps {
  result: ShelterSimulationResult;
  origin: LatLng | null;
  params: SimulationParameters;
  onBack: () => void;
}

export function DetailPanel({ result, origin, params, onBack }: DetailPanelProps) {
  const { shelter } = result;
  const level = getCrowdLevel(result);
  const minutes = origin ? walkingMinutesTo(origin, result, params) : null;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 min-h-11 text-blue-700 font-semibold"
      >
        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        候補にもどる
      </button>
      <h2 className="text-xl font-bold">{shelter.name}</h2>
      <p className="text-sm text-slate-600">{shelter.address}</p>
      <div className="flex items-center gap-3">
        {minutes !== null && (
          <span className="inline-flex items-center gap-1 text-base font-semibold">
            <Footprints className="w-4 h-4" aria-hidden="true" />
            徒歩 約{minutes}分
          </span>
        )}
        <CrowdBadge result={result} />
      </div>
      {level === 'excluded' && (
        <p className="rounded-xl bg-slate-100 p-3 text-sm">
          選んだ災害では、市の資料で避難先にならない可能性がある避難所です。
        </p>
      )}
      {origin && <RouteButton from={origin} to={shelter} />}

      <details className="rounded-xl border border-slate-200"
      >
        <summary className="min-h-12 px-3 flex items-center font-semibold cursor-pointer">
          くわしく見る(推計の数字)
        </summary>
        <dl className="px-3 pb-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-slate-500">推定避難者数</dt>
          <dd>{result.isCandidateInMode ? `${result.estimatedEvacuees.toLocaleString()}人` : '—'}</dd>
          <dt className="text-slate-500">収容人数</dt>
          <dd>{shelter.capacity > 0 ? `${shelter.capacity.toLocaleString()}人` : '不明'}</dd>
          <dt className="text-slate-500">充足率</dt>
          <dd>{result.occupancyRate !== null ? `${result.occupancyRate}%` : '不明'}</dd>
          <dt className="text-slate-500">備蓄の持ち日数</dt>
          <dd>不明(施設ごとの備蓄は市に確認中)</dd>
        </dl>
        <p className="px-3 pb-3 text-xs text-slate-500">
          人流データ(標本調査)にもとづく推計で、傾向を見るためのものです。
        </p>
      </details>
    </div>
  );
}

/* ---------- 場所の決め方 ---------- */

export interface PlacePreset {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

interface LocationChooserProps {
  reason: 'denied' | 'outside' | 'unavailable' | 'change';
  presets: PlacePreset[];
  onPickOnMap: () => void;
  onPreset: (p: PlacePreset) => void;
  onRetryGps: () => void;
}

const REASON_TEXT: Record<LocationChooserProps['reason'], string> = {
  denied: '現在地を使えませんでした。場所を選んでください。',
  outside: '現在地が八王子駅の周辺から離れています。場所を選んでください。',
  unavailable: '現在地を取得できませんでした。場所を選んでください。',
  change: 'どこから探しますか?',
};

export function LocationChooser({ reason, presets, onPickOnMap, onPreset, onRetryGps }: LocationChooserProps) {
  return (
    <div className="space-y-3">
      <p className="text-base font-semibold">{REASON_TEXT[reason]}</p>
      <button
        type="button"
        onClick={onPickOnMap}
        className="w-full min-h-12 rounded-xl bg-blue-600 text-white font-bold inline-flex items-center justify-center gap-2"
      >
        <MapPin className="w-5 h-5" aria-hidden="true" />
        地図で場所を決める
      </button>
      <p className="text-sm text-slate-600 pt-1">近くの場所から選ぶ</p>
      <ul className="space-y-2">
        {presets.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPreset(p)}
              className="w-full min-h-12 px-3 rounded-xl border border-slate-300 text-left font-semibold"
            >
              {p.name}
            </button>
          </li>
        ))}
      </ul>
      {reason !== 'outside' && (
        <button type="button" onClick={onRetryGps} className="min-h-11 text-blue-700 font-semibold">
          もう一度、現在地を使う
        </button>
      )}
    </div>
  );
}

export function PickingPanel({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="space-y-3">
      <p className="text-base font-semibold">地図を動かして、ピンをいる場所に合わせてください。</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onConfirm}
          className="flex-1 min-h-12 rounded-xl bg-blue-600 text-white font-bold"
        >
          ここにする
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-12 px-4 rounded-xl border border-slate-300 font-semibold"
        >
          やめる
        </button>
      </div>
    </div>
  );
}

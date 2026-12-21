import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed, Menu } from 'lucide-react';
import {
  DEFAULT_SIMULATION_PARAMS,
  HACHIOJI_STATION_CENTER,
  PRESET_LOCATIONS,
  T11_DATA,
} from './data/hachiojiData';
import { ScenarioConditionKey } from './types/simulation';
import {
  calculateHaversineMeters,
  getRecommendedShelters,
  runT11Simulation,
} from './utils/simulationEngine';
import { DisasterType } from './utils/displayLabels';
import { ShelterMap, ShelterMapHandle } from './components/ShelterMap';
import {
  BottomSheet,
  SheetSnap,
  sheetInset,
  useViewportHeight,
} from './components/BottomSheet';
import {
  DetailPanel,
  LocationChooser,
  PickingPanel,
  PlacePreset,
  ResultsPanel,
} from './components/SheetPanels';
import { MenuDrawer } from './components/MenuDrawer';

/** 一般の画面の「地震」「大雨・洪水」と、データの比較条件の対応 */
const DISASTER_CONDITION: Record<DisasterType, ScenarioConditionKey> = {
  earthquake: '基準_指定20施設',
  flood: '洪水○_指定避難所',
};

function disasterOf(key: ScenarioConditionKey): DisasterType {
  return key === '基準_指定20施設' ? 'earthquake' : 'flood';
}

/** 一般の利用者に見せる「近くの場所」。検証用の地点は出さない */
const PLACE_PRESETS: PlacePreset[] = (
  [
    ['loc-jr-north-deck', 'JR八王子駅 北口'],
    ['loc-jr-south-cross', 'JR八王子駅 南口'],
    ['loc-yokoyama-po', '横山町郵便局の前'],
    ['loc-koyasu-park', '子安公園通り'],
  ] as const
).flatMap(([id, name]) => {
  const p = PRESET_LOCATIONS.find((x) => x.id === id);
  return p ? [{ id, name, lat: p.lat, lng: p.lng }] : [];
});

/** 対象エリア: 駅から最も遠い避難所までの距離 + 1km */
const AREA_RADIUS_M =
  Math.max(
    ...T11_DATA.shelters.map((s) =>
      calculateHaversineMeters(HACHIOJI_STATION_CENTER.lat, HACHIOJI_STATION_CENTER.lng, s.lat, s.lng)
    )
  ) + 1000;

type Origin = { lat: number; lng: number; label: string; isDeviceLocation?: boolean };
type Mode =
  | { kind: 'locating' }
  | { kind: 'choose'; reason: 'denied' | 'outside' | 'unavailable' | 'change' }
  | { kind: 'picking' }
  | { kind: 'results' }
  | { kind: 'detail'; shelterId: string };

export default function App() {
  const params = DEFAULT_SIMULATION_PARAMS;
  const [conditionKey, setConditionKey] = useState<ScenarioConditionKey>(DISASTER_CONDITION.earthquake);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: 'locating' });
  const [snap, setSnap] = useState<SheetSnap>('half');
  const [menuOpen, setMenuOpen] = useState(false);
  const mapRef = useRef<ShelterMapHandle>(null);
  const vh = useViewportHeight();

  const { shelterResults } = useMemo(
    () => runT11Simulation(conditionKey, '', params),
    [conditionKey, params]
  );

  const { recommended, nearestAlternative } = useMemo(
    () =>
      origin
        ? getRecommendedShelters(origin.lat, origin.lng, shelterResults, params, 5, 3)
        : { recommended: [], nearestAlternative: null },
    [origin, shelterResults, params]
  );

  const recommendedIds = useMemo(
    () => recommended.map((r) => r.shelterResult.shelter.commonId),
    [recommended]
  );

  const focusOn = useCallback(
    (lat: number, lng: number, nextSnap: SheetSnap, zoom?: number) => {
      mapRef.current?.focus(lat, lng, zoom, sheetInset(nextSnap, vh));
    },
    [vh]
  );

  const applyOrigin = useCallback(
    (o: Origin) => {
      setOrigin(o);
      setMode({ kind: 'results' });
      setSnap('half');
      focusOn(o.lat, o.lng, 'half', 16);
    },
    [focusOn]
  );

  const requestGps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setMode({ kind: 'choose', reason: 'unavailable' });
      return;
    }
    setMode({ kind: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const d = calculateHaversineMeters(HACHIOJI_STATION_CENTER.lat, HACHIOJI_STATION_CENTER.lng, lat, lng);
        if (d > AREA_RADIUS_M) {
          setMode({ kind: 'choose', reason: 'outside' });
          return;
        }
        applyOrigin({ lat, lng, label: '現在地', isDeviceLocation: true });
      },
      (err) => {
        setMode({
          kind: 'choose',
          reason: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, [applyOrigin]);

  // 起動したらすぐ現在地を求める(画面の回転などで再実行しないよう、最初の1回だけ)
  const requestGpsRef = useRef(requestGps);
  requestGpsRef.current = requestGps;
  useEffect(() => {
    requestGpsRef.current();
  }, []);

  /**
   * 現在地ボタン: Google マップと同じく、今の画面はそのままで地図を現在地に戻す。
   * 現在地をまだ使っていない場合だけ、最初と同じ流れ(許可を求める)にする。
   */
  const locateMe = () => {
    if (!origin?.isDeviceLocation) {
      requestGps();
      return;
    }
    focusOn(origin.lat, origin.lng, snap);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setOrigin({ lat, lng, label: '現在地', isDeviceLocation: true });
        focusOn(lat, lng, snap);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
    );
  };

  const selectShelter = (commonId: string) => {
    const r = shelterResults.find((x) => x.shelter.commonId === commonId);
    if (!r) return;
    setMode({ kind: 'detail', shelterId: commonId });
    const next: SheetSnap = snap === 'min' ? 'half' : snap;
    setSnap(next);
    focusOn(r.shelter.lat, r.shelter.lng, next);
  };

  const startPicking = () => {
    setMode({ kind: 'picking' });
    setSnap('min');
  };

  const confirmPicking = () => {
    const c = mapRef.current?.getCenter();
    if (c) applyOrigin({ ...c, label: '地図で選んだ場所' });
  };

  const disaster = disasterOf(conditionKey);
  const selectedId = mode.kind === 'detail' ? mode.shelterId : null;
  const selectedResult = selectedId
    ? shelterResults.find((r) => r.shelter.commonId === selectedId) ?? null
    : null;

  let header: ReactNode = null;
  let body: ReactNode = null;
  if (mode.kind === 'locating') {
    body = <p className="py-2 text-base font-semibold">現在地を確認しています…</p>;
  } else if (mode.kind === 'choose') {
    body = (
      <LocationChooser
        reason={mode.reason}
        presets={PLACE_PRESETS}
        onPickOnMap={startPicking}
        onPreset={(p) => applyOrigin({ lat: p.lat, lng: p.lng, label: p.name })}
        onRetryGps={requestGps}
      />
    );
  } else if (mode.kind === 'picking') {
    body = (
      <PickingPanel
        onConfirm={confirmPicking}
        onCancel={() => setMode(origin ? { kind: 'results' } : { kind: 'choose', reason: 'change' })}
      />
    );
  } else if (mode.kind === 'detail' && selectedResult) {
    body = (
      <DetailPanel
        result={selectedResult}
        origin={origin}
        params={params}
        onBack={() => setMode(origin ? { kind: 'results' } : { kind: 'choose', reason: 'change' })}
      />
    );
  } else if (origin) {
    header = (
      <div>
        <h2 className="text-lg font-bold">近くの空いている避難所</h2>
        <p className="text-sm text-slate-600">
          {origin.label}から・
          <button
            type="button"
            onClick={() => {
              setMode({ kind: 'choose', reason: 'change' });
              setSnap('half');
            }}
            className="text-blue-700 font-semibold underline underline-offset-2"
          >
            場所を変える
          </button>
        </p>
      </div>
    );
    body = (
      <ResultsPanel
        origin={origin}
        recommended={recommended}
        nearestAlternative={nearestAlternative}
        onSelect={selectShelter}
      />
    );
  }

  const locateButton = (
    <button
      type="button"
      onClick={locateMe}
      aria-label="現在地に戻る"
      className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-blue-700"
    >
      <LocateFixed className="w-6 h-6" />
    </button>
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-slate-100">
      <ShelterMap
        ref={mapRef}
        shelterResults={shelterResults}
        selectedShelterId={selectedId}
        recommendedIds={recommendedIds}
        onSelectShelter={selectShelter}
        currentLocation={origin}
      />

      {/* 場所を決めるときの、画面中央に固定したピン */}
      {mode.kind === 'picking' && (
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center">
          <svg width="36" height="48" viewBox="0 0 36 48" className="-translate-y-6" aria-hidden="true">
            <path d="M18 0C8 0 0 8 0 18c0 13 18 30 18 30s18-17 18-30C36 8 28 0 18 0z" fill="#dc2626" />
            <circle cx="18" cy="18" r="7" fill="#fff" />
          </svg>
        </div>
      )}

      {/* 上部: メニューと災害の種類 */}
      <header className="absolute inset-x-0 top-0 z-[600] p-3 space-y-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="メニューを開く"
            className="w-12 h-12 shrink-0 rounded-full bg-white shadow-md flex items-center justify-center"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div
            role="radiogroup"
            aria-label="災害の種類"
            className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-full bg-white shadow-md lg:max-w-sm"
          >
            {(
              [
                ['earthquake', '地震'],
                ['flood', '大雨・洪水'],
              ] as const
            ).map(([type, label]) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={disaster === type}
                onClick={() => setConditionKey(DISASTER_CONDITION[type])}
                className={`min-h-10 rounded-full text-base font-bold ${
                  disaster === type ? 'bg-slate-900 text-white' : 'text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="pointer-events-auto inline-block rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow">
          推計値です。実際の避難は八王子市の情報を確認してください。
        </p>
      </header>

      {/* PC: 現在地ボタンは右下(ズームボタンの上) */}
      <div className="hidden lg:block absolute right-3 bottom-28 z-[500]">{locateButton}</div>

      <BottomSheet snap={snap} onSnapChange={setSnap} floating={locateButton} header={header}>
        {body}
      </BottomSheet>

      <MenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        conditionKey={conditionKey}
        onChangeCondition={setConditionKey}
        shelterResults={shelterResults}
        params={params}
        onSelectShelter={selectShelter}
      />
    </div>
  );
}

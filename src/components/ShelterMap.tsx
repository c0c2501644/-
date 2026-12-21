import { useEffect, useImperativeHandle, useRef, Ref } from 'react';
import L from 'leaflet';
import { ShelterSimulationResult } from '../types/simulation';
import {
  HACHIOJI_CITY_BOUNDS,
  HACHIOJI_STATION_CENTER,
  MAP_MAX_BOUNDS,
} from '../data/hachiojiData';
import { CROWD_META, getCrowdLevel } from '../utils/displayLabels';
import { attachGoogleLikeGestures } from '../utils/mapGestures';

export interface ShelterMapHandle {
  getCenter: () => { lat: number; lng: number };
  /** bottomInset: 下のパネルに隠れる高さ(px)。その分だけ上にずらして表示する */
  focus: (lat: number, lng: number, zoom?: number, bottomInset?: number) => void;
}

interface ShelterMapProps {
  ref?: Ref<ShelterMapHandle>;
  shelterResults: ShelterSimulationResult[];
  selectedShelterId: string | null;
  recommendedIds: string[];
  onSelectShelter: (commonId: string) => void;
  currentLocation: { lat: number; lng: number } | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shortName(name: string): string {
  return name
    .replace('（第二小学校）', '')
    .replace('義務教育学校', '義教')
    .replace('中等教育学校', '中等');
}

function buildPinIcon(
  result: ShelterSimulationResult,
  isSelected: boolean,
  rank: number | null
): L.DivIcon {
  const meta = CROWD_META[getCrowdLevel(result)];
  const ring = isSelected
    ? 'box-shadow:0 0 0 3px #0f172a;'
    : rank !== null
    ? 'box-shadow:0 0 0 3px #2563eb;'
    : 'box-shadow:0 1px 4px rgba(0,0,0,.3);';
  const rankBadge =
    rank !== null
      ? `<span style="background:#2563eb;color:#fff;border-radius:999px;padding:0 5px;margin-right:4px;">${rank}</span>`
      : '';
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;">
      <div style="background:${meta.color};color:#fff;border:2px solid #fff;border-radius:999px;
        padding:2px 8px;font-size:12px;font-weight:700;white-space:nowrap;display:flex;align-items:center;${ring}">
        ${rankBadge}${escapeHtml(meta.pinText)}
      </div>
      <div style="margin-top:2px;background:rgba(255,255,255,.95);border-radius:4px;padding:0 4px;
        font-size:11px;font-weight:600;color:#0f172a;white-space:nowrap;">${escapeHtml(shortName(result.shelter.name))}</div>
    </div>`;
  return L.divIcon({
    className: 'shelter-pin-wrapper',
    html,
    iconSize: [120, 44],
    iconAnchor: [60, 14],
  });
}

const CURRENT_LOCATION_ICON = L.divIcon({
  className: 'current-loc-wrapper',
  html: `<div style="width:18px;height:18px;border-radius:999px;background:#2563eb;border:3px solid #fff;
    box-shadow:0 0 0 6px rgba(37,99,235,.25);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export function ShelterMap({
  ref,
  shelterResults,
  selectedShelterId,
  recommendedIds,
  onSelectShelter,
  currentLocation,
}: ShelterMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{ shelters: L.LayerGroup; user: L.LayerGroup } | null>(null);
  const onSelectRef = useRef(onSelectShelter);
  onSelectRef.current = onSelectShelter;

  useImperativeHandle(ref, () => ({
    getCenter: () => {
      const c = mapRef.current?.getCenter();
      return c ? { lat: c.lat, lng: c.lng } : HACHIOJI_STATION_CENTER;
    },
    focus: (lat, lng, zoom, bottomInset = 0) => {
      const map = mapRef.current;
      if (!map) return;
      const z = zoom ?? Math.max(map.getZoom(), 16);
      const p = map.project([lat, lng], z).add([0, bottomInset / 2]);
      map.flyTo(map.unproject(p, z), z, { duration: 0.5 });
    },
  }));

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [HACHIOJI_STATION_CENTER.lat, HACHIOJI_STATION_CENTER.lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
      // Google マップと同じく、ピンチやホイールの後に倍率を段階へ戻さない
      zoomSnap: 0,
      zoomDelta: 1,
      wheelPxPerZoomLevel: 120,
      wheelDebounceTime: 10,
      // ダブルタップ・ダブルクリックは mapGestures で処理する
      doubleClickZoom: false,
      inertia: true,
      // 八王子市とその周辺の外へは動かせない(端で止める)
      maxBounds: MAP_MAX_BOUNDS,
      maxBoundsViscosity: 1,
    });

    // 縮小の下限: 画面に八王子市全体が収まる倍率。画面の大きさが変わったら計算し直す
    const updateMinZoom = () => {
      map.setMinZoom(map.getBoundsZoom(HACHIOJI_CITY_BOUNDS));
    };
    updateMinZoom();

    // 下のパネルに隠れないよう、出典表示は右上(上部バーの下)に置く
    L.control.attribution({ position: 'topright' }).addTo(map);

    // +/- ボタンは PC だけ表示する(CSS で切り替え)
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layersRef.current = {
      shelters: L.layerGroup().addTo(map),
      user: L.layerGroup().addTo(map),
    };
    mapRef.current = map;
    const detach = attachGoogleLikeGestures(map);

    // コンテナの大きさが変わったら(画面回転など)地図を合わせる
    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      updateMinZoom();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      detach();
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;
    layers.shelters.clearLayers();
    layers.user.clearLayers();

    for (const result of shelterResults) {
      const id = result.shelter.commonId;
      const rankIdx = recommendedIds.indexOf(id);
      const marker = L.marker([result.shelter.lat, result.shelter.lng], {
        icon: buildPinIcon(result, id === selectedShelterId, rankIdx >= 0 ? rankIdx + 1 : null),
        zIndexOffset: id === selectedShelterId ? 1000 : rankIdx >= 0 ? 500 : 0,
        keyboard: true,
        title: result.shelter.name,
      });
      marker.on('click', () => onSelectRef.current(id));
      marker.addTo(layers.shelters);
    }

    if (currentLocation) {
      L.marker([currentLocation.lat, currentLocation.lng], {
        icon: CURRENT_LOCATION_ICON,
        interactive: false,
        zIndexOffset: 2000,
      }).addTo(layers.user);
    }
  }, [shelterResults, selectedShelterId, recommendedIds, currentLocation]);

  return <div ref={containerRef} className="absolute inset-0" aria-label="避難所の地図" />;
}

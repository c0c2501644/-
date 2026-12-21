import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { ShelterSimulationResult } from '../types/simulation';
import {
  getOccupancyMeta,
  getOpeningStatusBadge,
} from '../utils/simulationEngine';
import { HACHIOJI_STATION_CENTER, T11_DATA } from '../data/hachiojiData';

interface ShelterMapProps {
  shelterResults: ShelterSimulationResult[];
  selectedShelterId: string | null;
  onSelectShelter: (commonId: string) => void;
  currentLocation: { lat: number; lng: number; name: string };
  isPickingLocation: boolean;
  onPickLocation: (lat: number, lng: number) => void;
  showWalkRadius: boolean;
  showCensusMeshes: boolean;
  showFloodSpots: boolean;
  showGmapTests: boolean;
  routeTargetShelterId: string | null;
  walkRadiusMeters: number;
  focusTrigger: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildShelterMarkerIcon(
  result: ShelterSimulationResult,
  isSelected: boolean,
  isRecommendedTarget: boolean
): L.DivIcon {
  const meta = getOccupancyMeta(result.occupancyLevel);
  const opening = getOpeningStatusBadge(result.selectedEventRecord?.status);
  const isOpened = opening.kind === 'opened' || opening.kind === 'supplemented';

  const rateText = !result.isCandidateInMode
    ? '候補外'
    : `${Math.round(result.occupancyRate ?? 0)}%`;

  const ringStyle = isSelected
    ? 'box-shadow: 0 0 0 3px #0f172a, 0 4px 12px rgba(15,23,42,0.32); transform: scale(1.06);'
    : isRecommendedTarget
    ? 'box-shadow: 0 0 0 3px #2563eb, 0 4px 12px rgba(37,99,235,0.32);'
    : 'box-shadow: 0 2px 6px rgba(15,23,42,0.2);';

  const bgColor = !result.isCandidateInMode ? '#64748b' : meta.hex;
  const opacity = !result.isCandidateInMode ? 'opacity: 0.82;' : '';

  const openMark = isOpened
    ? `<span style="margin-left:4px;font-size:9px;background:rgba(255,255,255,0.25);padding:0 3px;border-radius:3px;">開</span>`
    : '';

  const shortName = result.shelter.name
    .replace('（第二小学校）', '')
    .replace('義務教育学校', '義教')
    .replace('市民センター', '市民C')
    .replace('中等教育学校', '中等');

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;${opacity}">
      <div style="
        background:${bgColor};
        color:#ffffff;
        border:2px solid #ffffff;
        border-radius:7px;
        padding:2px 6px;
        font-size:11px;
        font-weight:700;
        font-family:'IBM Plex Mono',monospace;
        line-height:1.25;
        white-space:nowrap;
        display:flex;
        align-items:center;
        ${ringStyle}
      ">${rateText}${openMark}</div>
      <div style="
        margin-top:2px;
        background:rgba(255,255,255,0.95);
        color:#0f172a;
        border:1px solid rgba(148,163,184,0.65);
        border-radius:4px;
        padding:1px 4px;
        font-size:10px;
        font-weight:600;
        white-space:nowrap;
        max-width:128px;
        overflow:hidden;
        text-overflow:ellipsis;
        box-shadow:0 1px 2px rgba(0,0,0,0.08);
      ">${escapeHtml(shortName)}</div>
    </div>
  `;

  return L.divIcon({
    className: 'shelter-pin-wrapper',
    html,
    iconSize: [120, 42],
    iconAnchor: [60, 16],
  });
}

export function ShelterMap({
  shelterResults,
  selectedShelterId,
  onSelectShelter,
  currentLocation,
  isPickingLocation,
  onPickLocation,
  showWalkRadius,
  showCensusMeshes,
  showFloodSpots,
  showGmapTests,
  routeTargetShelterId,
  walkRadiusMeters,
  focusTrigger,
}: ShelterMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{
    census: L.LayerGroup;
    radius: L.LayerGroup;
    lines: L.LayerGroup;
    floodSpots: L.LayerGroup;
    gmapTests: L.LayerGroup;
    shelters: L.LayerGroup;
    user: L.LayerGroup;
  } | null>(null);

  const onPickRef = useRef(onPickLocation);
  const isPickingRef = useRef(isPickingLocation);
  const onSelectRef = useRef(onSelectShelter);

  onPickRef.current = onPickLocation;
  isPickingRef.current = isPickingLocation;
  onSelectRef.current = onSelectShelter;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [HACHIOJI_STATION_CENTER.lat, HACHIOJI_STATION_CENTER.lng],
      zoom: 14,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layersRef.current = {
      census: L.layerGroup().addTo(map),
      radius: L.layerGroup().addTo(map),
      lines: L.layerGroup().addTo(map),
      floodSpots: L.layerGroup().addTo(map),
      gmapTests: L.layerGroup().addTo(map),
      shelters: L.layerGroup().addTo(map),
      user: L.layerGroup().addTo(map),
    };
    mapRef.current = map;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (isPickingRef.current) {
        onPickRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.style.cursor = isPickingLocation ? 'crosshair' : '';
  }, [isPickingLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedShelterId || focusTrigger === 0) return;
    const found = shelterResults.find(
      (r) => r.shelter.commonId === selectedShelterId
    );
    if (found) {
      map.panTo([found.shelter.lat, found.shelter.lng], {
        animate: true,
        duration: 0.35,
      });
    }
  }, [focusTrigger, selectedShelterId, shelterResults]);

  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.census.clearLayers();
    layers.radius.clearLayers();
    layers.lines.clearLayers();
    layers.floodSpots.clearLayers();
    layers.gmapTests.clearLayers();
    layers.shelters.clearLayers();
    layers.user.clearLayers();

    // 1. 2020 Census 250m meshes (192) — reference residential density only
    if (showCensusMeshes) {
      for (const m of T11_DATA.censusMeshes) {
        const pop = m.population ?? 0;
        const opacity = pop === 0 ? 0.06 : Math.min(0.45, 0.08 + pop / 2600);
        const color = pop >= 900 ? '#1d4ed8' : pop >= 400 ? '#3b82f6' : '#93c5fd';
        const dLat = 0.00105;
        const dLng = 0.00135;
        L.rectangle(
          [
            [m.lat - dLat, m.lng - dLng],
            [m.lat + dLat, m.lng + dLng],
          ],
          {
            color: '#64748b',
            weight: 0.4,
            fillColor: color,
            fillOpacity: opacity,
          }
        )
          .bindTooltip(
            `<div style="font-size:11px;line-height:1.4;padding:2px 4px;">
              <strong>メッシュ ${escapeHtml(m.meshId)}</strong><br/>
              2020年国勢調査 常住人口: <strong>${m.population !== null ? `${m.population.toLocaleString()}人` : '秘匿/未掲載'}</strong><br/>
              世帯数: ${m.households !== null ? m.households.toLocaleString() : '—'}<br/>
              <span style="color:#64748b;">※RESAS滞留人口とは別指標（加算不可）</span>
            </div>`,
            { direction: 'top' }
          )
          .addTo(layers.census);
      }
    }

    // 2. Walking radius
    if (showWalkRadius) {
      L.circle([currentLocation.lat, currentLocation.lng], {
        radius: walkRadiusMeters,
        color: '#2563eb',
        weight: 1.5,
        dashArray: '5, 5',
        fillColor: '#3b82f6',
        fillOpacity: 0.06,
      }).addTo(layers.radius);
    }

    // 3. Target route straight reference line
    if (routeTargetShelterId) {
      const target = shelterResults.find(
        (r) => r.shelter.commonId === routeTargetShelterId
      );
      if (target) {
        L.polyline(
          [
            [currentLocation.lat, currentLocation.lng],
            [target.shelter.lat, target.shelter.lng],
          ],
          {
            color: '#2563eb',
            weight: 3,
            dashArray: '6, 6',
            opacity: 0.9,
          }
        ).addTo(layers.lines);
      }
    }

    // 4. City road flooding warning points (8)
    if (showFloodSpots) {
      for (const spot of T11_DATA.roadFloodSpots) {
        const spotIcon = L.divIcon({
          className: 'area-centroid-wrapper',
          html: `<div style="
            width:16px;height:16px;border-radius:4px;
            background:#b45309;color:#ffffff;border:1.5px solid #ffffff;
            display:flex;align-items:center;justify-content:center;
            font-size:10px;font-weight:700;box-shadow:0 2px 5px rgba(0,0,0,0.28);
          ">!</div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        L.marker([spot.lat, spot.lng], { icon: spotIcon, zIndexOffset: 200 })
          .bindTooltip(
            `<div style="font-size:11px;line-height:1.4;padding:2px 4px;">
              <strong>市道冠水注意 No.${spot.no}</strong><br/>
              ${escapeHtml(spot.name)}<br/>
              ${escapeHtml(spot.address)}<br/>
              <span style="color:#b45309;">実通行可否: 未確認（基準日 ${escapeHtml(spot.baseDate)}）</span>
            </div>`,
            { direction: 'top' }
          )
          .addTo(layers.floodSpots);
      }
    }

    // 5. Google Maps 5-min test routes (9)
    if (showGmapTests) {
      for (const t of T11_DATA.gmapTestRoutes) {
        const isWithin5 = t.displayMinutes <= 5;
        const color = isWithin5 ? '#0284c7' : '#64748b';
        L.polyline(
          [
            [t.originLat, t.originLng],
            [t.destLat, t.destLng],
          ],
          {
            color,
            weight: 2,
            dashArray: '3, 4',
            opacity: 0.75,
          }
        ).addTo(layers.gmapTests);

        L.circleMarker([t.originLat, t.originLng], {
          radius: 4.5,
          color: '#ffffff',
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.95,
        })
          .bindTooltip(
            `<div style="font-size:11px;line-height:1.4;padding:2px 4px;">
              <strong>${escapeHtml(t.facilityName)} テスト起点</strong><br/>
              ${escapeHtml(t.originDesc)}<br/>
              Google表示: <strong>${t.displayMinutes}分 / ${t.displayMeters}m</strong>（${escapeHtml(t.judgment)}）<br/>
              <span style="color:#64748b;">※公道上の代表点（災害時受付・実測ではない）</span>
            </div>`,
            { direction: 'top' }
          )
          .addTo(layers.gmapTests);
      }
    }

    // 6. All 20 official shelters
    for (const result of shelterResults) {
      const isSelected = result.shelter.commonId === selectedShelterId;
      const isRecTarget = result.shelter.commonId === routeTargetShelterId;
      const marker = L.marker([result.shelter.lat, result.shelter.lng], {
        icon: buildShelterMarkerIcon(result, isSelected, isRecTarget),
        zIndexOffset: isSelected ? 500 : !result.isCandidateInMode ? -100 : 120,
      });

      marker.on('click', () => {
        onSelectRef.current(result.shelter.commonId);
      });

      const meta = getOccupancyMeta(result.occupancyLevel);
      const opening = getOpeningStatusBadge(result.selectedEventRecord?.status);
      const countText =
        result.selectedEventRecord?.evacuees !== null &&
        result.selectedEventRecord?.evacuees !== undefined
          ? `${result.selectedEventRecord.evacuees}人`
          : '人数不明/未記載';

      marker.bindTooltip(
        `<div style="font-size:11px;line-height:1.45;padding:3px 6px;min-width:205px;">
          <div style="font-weight:700;color:#0f172a;">${escapeHtml(result.shelter.name)}</div>
          <div style="color:#475569;margin-top:2px;">市洪水内水: <strong>${escapeHtml(result.shelter.cityFloodSymbol)}</strong> / 国河川代表点: <strong>${escapeHtml(result.shelter.nationalRiverFlood || '未確認')}</strong></div>
          <div>一時屋内: P1 ${result.shelter.windFloodPlan1 ? '該当' : '非該当'} / P2 ${result.shelter.windFloodPlan2 ? '該当' : '非該当'}</div>
          <div>選択事例実績: <strong>${escapeHtml(opening.shortLabel)}</strong>（${escapeHtml(countText)}）</div>
          ${
            result.isCandidateInMode
              ? `<div style="margin-top:2px;border-top:1px solid #e2e8f0;padding-top:2px;">
                  RESAS配分滞留: <strong>${result.allocatableStayPop.toLocaleString()}人</strong>（${result.assignedMeshCount}区画）<br/>
                  試算比率: <span style="color:${meta.hex};font-weight:700;">${result.occupancyRate?.toFixed(1)}%</span>（定員 ${result.shelter.capacity.toLocaleString()}人）<br/>
                  施設別実備蓄: <strong>未確認</strong>
                </div>`
              : `<div style="color:#64748b;margin-top:2px;">現在の比較条件では候補外</div>`
          }
        </div>`,
        { direction: 'top', offset: [0, -14] }
      );

      marker.addTo(layers.shelters);
    }

    // 7. Current location marker
    const userIcon = L.divIcon({
      className: 'current-loc-wrapper',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="
            width:16px;height:16px;border-radius:9999px;
            background:#2563eb;border:3px solid #ffffff;
            box-shadow:0 2px 8px rgba(37,99,235,0.5);
          "></div>
          <div style="
            margin-top:2px;background:#1e3a8a;color:#ffffff;
            border-radius:4px;padding:1px 5px;font-size:10px;font-weight:600;
            white-space:nowrap;
          ">現在地</div>
        </div>
      `,
      iconSize: [56, 36],
      iconAnchor: [28, 8],
    });

    L.marker([currentLocation.lat, currentLocation.lng], {
      icon: userIcon,
      zIndexOffset: 700,
    })
      .bindTooltip(`現在地: ${escapeHtml(currentLocation.name)}`, {
        direction: 'top',
      })
      .addTo(layers.user);
  }, [
    shelterResults,
    selectedShelterId,
    currentLocation,
    showWalkRadius,
    showCensusMeshes,
    showFloodSpots,
    showGmapTests,
    routeTargetShelterId,
    walkRadiusMeters,
  ]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="八王子駅周辺 指定避難所20施設 シミュレーション地図"
      />

      {isPickingLocation && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md text-xs font-semibold">
          地図上の任意の場所をクリックして現在地を設定してください
        </div>
      )}

      <div className="absolute bottom-3 left-3 right-14 lg:right-auto lg:max-w-lg z-10 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg p-3 shadow-sm">
        <div className="text-xs font-semibold text-slate-900 mb-1.5">
          凡例（試算比率・候補区分・実績「開」を別々に表示）
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-3 gap-y-1.5 text-[11px] text-slate-700 mb-2">
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#15803d] shrink-0" />
            <span>80%未満</span>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#b45309] shrink-0" />
            <span>80〜99%</span>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#b91c1c] shrink-0" />
            <span>100%〜</span>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#64748b] shrink-0" />
            <span>条件候補外</span>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-sm bg-slate-800 text-white text-[9px] font-bold shrink-0">
              開
            </span>
            <span>事例開設確認</span>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500 border-t border-slate-100 pt-1.5">
          浸水想定（市・国）・施設指定・実開設履歴は別項目です。浸水想定外や「資料記載なし」は安全・閉鎖を意味しません。実災害時の避難案内には使用しないでください。
        </p>
      </div>
    </div>
  );
}

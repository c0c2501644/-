import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  AreaAssignmentResult,
  DisasterType,
  ShelterSimulationResult,
} from '../types/simulation';
import { getOccupancyMeta } from '../utils/simulationEngine';
import { HACHIOJI_STATION_CENTER } from '../data/hachiojiData';

interface ShelterMapProps {
  shelterResults: ShelterSimulationResult[];
  areaAssignments: AreaAssignmentResult[];
  selectedShelterId: string | null;
  onSelectShelter: (shelterId: string) => void;
  disaster: DisasterType;
  currentLocation: { lat: number; lng: number; name: string };
  isPickingLocation: boolean;
  onPickLocation: (lat: number, lng: number) => void;
  showAssignmentLines: boolean;
  showWalkRadius: boolean;
  routeTargetShelterId: string | null;
  walkRadiusMeters: number;
  focusTrigger: number;
}

function buildShelterMarkerIcon(
  result: ShelterSimulationResult,
  isSelected: boolean,
  isRecommendedTarget: boolean
): L.DivIcon {
  const meta = getOccupancyMeta(result.occupancyLevel);
  const rateText = result.isExcludedByFlood
    ? '浸水除外'
    : `${Math.round(result.occupancyRate ?? 0)}%`;

  const ringStyle = isSelected
    ? 'box-shadow: 0 0 0 3px #0f172a, 0 4px 12px rgba(15,23,42,0.3); transform: scale(1.08);'
    : isRecommendedTarget
    ? 'box-shadow: 0 0 0 3px #2563eb, 0 4px 12px rgba(37,99,235,0.3);'
    : 'box-shadow: 0 2px 6px rgba(15,23,42,0.22);';

  const bgColor = result.isExcludedByFlood ? '#94a3b8' : meta.hex;
  const borderColor = result.isExcludedByFlood ? '#475569' : '#ffffff';
  const opacity = result.isExcludedByFlood ? 'opacity: 0.78;' : '';

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;${opacity}">
      <div style="
        background:${bgColor};
        color:#ffffff;
        border:2px solid ${borderColor};
        border-radius:8px;
        padding:3px 7px;
        font-size:11px;
        font-weight:700;
        font-family:'IBM Plex Mono',monospace;
        line-height:1.2;
        white-space:nowrap;
        ${ringStyle}
      ">${rateText}</div>
      <div style="
        margin-top:2px;
        background:rgba(255,255,255,0.94);
        color:#0f172a;
        border:1px solid rgba(148,163,184,0.6);
        border-radius:4px;
        padding:1px 5px;
        font-size:10px;
        font-weight:600;
        white-space:nowrap;
        max-width:132px;
        overflow:hidden;
        text-overflow:ellipsis;
        box-shadow:0 1px 2px rgba(0,0,0,0.08);
      ">${result.shelter.name.replace('八王子市立', '').replace('八王子市', '')}</div>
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
  areaAssignments,
  selectedShelterId,
  onSelectShelter,
  disaster,
  currentLocation,
  isPickingLocation,
  onPickLocation,
  showAssignmentLines,
  showWalkRadius,
  routeTargetShelterId,
  walkRadiusMeters,
  focusTrigger,
}: ShelterMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{
    lines: L.LayerGroup;
    areas: L.LayerGroup;
    radius: L.LayerGroup;
    shelters: L.LayerGroup;
    user: L.LayerGroup;
  } | null>(null);

  const onPickRef = useRef(onPickLocation);
  const isPickingRef = useRef(isPickingLocation);
  const onSelectRef = useRef(onSelectShelter);

  onPickRef.current = onPickLocation;
  isPickingRef.current = isPickingLocation;
  onSelectRef.current = onSelectShelter;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [HACHIOJI_STATION_CENTER.lat, HACHIOJI_STATION_CENTER.lng],
      zoom: 15,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Free, clean light map tiles (OpenStreetMap Japan / standard OSM)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const lines = L.layerGroup().addTo(map);
    const areas = L.layerGroup().addTo(map);
    const radius = L.layerGroup().addTo(map);
    const shelters = L.layerGroup().addTo(map);
    const user = L.layerGroup().addTo(map);

    layersRef.current = { lines, areas, radius, shelters, user };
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

  // Toggle cursor when picking current location
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.style.cursor = isPickingLocation ? 'crosshair' : '';
  }, [isPickingLocation]);

  // Pan to selected shelter when focusTrigger increments
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedShelterId || focusTrigger === 0) return;
    const found = shelterResults.find((r) => r.shelter.id === selectedShelterId);
    if (found) {
      map.panTo([found.shelter.lat, found.shelter.lng], {
        animate: true,
        duration: 0.4,
      });
    }
  }, [focusTrigger, selectedShelterId, shelterResults]);

  // Render map layers when simulation state changes
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.lines.clearLayers();
    layers.areas.clearLayers();
    layers.radius.clearLayers();
    layers.shelters.clearLayers();
    layers.user.clearLayers();

    // 1. Optional walking radius (5 min walk ~ 320m straight-line equivalent / 400m walking)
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

    // 2. Route line to recommended target shelter
    if (routeTargetShelterId) {
      const target = shelterResults.find(
        (r) => r.shelter.id === routeTargetShelterId
      );
      if (target) {
        L.polyline(
          [
            [currentLocation.lat, currentLocation.lng],
            [target.shelter.lat, target.shelter.lng],
          ],
          {
            color: '#2563eb',
            weight: 3.5,
            dashArray: '6, 6',
            opacity: 0.9,
          }
        ).addTo(layers.lines);
      }
    }

    // 3. Area centroids & assignment flow lines
    if (showAssignmentLines) {
      for (const assignment of areaAssignments) {
        if (assignment.assignedShelterId) {
          const target = shelterResults.find(
            (r) => r.shelter.id === assignment.assignedShelterId
          );
          if (target) {
            L.polyline(
              [
                [assignment.areaLat, assignment.areaLng],
                [target.shelter.lat, target.shelter.lng],
              ],
              {
                color: '#475569',
                weight: 1.5,
                dashArray: '3, 4',
                opacity: 0.55,
              }
            ).addTo(layers.lines);
          }
        }

        const areaMarker = L.circleMarker(
          [assignment.areaLat, assignment.areaLng],
          {
            radius: 5,
            color: '#0f172a',
            weight: 1.5,
            fillColor: '#f8fafc',
            fillOpacity: 0.95,
          }
        );
        areaMarker.bindTooltip(
          `<div style="font-size:11px;line-height:1.4;padding:2px 4px;">
            <strong>${assignment.areaName}</strong><br/>
            滞留: ${assignment.stayPopulation.toLocaleString()}人 → 避難推計: <strong>${assignment.estimatedEvacuees.toLocaleString()}人</strong><br/>
            割当先: ${assignment.assignedShelterName ?? 'なし'}
          </div>`,
          { direction: 'top' }
        );
        areaMarker.addTo(layers.areas);
      }
    }

    // 4. Shelter markers
    for (const result of shelterResults) {
      const isSelected = result.shelter.id === selectedShelterId;
      const isRecTarget = result.shelter.id === routeTargetShelterId;
      const marker = L.marker([result.shelter.lat, result.shelter.lng], {
        icon: buildShelterMarkerIcon(result, isSelected, isRecTarget),
        zIndexOffset: isSelected ? 500 : result.isExcludedByFlood ? -100 : 100,
      });

      marker.on('click', () => {
        onSelectRef.current(result.shelter.id);
      });

      const meta = getOccupancyMeta(result.occupancyLevel);
      marker.bindTooltip(
        `<div style="font-size:11px;line-height:1.45;padding:3px 6px;">
          <div style="font-weight:700;color:#0f172a;">${result.shelter.name}</div>
          <div>状態: <span style="color:${meta.hex};font-weight:700;">${meta.label}</span></div>
          ${
            result.isExcludedByFlood
              ? `<div style="color:#475569;">${result.shelter.floodRiskNote}</div>`
              : `<div>推計 ${result.estimatedEvacuees.toLocaleString()}人 / 定員 ${result.shelter.capacity.toLocaleString()}人（充足率 ${result.occupancyRate}%）</div>
                 <div>備蓄持ち日数: <strong>${result.stockpileStatusText}</strong></div>`
          }
        </div>`,
        { direction: 'top', offset: [0, -14] }
      );

      marker.addTo(layers.shelters);
    }

    // 5. Current location marker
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
      .bindTooltip(`現在地: ${currentLocation.name}`, { direction: 'top' })
      .addTo(layers.user);
  }, [
    shelterResults,
    areaAssignments,
    selectedShelterId,
    disaster,
    currentLocation,
    showAssignmentLines,
    showWalkRadius,
    routeTargetShelterId,
    walkRadiusMeters,
  ]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="八王子駅周辺 避難所シミュレーション地図"
      />

      {isPickingLocation && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md text-xs font-semibold flex items-center gap-3">
          <span>地図上の任意の場所をクリックして現在地を設定してください</span>
        </div>
      )}

      {/* Map Legend & Assumption Notice (受入条件 5) */}
      <div className="absolute bottom-3 left-3 right-14 lg:right-auto lg:max-w-md z-10 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg p-3 shadow-sm">
        <div className="text-xs font-semibold text-slate-900 mb-2">
          充足率の色分け凡例（推計値）
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-700 mb-2">
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#16A34A] shrink-0" />
            <span>80%未満（余力）</span>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#D97706] shrink-0" />
            <span>80〜99%（混雑）</span>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#DC2626] shrink-0" />
            <span>100%〜（満員）</span>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-3 rounded-sm bg-slate-400 shrink-0" />
            <span>洪水浸水除外</span>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500 border-t border-slate-100 pt-1.5">
          ※本推計はマチレポ（平日パターン）等の標本調査にもとづく推計値であり、混雑傾向と振り分けの検討用です。備蓄量は収容人数比による推定値を含みます。
        </p>
      </div>
    </div>
  );
}

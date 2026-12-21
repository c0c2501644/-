import L from 'leaflet';

/**
 * Leaflet に、Google マップと同じタッチ操作を足す。
 * - ダブルタップ: その場所を中心に1段階拡大
 * - ダブルタップしたまま上下にドラッグ: 片手で拡大・縮小(下へ動かすと拡大)
 * - 2本指でタップ: 1段階縮小
 * マウスのダブルクリックは Leaflet と同じく拡大(Shift を押すと縮小)。
 *
 * map は doubleClickZoom: false で作ること(二重に拡大しないため)。
 */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP_PX = 30;
const MOVE_SLOP_PX = 10;
const TWO_FINGER_TAP_MS = 300;
const QUICK_ZOOM_PX_PER_LEVEL = 150;

export function attachGoogleLikeGestures(map: L.Map): () => void {
  const container = map.getContainer();

  // 1本指の情報
  let lastTapEnd: { time: number; x: number; y: number } | null = null;
  let quickZoom: {
    pointerId: number;
    startY: number;
    startZoom: number;
    anchor: L.Point;
    moved: boolean;
  } | null = null;
  let tapStart: { pointerId: number; x: number; y: number; time: number } | null = null;

  // 2本指タップの情報
  const touches = new Map<number, { x: number; y: number; startX: number; startY: number }>();
  let twoFinger: { time: number; moved: boolean; mid: L.Point } | null = null;

  const relPoint = (e: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    return L.point(e.clientX - rect.left, e.clientY - rect.top);
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    touches.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
    });

    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      const rect = container.getBoundingClientRect();
      twoFinger = {
        time: Date.now(),
        moved: false,
        mid: L.point((a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top),
      };
      tapStart = null;
      return;
    }
    if (touches.size !== 1) return;

    const now = Date.now();
    if (
      lastTapEnd &&
      now - lastTapEnd.time < DOUBLE_TAP_MS &&
      Math.hypot(e.clientX - lastTapEnd.x, e.clientY - lastTapEnd.y) < DOUBLE_TAP_SLOP_PX
    ) {
      // 2回目のタップ: 地図を動かさず、拡大・縮小の操作にする
      map.dragging.disable();
      quickZoom = {
        pointerId: e.pointerId,
        startY: e.clientY,
        startZoom: map.getZoom(),
        anchor: relPoint(e),
        moved: false,
      };
      lastTapEnd = null;
      e.stopPropagation();
      return;
    }
    tapStart = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, time: now };
  };

  const onMove = (e: PointerEvent) => {
    const t = touches.get(e.pointerId);
    if (t) {
      t.x = e.clientX;
      t.y = e.clientY;
      if (Math.hypot(t.x - t.startX, t.y - t.startY) > MOVE_SLOP_PX && twoFinger) {
        twoFinger.moved = true;
      }
    }
    if (quickZoom && e.pointerId === quickZoom.pointerId) {
      const dy = e.clientY - quickZoom.startY;
      if (Math.abs(dy) > MOVE_SLOP_PX) quickZoom.moved = true;
      if (quickZoom.moved) {
        const zoom = quickZoom.startZoom + dy / QUICK_ZOOM_PX_PER_LEVEL;
        map.setZoomAround(quickZoom.anchor, zoom, { animate: false });
      }
      e.stopPropagation();
    }
  };

  const onUp = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    touches.delete(e.pointerId);

    if (twoFinger) {
      if (touches.size === 0) {
        if (!twoFinger.moved && Date.now() - twoFinger.time < TWO_FINGER_TAP_MS) {
          map.setZoomAround(twoFinger.mid, map.getZoom() - 1);
        }
        twoFinger = null;
      }
      return;
    }

    if (quickZoom && e.pointerId === quickZoom.pointerId) {
      if (!quickZoom.moved) {
        map.setZoomAround(quickZoom.anchor, map.getZoom() + 1);
      }
      quickZoom = null;
      map.dragging.enable();
      e.stopPropagation();
      return;
    }

    if (tapStart && e.pointerId === tapStart.pointerId) {
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      if (moved < MOVE_SLOP_PX && Date.now() - tapStart.time < DOUBLE_TAP_MS) {
        lastTapEnd = { time: Date.now(), x: e.clientX, y: e.clientY };
      } else {
        lastTapEnd = null;
      }
      tapStart = null;
    }
  };

  const onCancel = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    if (quickZoom && e.pointerId === quickZoom.pointerId) {
      quickZoom = null;
      map.dragging.enable();
    }
    twoFinger = null;
    tapStart = null;
  };

  // マウスのダブルクリック(タッチのダブルタップは上で処理する)
  let lastPointerType = 'mouse';
  const rememberType = (e: PointerEvent) => {
    lastPointerType = e.pointerType;
  };
  const onDblClick = (e: L.LeafletMouseEvent) => {
    if (lastPointerType === 'touch') return;
    const delta = e.originalEvent.shiftKey ? -1 : 1;
    map.setZoomAround(e.containerPoint, map.getZoom() + delta);
  };

  // capture で登録して、Leaflet のドラッグより先に判定する
  const opts = { capture: true } as const;
  container.addEventListener('pointerdown', rememberType, opts);
  container.addEventListener('pointerdown', onDown, opts);
  container.addEventListener('pointermove', onMove, opts);
  container.addEventListener('pointerup', onUp, opts);
  container.addEventListener('pointercancel', onCancel, opts);
  map.on('dblclick', onDblClick);

  return () => {
    container.removeEventListener('pointerdown', rememberType, opts);
    container.removeEventListener('pointerdown', onDown, opts);
    container.removeEventListener('pointermove', onMove, opts);
    container.removeEventListener('pointerup', onUp, opts);
    container.removeEventListener('pointercancel', onCancel, opts);
    map.off('dblclick', onDblClick);
  };
}

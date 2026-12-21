import { PointerEvent as ReactPointerEvent, ReactNode, useEffect, useRef, useState } from 'react';

export type SheetSnap = 'min' | 'half' | 'full';

interface BottomSheetProps {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  /** パネルの上に浮かせて置くもの(現在地ボタンなど) */
  floating?: ReactNode;
  header?: ReactNode;
  children: ReactNode;
}

const MIN_PX = 132;

function snapHeight(snap: SheetSnap, vh: number): number {
  if (snap === 'min') return MIN_PX;
  if (snap === 'half') return Math.round(vh * 0.45);
  return Math.round(vh * 0.88);
}

export function useViewportHeight(): number {
  const [vh, setVh] = useState(() => window.innerHeight);
  useEffect(() => {
    const onResize = () => setVh(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return vh;
}

/** 今のスナップ位置で、パネルが地図を隠す高さ(px)。PC 幅では 0 */
export function sheetInset(snap: SheetSnap, vh: number): number {
  if (window.matchMedia('(min-width: 1024px)').matches) return 0;
  return snapHeight(snap, vh);
}

/**
 * スマホ: 画面下からせり上がるパネル。上のつまみをドラッグして高さを変える。
 * PC(lg 以上): 左側に固定したパネル。
 * パネルは地図の外の要素なので、パネルをドラッグしても地図は動かない。
 */
export function BottomSheet({ snap, onSnapChange, floating, header, children }: BottomSheetProps) {
  const vh = useViewportHeight();
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const drag = useRef<{ startY: number; startH: number } | null>(null);

  const height = dragHeight ?? snapHeight(snap, vh);

  const onPointerDown = (e: ReactPointerEvent) => {
    drag.current = { startY: e.clientY, startH: height };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    if (!drag.current) return;
    const h = drag.current.startH - (e.clientY - drag.current.startY);
    setDragHeight(Math.min(Math.max(h, MIN_PX), snapHeight('full', vh)));
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    if (!drag.current) return;
    const moved = Math.abs(e.clientY - drag.current.startY);
    drag.current = null;
    if (moved < 6) {
      // タップ: 開く・閉じるを切り替える
      onSnapChange(snap === 'min' ? 'half' : snap === 'half' ? 'full' : 'half');
    } else {
      const h = dragHeight ?? height;
      const candidates: SheetSnap[] = ['min', 'half', 'full'];
      const nearest = candidates.reduce((best, s) =>
        Math.abs(snapHeight(s, vh) - h) < Math.abs(snapHeight(best, vh) - h) ? s : best
      );
      onSnapChange(nearest);
    }
    setDragHeight(null);
  };

  return (
    <section
      aria-label="避難所の候補"
      className="absolute inset-x-0 bottom-0 z-[500] flex flex-col bg-white rounded-t-2xl shadow-[0_-4px_16px_rgba(0,0,0,.15)]
        lg:inset-auto lg:left-4 lg:top-32 lg:bottom-4 lg:w-[400px] lg:rounded-2xl lg:h-auto!"
      style={{
        height,
        transition: dragHeight === null ? 'height 200ms ease' : 'none',
      }}
    >
      {floating && (
        <div className="absolute -top-16 right-3 lg:hidden">{floating}</div>
      )}
      <div
        className="lg:hidden shrink-0 pt-2 pb-1 flex justify-center cursor-grab touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          setDragHeight(null);
        }}
        role="button"
        aria-label={snap === 'full' ? 'パネルを小さくする' : 'パネルを大きくする'}
      >
        <span className="block w-10 h-1.5 rounded-full bg-slate-300" />
      </div>
      {header && <div className="shrink-0 px-4 pb-2 lg:pt-4">{header}</div>}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-6">{children}</div>
    </section>
  );
}

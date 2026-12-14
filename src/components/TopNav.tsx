import { Crosshair } from 'lucide-react';

export type AppView = 'map' | 'recommend' | 'audit' | 'assumptions';

interface TopNavProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  isPickingLocation: boolean;
  onStartPickLocation: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'map', label: '地図状況' },
  { id: 'recommend', label: '避難所推薦' },
  { id: 'audit', label: '推計検算' },
  { id: 'assumptions', label: '前提条件' },
];

export function TopNav({
  activeView,
  onChangeView,
  isPickingLocation,
  onStartPickLocation,
}: TopNavProps) {
  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-8 shrink-0 z-20">
      {/* Zone 1: Single text element wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('map')}
        className="text-base lg:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
      >
        八王子避難所推計
      </button>

      {/* Zone 2: Concise single-line text navigation links */}
      <nav
        aria-label="メインナビゲーション"
        className="flex items-center gap-5 lg:gap-7 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                isActive
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onStartPickLocation}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
            isPickingLocation
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          <span>{isPickingLocation ? '地図をクリックして設定中' : '現在地を地図で指定'}</span>
        </button>
      </div>
    </header>
  );
}

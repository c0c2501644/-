import { ExternalLink, X } from 'lucide-react';
import { ShelterSimulationResult, SimulationParameters } from '../types/simulation';
import { CROWD_META, CrowdLevel, walkingMinutesTo } from '../utils/displayLabels';
import { CrowdBadge } from './SheetPanels';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  shelterResults: ShelterSimulationResult[];
  origin: { lat: number; lng: number } | null;
  params: SimulationParameters;
  onSelectShelter: (commonId: string) => void;
}

/** 八王子市の公式ページ(データ班の出典 S3・S4・S16) */
const OFFICIAL_LINKS = [
  {
    label: '地震のときの避難所(八王子市)',
    url: 'https://www.city.hachioji.tokyo.jp/emergency/bousai/m12873/saigai/p035634.html',
  },
  {
    label: '大雨・洪水のときの避難所(八王子市)',
    url: 'https://www.city.hachioji.tokyo.jp/emergency/bousai/m12873/saigai/p035635.html',
  },
  {
    label: 'ハザードマップ(八王子市)',
    url: 'https://www.city.hachioji.tokyo.jp/emergency/bousai/m12873/001/p005647.html',
  },
];

const LEGEND: Array<{ level: CrowdLevel; text: string }> = [
  { level: 'available', text: 'まだ余裕がありそう' },
  { level: 'crowded', text: '混み合っていそう' },
  { level: 'full', text: '入りきらないおそれがある' },
  { level: 'excluded', text: '選んだ災害では避難先にならない可能性がある' },
  { level: 'unknown', text: '混み具合を推計できない' },
];

/** ハンバーガーメニュー。一般の人が緊急時に開いて役に立つものだけを置く */
export function MenuDrawer({
  open,
  onClose,
  shelterResults,
  origin,
  params,
  onSelectShelter,
}: MenuDrawerProps) {
  if (!open) return null;

  const list = shelterResults
    .map((r) => ({ r, minutes: origin ? walkingMinutesTo(origin, r, params) : null }))
    .sort((a, b) =>
      a.minutes !== null && b.minutes !== null
        ? a.minutes - b.minutes
        : a.r.shelter.displayNo - b.r.shelter.displayNo
    );

  return (
    <div className="fixed inset-0 z-[1000]" role="dialog" aria-modal="true" aria-label="メニュー">
      <button
        type="button"
        aria-label="メニューを閉じる"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div className="absolute inset-y-0 left-0 w-[88%] max-w-md bg-white overflow-y-auto overscroll-contain">
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between px-4 h-14 border-b border-slate-200">
          <h2 className="text-lg font-bold">メニュー</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="w-11 h-11 flex items-center justify-center"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 space-y-7">
          <section>
            <h3 className="font-bold text-base mb-2">避難所の一覧</h3>
            {origin && <p className="text-sm text-slate-600 mb-2">近い順に並んでいます。</p>}
            <ul className="divide-y divide-slate-100">
              {list.map(({ r, minutes }) => (
                <li key={r.shelter.commonId}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectShelter(r.shelter.commonId);
                      onClose();
                    }}
                    className="w-full min-h-14 py-2 text-left flex items-center justify-between gap-3"
                  >
                    <span>
                      <span className="block font-semibold">{r.shelter.name}</span>
                      {minutes !== null && (
                        <span className="block text-sm text-slate-600">徒歩 約{minutes}分</span>
                      )}
                    </span>
                    <CrowdBadge result={r} />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-base mb-2">公式の情報を見る</h3>
            <ul className="space-y-2">
              {OFFICIAL_LINKS.map((l) => (
                <li key={l.url}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-12 px-3 rounded-xl border border-slate-300 flex items-center justify-between font-semibold"
                  >
                    {l.label}
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-base mb-2">色の見かた</h3>
            <ul className="space-y-2">
              {LEGEND.map(({ level, text }) => (
                <li key={level} className="flex items-center gap-2">
                  <span
                    className="inline-block w-4 h-4 shrink-0 rounded-full"
                    style={{ background: CROWD_META[level].color }}
                  />
                  <span className="font-semibold">{CROWD_META[level].label}</span>
                  <span className="text-sm text-slate-600">{text}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-base mb-2">このアプリについて</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              <li>
                混み具合は、平日の昼間の人の多さ(統計データ)から計算した目安です。実際の混み具合とは違うことがあります。
              </li>
              <li>避難所が当日開いているかは、このアプリではわかりません。必ず市の情報を確認してください。</li>
              <li>位置情報は、避難所までの距離の計算にだけ使います。送信や保存はしません。</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

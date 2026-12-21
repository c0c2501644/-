import { X } from 'lucide-react';
import { SCENARIO_CONDITIONS, T11_DATA } from '../data/hachiojiData';
import {
  ScenarioConditionKey,
  ShelterSimulationResult,
  SimulationParameters,
} from '../types/simulation';
import { CROWD_META, CrowdLevel, getCrowdLevel } from '../utils/displayLabels';
import { CrowdBadge } from './SheetPanels';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  conditionKey: ScenarioConditionKey;
  onChangeCondition: (key: ScenarioConditionKey) => void;
  shelterResults: ShelterSimulationResult[];
  params: SimulationParameters;
  onSelectShelter: (commonId: string) => void;
}

const LEGEND_ORDER: CrowdLevel[] = ['available', 'crowded', 'full', 'excluded', 'unknown'];
const LEGEND_NOTE: Record<CrowdLevel, string> = {
  available: '充足率 80%未満',
  crowded: '充足率 80%以上100%未満',
  full: '充足率 100%以上',
  excluded: '選んだ災害では候補から外れる',
  unknown: '推計できない',
};

/**
 * ハンバーガーメニュー。一般の利用者は見なくてよい、分析や推計の前提をまとめる。
 */
export function MenuDrawer({
  open,
  onClose,
  conditionKey,
  onChangeCondition,
  shelterResults,
  params,
  onSelectShelter,
}: MenuDrawerProps) {
  if (!open) return null;

  const sorted = [...shelterResults].sort(
    (a, b) => (b.occupancyRate ?? -1) - (a.occupancyRate ?? -1)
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
        <div className="sticky top-0 bg-white flex items-center justify-between px-4 h-14 border-b border-slate-200">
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

        <div className="p-4 space-y-6 text-sm">
          <section>
            <h3 className="font-bold text-base mb-2">推計の前提と注意</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
              <li>このアプリは授業で作った試作品です。実際の災害時の避難案内には使わないでください。</li>
              <li>避難の判断は、八王子市などの公的な情報を確認してください。</li>
              <li>
                混み具合は、人流データ(RESAS・2025年11月の平日13時台の滞留人口)にもとづく推計です。標本調査からの推計で、傾向を見るためのものです。
              </li>
              <li>
                避難する人の割合は、仮に {(params.hypotheticalEvacuationRate * 100).toFixed(0)}% としています(実測の値ではありません)。
              </li>
              <li>
                徒歩の時間は、直線距離 × {params.roadDetourFactor}、分速 {params.walkingSpeedMetersPerMin}m で計算した目安です。
              </li>
              <li>施設ごとの備蓄は市に確認中のため、備蓄の持ち日数は「不明」と表示しています。</li>
              <li>当日に避難所が開いているかどうかは、このアプリではわかりません。</li>
              <li>
                位置情報は、端末の中で避難所までの距離を計算するためだけに使います。送信や保存はしません(「経路を見る」で開く Google マップにも、現在地の座標は渡しません)。
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-base mb-2">比較条件</h3>
            <div className="space-y-1.5">
              {SCENARIO_CONDITIONS.map((c) => (
                <label key={c.key} className="flex gap-2 items-start min-h-11 py-1">
                  <input
                    type="radio"
                    name="condition"
                    checked={conditionKey === c.key}
                    onChange={() => onChangeCondition(c.key)}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-semibold">{c.label}</span>
                    <span className="block text-xs text-slate-500">{c.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-bold text-base mb-2">凡例</h3>
            <ul className="space-y-1.5">
              {LEGEND_ORDER.map((lv) => (
                <li key={lv} className="flex items-center gap-2">
                  <span
                    className="inline-block w-4 h-4 rounded-full"
                    style={{ background: CROWD_META[lv].color }}
                  />
                  <span className="font-semibold">{CROWD_META[lv].label}</span>
                  <span className="text-slate-500">{LEGEND_NOTE[lv]}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="font-bold text-base mb-2">全避難所の混み具合</h3>
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="py-1 font-normal">避難所</th>
                  <th className="py-1 font-normal">混み具合</th>
                  <th className="py-1 font-normal text-right">充足率</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.shelter.commonId} className="border-t border-slate-100">
                    <td className="py-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectShelter(r.shelter.commonId);
                          onClose();
                        }}
                        className="text-left text-blue-700 underline-offset-2 hover:underline"
                      >
                        {r.shelter.name}
                      </button>
                    </td>
                    <td className="py-1.5">
                      <CrowdBadge result={r} />
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {getCrowdLevel(r) === 'excluded' || r.occupancyRate === null
                        ? '—'
                        : `${r.occupancyRate}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h3 className="font-bold text-base mb-2">出典</h3>
            <ul className="space-y-1.5">
              {T11_DATA.citations.map((c) => (
                <li key={c.id}>
                  {c.url ? (
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 underline"
                    >
                      {c.source}
                    </a>
                  ) : (
                    c.source
                  )}
                  <span className="block text-xs text-slate-500">確認日 {c.checkedDate}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">地図: © OpenStreetMap contributors</p>
          </section>
        </div>
      </div>
    </div>
  );
}

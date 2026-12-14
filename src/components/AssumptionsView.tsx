import { RotateCcw } from 'lucide-react';
import { SimulationParameters } from '../types/simulation';
import { DEFAULT_SIMULATION_PARAMS } from '../data/hachiojiData';

interface AssumptionsViewProps {
  params: SimulationParameters;
  onChangeParams: (next: SimulationParameters) => void;
}

export function AssumptionsView({
  params,
  onChangeParams,
}: AssumptionsViewProps) {
  const handleRateChange = (type: 'earthquake' | 'flood', percent: number) => {
    const clamped = Math.max(5, Math.min(60, percent)) / 100;
    onChangeParams({
      ...params,
      evacuationRates: {
        ...params.evacuationRates,
        [type]: clamped,
      },
    });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              推計の前提条件とパラメータ設定
            </h1>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              避難率や徒歩換算の前提を確認・調整できます。設定を変更すると地図・推薦・検算テーブルのすべてが即座に再計算されます。
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeParams(DEFAULT_SIMULATION_PARAMS)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>初期値に戻す</span>
          </button>
        </div>

        {/* Adjustable Parameters */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              避難率の設定（滞留人口に対する避難発生割合）
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              東京都被害想定および八王子市地域防災計画の想定をベースに設定した仮定値です。感度分析として割合を変更できます。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="rate-eq" className="font-semibold text-slate-800">
                  地震シナリオ避難率
                </label>
                <span className="font-mono-tabular font-bold text-slate-900">
                  {Math.round(params.evacuationRates.earthquake * 100)}%
                </span>
              </div>
              <input
                id="rate-eq"
                type="range"
                min={5}
                max={50}
                step={1}
                value={Math.round(params.evacuationRates.earthquake * 100)}
                onChange={(e) =>
                  handleRateChange('earthquake', Number(e.target.value))
                }
                className="w-full accent-slate-900 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                <span>5%</span>
                <span>標準: 22%</span>
                <span>50%</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="rate-fl" className="font-semibold text-slate-800">
                  洪水シナリオ避難率
                </label>
                <span className="font-mono-tabular font-bold text-slate-900">
                  {Math.round(params.evacuationRates.flood * 100)}%
                </span>
              </div>
              <input
                id="rate-fl"
                type="range"
                min={5}
                max={50}
                step={1}
                value={Math.round(params.evacuationRates.flood * 100)}
                onChange={(e) => handleRateChange('flood', Number(e.target.value))}
                className="w-full accent-slate-900 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                <span>5%</span>
                <span>標準: 18%</span>
                <span>50%</span>
              </div>
            </div>
          </div>
        </section>

        {/* Calculation Basis & Scope */}
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="p-5 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">
              1. 人流データ・対象範囲の前提
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              調査対象はJR八王子駅・京王八王子駅周辺（13エリア・指定避難所等14施設）に限定しています。滞留人口はマチレポ（Agoop）等の平日パターンを想定した標本調査ベースの推計値であり、実測値ではなく時間帯ごとの混雑傾向を把握するための参考値です。
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">
              2. 避難所割り当て・洪水除外ルール
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              各エリアの中心座標から直線距離で最も近い避難所に避難者数を割り当てています。洪水シナリオ選択時は、浅川・山田川等の洪水浸水想定区域に該当する避難所（第一小、第三小、いちょうホール、第五中、第十小）を割り当ておよび推薦候補から自動除外し、区域外の最寄り避難所へ再配分します。
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">
              3. 備蓄の持ち日数とデータ欠損時の扱い
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              避難所単位で公開されていない備蓄量は、収容人数比による按分推定値を使用しています。1人1日あたり飲料水{params.waterLitersPerPersonPerDay}L・非常食{params.foodMealsPerPersonPerDay}食として持ち日数を算出し、データが欠損・未確定の項目は画面全体を止めずに「不明」と表示します。
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">
              4. 避難所の推薦条件（徒歩5分以内）
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              現在地から直線距離に道路迂回係数（{params.roadDetourFactor}倍）を乗じて推計徒歩距離を算出し、分速{params.walkingSpeedMetersPerMin}m換算で徒歩5分以内（400m以内）かつ充足率80%未満の避難所を近い順に最大3件推薦します。
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

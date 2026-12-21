import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { T11_DATA } from '../data/hachiojiData';

type FacilitiesTab = 'equipment' | 'city_stockpile' | 'water_stations' | 'temp_stay';
type TempStayCategory = 'all' | '市' | '都' | '民間';

interface FacilitiesStockpileViewProps {
  onSelectShelterOnMap: (commonId: string) => void;
}

export function FacilitiesStockpileView({
  onSelectShelterOnMap,
}: FacilitiesStockpileViewProps) {
  const [tab, setTab] = useState<FacilitiesTab>('equipment');
  const [tempStayCat, setTempStayCat] = useState<TempStayCategory>('all');

  const suspendedCount = T11_DATA.waterStations.filter(
    (w) => w.suspensionStatus.includes('停止') && !w.suspensionStatus.includes('なし')
  ).length;

  const filteredTempStays = useMemo(() => {
    if (tempStayCat === 'all') return T11_DATA.tempStayFacilities;
    return T11_DATA.tempStayFacilities.filter((t) => t.category === tempStayCat);
  }, [tempStayCat]);

  const tempStayCounts = useMemo(
    () => ({
      all: T11_DATA.tempStayFacilities.length,
      市: T11_DATA.tempStayFacilities.filter((t) => t.category === '市').length,
      都: T11_DATA.tempStayFacilities.filter((t) => t.category === '都').length,
      民間: T11_DATA.tempStayFacilities.filter((t) => t.category === '民間').length,
    }),
    []
  );

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>施設別現物備蓄: 未確認 (0/20)</span>
              <span aria-hidden="true">·</span>
              <span>市全域公表備蓄: 2026-07-01</span>
              <span aria-hidden="true">·</span>
              <span>給水拠点: 19箇所（工事停止 {suspendedCount}件）</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
              設備・防災倉庫・市全域備蓄・給水拠点
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
              個別避難所の実在庫数量は公開資料上で未確認のため、市全域の公表備蓄や給水拠点・倉庫面積を施設別に按分・合算せず、別データとして整理しています。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {(
              [
                { id: 'equipment', label: '20施設 設備・倉庫' },
                { id: 'city_stockpile', label: '市全域 公表備蓄・基準' },
                { id: 'water_stations', label: '給水拠点・停止(19件)' },
                { id: 'temp_stay', label: '一時滞在候補(17件)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'equipment' && (
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                対象20施設：防災倉庫・炊き出し・災害用トイレ・太陽光/蓄電池
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                富士森体育館の太陽光・蓄電池資料における同値2行は、別設備と確認できるまで合算せず記載しています。
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">施設名</th>
                    <th className="py-2.5 px-3">通常屋内 / 参考換算</th>
                    <th className="py-2.5 px-3">防災倉庫（面積・場所）</th>
                    <th className="py-2.5 px-3">実備蓄数量</th>
                    <th className="py-2.5 px-3">炊き出し能力</th>
                    <th className="py-2.5 px-3">災害用トイレ</th>
                    <th className="py-2.5 px-3">太陽光 / 蓄電池</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {T11_DATA.shelters.map((s) => (
                    <tr key={s.commonId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectShelterOnMap(s.commonId)}
                          className="font-semibold text-slate-900 hover:text-blue-700 hover:underline cursor-pointer"
                        >
                          {s.displayNo}. {s.name}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        <div>{s.normalSpaceLabel || '—'}</div>
                        <div className="text-[10px] font-mono-tabular text-slate-500">
                          {s.normalAreaRefPeople !== null && s.normalAreaRefPeople !== undefined
                            ? `参考換算 ${s.normalAreaRefPeople.toLocaleString()}人（非定員）`
                            : '参考換算 —'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {s.warehouse.floorAreaM2 !== null
                          ? `No.${s.warehouse.no} · ${s.warehouse.floorAreaM2}㎡`
                          : s.warehouse.no
                          ? `No.${s.warehouse.no}`
                          : '—'}
                        {s.warehouse.locationNote && (
                          <span className="block text-[10px] text-slate-500">
                            {s.warehouse.locationNote}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        未確認
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {s.cooking.mealsPerBatch !== null
                          ? `${s.cooking.mealsPerBatch.toLocaleString()}食 (${s.cooking.heatSource})`
                          : s.cooking.status || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {s.disasterToilet.status === '掲載あり'
                          ? `${s.disasterToilet.type} · 仮設${s.disasterToilet.tempUnits ?? '—'} / MH${s.disasterToilet.manholePorts ?? '—'}`
                          : s.disasterToilet.status || '未確認'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-700">
                        {s.solarRecords.length === 0 ? (
                          <span className="text-slate-400">未確認</span>
                        ) : (
                          s.solarRecords.map((sr, i) => (
                            <div key={i} className="whitespace-nowrap">
                              {sr.solarKw ?? '—'}kW / {sr.batteryKwh ?? '—'}kWh
                              {s.solarRecords.length > 1 && i === 1 && (
                                <span className="text-[10px] text-amber-700 ml-1">
                                  (別行・非合算)
                                </span>
                              )}
                            </div>
                          ))
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'city_stockpile' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    八王子市全域 公表備蓄（基準日：2026年7月1日）
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    飲料水はこの表の対象外です。施設別内訳は非公開のため、対象20施設への按分は行っていません。
                  </p>
                </div>
                {T11_DATA.cityStockpile[0]?.sourceUrl && (
                  <a
                    href={T11_DATA.cityStockpile[0].sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-700 hover:underline whitespace-nowrap"
                  >
                    <span>市備蓄公表PDF</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 divide-x divide-y divide-slate-100">
                {T11_DATA.cityStockpile.map((item) => (
                  <div key={item.item} className="p-4">
                    <div className="text-xs text-slate-500">{item.item}</div>
                    <div className="text-xl font-bold font-mono-tabular text-slate-900 mt-1">
                      {item.quantity.toLocaleString()}
                      <span className="text-xs font-normal text-slate-500 ml-1">
                        {item.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* City drinking-water docs (non-summed) */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  市公表の飲料水関連資料（4区分・非合算）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  資料間で対象範囲や重複の有無が異なるため合算しません。また、各避難所の施設内在庫には加えません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">資料</th>
                      <th className="py-2.5 px-3">記載対象</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">基準</th>
                      <th className="py-2.5 px-3 text-right">公表値</th>
                      <th className="py-2.5 px-4">取扱い上の注意</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.cityWaterDocs.map((doc, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {doc.sourceDoc}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800">{doc.subject}</td>
                        <td className="py-2.5 px-3 font-mono-tabular text-slate-600 whitespace-nowrap">
                          {doc.baseDate}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                          {doc.value.toLocaleString()} {doc.unit}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-500">
                          {doc.caution}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Stockpile standards */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  備蓄の必要量基準・運用区分（原典整理 6件）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  「家庭の備え」「国の地震調達計画」「八王子市風水害マニュアル（2026年7月）」では対象者・配布前提が異なります。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">区分 / 品目</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">基準値</th>
                      <th className="py-2.5 px-3">原典上の対象</th>
                      <th className="py-2.5 px-4">試算での注意</th>
                      <th className="py-2.5 px-3 text-right">原典</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.stockpileStandards.map((st, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{st.item}</div>
                          <div className="text-[11px] text-slate-500">{st.category}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                          {st.value !== null ? `${st.value} ${st.unit}` : '固定値なし'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{st.target}</td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-500 leading-snug">
                          {st.caution}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {st.sourceUrl && (
                            <a
                              href={st.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                            >
                              <span>資料</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Stockpile audit log 0/20 */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">
                  施設別備蓄の公開資料調査ログ（確認結果：0/20施設・在庫ゼロではない）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  対象20施設それぞれの学校・市・都・地区の公開資料を照合した確認記録です。PTA備蓄や地区防災計画は市の避難所在庫には採用していません。
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-4">対象 / 資料名</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">基準・時点</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">採用判定</th>
                      <th className="py-2.5 px-4">確認内容</th>
                      <th className="py-2.5 px-3 text-right">原典</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {T11_DATA.stockpileAuditLog.map((log, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{log.title}</div>
                          <div className="text-[11px] text-slate-500">{log.target}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap">
                          {log.baseDate || '—'}
                          {log.page && <span className="block text-slate-400">{log.page}</span>}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                          <span
                            className={
                              log.adoptionStatus === '採用不可'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }
                          >
                            {log.adoptionStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-600 leading-snug">
                          {log.finding}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {log.sourceUrl ? (
                            <a
                              href={log.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline text-[11px]"
                            >
                              <span>資料</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Out-of-scope reference: Nagaike Elementary */}
            <section className="bg-amber-50/50 border border-amber-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-amber-950">
                    参考例：長池小学校の公表備蓄（対象外・対象20施設への転用不可）
                  </h2>
                  <p className="text-[11px] text-amber-900 mt-0.5">
                    基準日 2024-09-30 の他地区参考事例です。対象20施設の備蓄推定・代替値としては使用しないでください。
                  </p>
                </div>
                {T11_DATA.nagaikeRefStockpile[0]?.sourceUrl && (
                  <a
                    href={T11_DATA.nagaikeRefStockpile[0].sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-amber-900 hover:underline whitespace-nowrap"
                  >
                    <span>参考PDF</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-x divide-y divide-amber-200/70">
                {T11_DATA.nagaikeRefStockpile.map((item) => (
                  <div key={item.item} className="p-3.5">
                    <div className="text-[11px] text-amber-900">{item.item}</div>
                    <div className="text-base font-bold font-mono-tabular text-amber-950 mt-0.5">
                      {item.quantity.toLocaleString()}
                      <span className="text-[11px] font-normal ml-0.5">{item.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === 'water_stations' && (
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                市内給水拠点（19箇所）と工事等による使用停止状況
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                東京都水道局データ（確保水量・配水容器は2025-03末基準、停止確認日2026-12-16）。各避難所の飲料水在庫とは別指標です。
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">都番号 / 拠点名</th>
                    <th className="py-2.5 px-3">所在地</th>
                    <th className="py-2.5 px-3 text-right">確保水量</th>
                    <th className="py-2.5 px-3 text-right">配水容器</th>
                    <th className="py-2.5 px-4">工事等停止一覧</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {T11_DATA.waterStations.map((ws) => {
                    const isStopped =
                      ws.suspensionStatus.includes('停止') &&
                      !ws.suspensionStatus.includes('なし');
                    return (
                      <tr
                        key={ws.no}
                        className={isStopped ? 'bg-amber-50/60' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className="font-mono-tabular text-slate-400 mr-1.5">
                            {ws.metroNo || ws.no}
                          </span>
                          <span className="font-semibold text-slate-900">{ws.name}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{ws.address}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800 whitespace-nowrap">
                          {ws.capacityM3 !== null
                            ? `${ws.capacityM3.toLocaleString()} m³`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                          {ws.containers !== null
                            ? `${ws.containers.toLocaleString()} 個`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={
                              isStopped
                                ? 'font-bold text-amber-800'
                                : 'text-slate-600'
                            }
                          >
                            {ws.suspensionStatus}
                          </span>
                          {isStopped && (ws.stopStart || ws.stopEnd) && (
                            <span className="block text-[10px] font-mono-tabular text-amber-800 mt-0.5">
                              {ws.stopStart} 〜 {ws.stopEnd}（予定）
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {tab === 'temp_stay' && (
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  八王子駅周辺 一時滞在施設候補（資料4-8・計17件）
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  帰宅困難者向けの周辺候補抜粋です（基準日2026-10-03、開設状況は未確認）。南多摩中等教育学校・八王子拓真高等学校は指定避難所20施設とも重複掲載されています。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'all', label: `すべて(${tempStayCounts.all})` },
                    { id: '市', label: `市(${tempStayCounts.市})` },
                    { id: '都', label: `都(${tempStayCounts.都})` },
                    { id: '民間', label: `民間(${tempStayCounts.民間})` },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTempStayCat(c.id)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      tempStayCat === c.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">区分 / 番号</th>
                    <th className="py-2.5 px-3">施設名</th>
                    <th className="py-2.5 px-3">所在地</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">指定避難所との重複</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">開設状況</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">基準日 / 出典</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTempStays.map((t, idx) => {
                    const isOverlap = Boolean(t.sameShelterId);
                    return (
                      <tr
                        key={`${t.category}-${t.docNo}-${idx}`}
                        className={isOverlap ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap text-slate-600">
                          <span className="font-semibold text-slate-900">{t.category}</span>
                          {t.docNo && (
                            <span className="font-mono-tabular text-slate-400 ml-1.5">
                              #{t.docNo}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {isOverlap ? (
                            <button
                              type="button"
                              onClick={() => onSelectShelterOnMap(t.sameShelterId)}
                              className="text-blue-700 hover:underline cursor-pointer text-left"
                            >
                              {t.name}
                            </button>
                          ) : (
                            t.name
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{t.address}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {isOverlap ? (
                            <span className="font-semibold text-blue-800">
                              20施設と重複（{t.sameShelterId}）
                            </span>
                          ) : (
                            <span className="text-slate-400">重複なし</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {t.openingStatus}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap">
                          {t.baseDate} · {t.sourceRef}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

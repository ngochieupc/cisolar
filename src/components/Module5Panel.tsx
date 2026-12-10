import React from "react";
import { ShieldCheck, RotateCcw, FileCode } from "lucide-react";
import { Module5State, ProjectProfileState, INITIAL_STATE } from "../types";
import { calculateModule5, Module1Results, Module2Results, Module3Results, CableResult } from "../utils/calculator";
import { CleanFormattedNumberInput } from "./CleanFormattedNumberInput";

interface Module5PanelProps {
  state: Module5State;
  profile?: ProjectProfileState;
  m1: Module1Results;
  m2: Module2Results;
  m3: Module3Results;
  m4: CableResult;
  onChange: (fields: Partial<Module5State>) => void;
}

export const Module5Panel: React.FC<Module5PanelProps> = ({ state, profile, m1, m2, m3, m4, onChange }) => {
  const safeProfile = profile || INITIAL_STATE.projectProfile;
  const result = calculateModule5(state);

  const handleReset = () => {
    onChange({
      soilResistivity: 100,
      electrodeLength: 2.5,
      electrodeDiameter: 0.016,
      electrodeCount: 6,
      electrodeSpacing: 3.0,
      targetEarthResistance: 4.0,
      earthingClass: "class_d_100",
      hasElb05Sec: true,
      safetyChecklist: {
        loto: true,
        voltageZeroCheck: true,
        temporaryEarthing: true,
        rcdInstalled: true,
        spdInstalled: true,
        pvDcWarningLabels: true,
        elbInstalled: true,
        freqCheck: true,
        phaseSeqCheck: true
      }
    });
  };

  const handleChecklistToggle = (key: keyof Module5State["safetyChecklist"]) => {
    const updated = { ...state.safetyChecklist, [key]: !state.safetyChecklist[key] };
    onChange({ safetyChecklist: updated });
  };

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800">
        <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <span>Module 5 — Bảo Vệ, Nối Đất &amp; An Toàn Điện</span>
        </h2>
        <p className="section-subtitle text-xs text-slate-600 dark:text-slate-400 mt-1 uppercase tracking-wider font-mono">
          CÔNG THỨC DWIGHT TÍNH ĐIỆN TRỞ NỐI ĐẤT · CHECKLIST AN TOÀN QCVN 25:2025/BCT · TỔNG HỢP HỆ THỐNG
        </p>
      </div>

      {/* Formula & Reference Card */}
      <div className="card bg-emerald-50 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-700/40 space-y-2">
        <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs uppercase font-mono">
          <FileCode className="w-4 h-4" />
          <span>Mẫu Công Thức &amp; Căn Cứ Tiêu Chuẩn (QCVN 25:2025/BCT - Thông Tư 41/2025/TT-BCT)</span>
        </div>
        <div className="text-xs text-slate-800 dark:text-slate-200 font-mono space-y-1">
          <div>• Điện trở cọc đơn (Dwight): <code className="text-emerald-800 dark:text-emerald-300 font-bold">R₁ = (ρ / 2πL) × [ln(4L/d) − 1]</code> = <strong className="text-emerald-700 dark:text-emerald-400">{result.singleElectrodeResistance.toFixed(2).replace(".", ",")} Ω</strong></div>
          <div>• Điện trở hệ thống n cọc: <code className="text-emerald-800 dark:text-emerald-300 font-bold">R_n = R₁ / (n × η)</code> = <strong className="text-emerald-700 dark:text-emerald-400">{result.totalEarthResistance.toFixed(2).replace(".", ",")} Ω</strong> (Mục tiêu: ≤ {state.targetEarthResistance} Ω)</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-700 dark:text-slate-300 uppercase">
            <span>Thông Số Nối Đất &amp; An Toàn</span>
          </div>

          <div className="space-y-4">
            <div className="input-group space-y-2">
              <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 block">Tiêu chuẩn Nối đất Thiết bị (JIS / TCVN)</label>
              <select
                className="inp text-xs font-bold text-sky-700 dark:text-sky-400"
                value={state.earthingClass || "class_d_100"}
                onChange={(e) => {
                  const cls = e.target.value as any;
                  let target = 100;
                  if (cls === "class_d_500") target = 500;
                  else if (cls === "class_d_100") target = state.hasElb05Sec ? 500 : 100;
                  else if (cls === "custom") target = state.targetEarthResistance || 4;
                  onChange({ earthingClass: cls, targetEarthResistance: target });
                }}
              >
                <option value="class_d_100">D種接地工事 (Class D tiêu chuẩn ≤ 100Ω)</option>
                <option value="class_d_500">D種接地工事 với ELB cắt ≤ 0,5s (≤ 500Ω)</option>
                <option value="custom">Tùy chỉnh mục tiêu (Custom Ω)</option>
              </select>

              {state.earthingClass === "class_d_100" && (
                <label className="flex items-center gap-2 pt-1 cursor-pointer text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                  <input
                    type="checkbox"
                    checked={state.hasElb05Sec}
                    onChange={(e) => {
                      const val = e.target.checked;
                      onChange({ hasElb05Sec: val, targetEarthResistance: val ? 500 : 100 });
                    }}
                    className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <span>Có ELB cắt ≤ 0,5s (Nâng mục tiêu lên 500Ω)</span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Điện trở suất đất ρ (Ω·m)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.soilResistivity}
                  min={10}
                  onChange={(val) => onChange({ soilResistivity: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Mục tiêu nối đất (Ω Max)</label>
                <CleanFormattedNumberInput
                  className={`inp ${state.earthingClass !== "custom" ? "opacity-75 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60" : ""}`}
                  value={state.targetEarthResistance}
                  min={0.5}
                  allowDecimals={true}
                  disabled={state.earthingClass !== "custom"}
                  onChange={(val) => onChange({ targetEarthResistance: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="input-group">
                <label className="input-label text-[10px] font-mono text-slate-700 dark:text-slate-300 mb-1 block">Chiều dài L (m)</label>
                <CleanFormattedNumberInput
                  className="inp text-xs"
                  value={state.electrodeLength}
                  min={1.0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ electrodeLength: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-[10px] font-mono text-slate-700 dark:text-slate-300 mb-1 block">Đường kính d (m)</label>
                <CleanFormattedNumberInput
                  className="inp text-xs"
                  value={state.electrodeDiameter}
                  min={0.01}
                  allowDecimals={true}
                  onChange={(val) => onChange({ electrodeDiameter: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-[10px] font-mono text-slate-700 dark:text-slate-300 mb-1 block">Số cọc (n)</label>
                <CleanFormattedNumberInput
                  className="inp text-xs"
                  value={state.electrodeCount}
                  min={1}
                  onChange={(val) => onChange({ electrodeCount: val })}
                />
              </div>
            </div>
          </div>

          <div className="divider opacity-50" />
          <div className="card-title text-xs font-semibold tracking-wider text-slate-700 dark:text-slate-300 uppercase">
            <span>Checklist An Toàn Thi Công (QCVN 25:2025)</span>
          </div>

          <div className="space-y-2 text-xs font-mono">
            {[
              { key: "loto" as const, label: "Quy trình Cắt điện – Khóa – Treo thẻ (LOTO)" },
              { key: "voltageZeroCheck" as const, label: "Thử hết điện / Kiểm tra không điện áp" },
              { key: "temporaryEarthing" as const, label: "Nối đất tạm thời tại công trường" },
              { key: "rcdInstalled" as const, label: "Trang bị thiết bị dòng rò RCD / RCCB" },
              { key: "spdInstalled" as const, label: "Lắp đặt chống sét lan truyền SPD (AC & DC)" },
              { key: "pvDcWarningLabels" as const, label: "Gắn nhãn cảnh báo nguy hiểm điện PV phía DC" },
              { key: "elbInstalled" as const, label: "Lắp đặt Relay chống rò ELB (Earth Leakage Breaker ≤ 0,5s)" },
              { key: "freqCheck" as const, label: "Kiểm tra tần số khu vực 50/60Hz" },
              { key: "phaseSeqCheck" as const, label: "Kiểm tra thứ tự pha trước khi đóng điện động cơ" }
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2.5 p-2 rounded bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900">
                <input
                  type="checkbox"
                  checked={state.safetyChecklist[item.key]}
                  onChange={() => handleChecklistToggle(item.key)}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
                <span className="text-slate-800 dark:text-slate-200">{item.label}</span>
              </label>
            ))}
          </div>

          <div className="btn-row flex gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button onClick={handleReset} className="btn btn-outline text-xs px-4 py-2 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi Phục Mặc Định</span>
            </button>
          </div>
        </div>

        {/* RESULTS PANEL */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="kpi-card cyan">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Điện trở 1 cọc đơn (R₁)</div>
              <div className="kpi-value cyan text-2xl font-bold font-display mt-1">{result.singleElectrodeResistance.toFixed(2).replace(".", ",")} Ω</div>
              <div className="kpi-sub mt-1">Công thức Dwight</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Điện trở {state.electrodeCount} cọc song song</div>
              <div className="kpi-value green text-2xl font-bold font-display mt-1">{result.totalEarthResistance.toFixed(2).replace(".", ",")} Ω</div>
              <div className="kpi-sub mt-1">{result.isEarthResistancePassed ? "ĐẠT MỤC TIÊU" : "CHƯA ĐẠT"}</div>
            </div>

            <div className="kpi-card purple">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Checklist An Toàn</div>
              <div className="kpi-value purple text-2xl font-bold font-display mt-1">{result.safetyChecklistPassedCount} / {result.totalChecklistCount} Mục</div>
              <div className="kpi-sub mt-1">Tuân thủ quy chuẩn QCVN 25</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Ngắn Mạch LV (I_sc)</div>
              <div className="kpi-value amber text-2xl font-bold font-display mt-1">{(safeProfile.transformerKva * 1000 / (Math.sqrt(3) * safeProfile.voltage * (safeProfile.transformerUkPercent / 100)) / 1000).toFixed(1).replace(".", ",")} kA</div>
              <div className="kpi-sub mt-1">Trạm {safeProfile.transformerKva} kVA</div>
            </div>
          </div>

          <div className="card space-y-3">
            <h3 className="card-title text-xs tracking-wider uppercase text-slate-700 dark:text-slate-300 flex justify-between items-center">
              <span>Bảng Tóm Tắt Kiểm Tra Hệ Thống Trọn Gói</span>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono font-bold">NGOCHIEUPC SOLAR v2.0</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="py-2 text-left text-[11px] font-mono font-semibold">Hạng mục</th>
                    <th className="py-2 text-center text-[11px] font-mono font-semibold">Module</th>
                    <th className="py-2 text-right text-[11px] font-mono font-semibold">Giá trị</th>
                    <th className="py-2 text-right text-[11px] font-mono font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Hệ số công suất Cosφ</td>
                    <td className="py-2 text-center text-xs font-mono text-sky-700 dark:text-sky-400">Module 1 &amp; 2</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{m1.powerFactor.toFixed(3).replace(".", ",")}</td>
                    <td className={`py-2 text-right text-xs font-mono font-bold ${m1.powerFactor >= 0.90 ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>{m1.powerFactor >= 0.90 ? "ĐẠT" : "CẦN BÙ"}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Tải Máy Biến Áp ({safeProfile.transformerKva} kVA)</td>
                    <td className="py-2 text-center text-xs font-mono text-sky-700 dark:text-sky-400">Module 1</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{m1.transformerLoadPercent.toFixed(1).replace(".", ",")}%</td>
                    <td className={`py-2 text-right text-xs font-mono font-bold ${m1.transformerLoadPercent <= 90 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>{m1.transformerLoadPercent <= 90 ? "ĐẠT" : "CẢNH BÁO"}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Tủ Tụ Bù Đề Xuất (+15%)</td>
                    <td className="py-2 text-center text-xs font-mono text-sky-700 dark:text-sky-400">Module 2</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{m2.proposedTotalKvar} kVAr</td>
                    <td className="py-2 text-right text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">ĐẠT</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Solar Rooftop Tối Ưu NPV</td>
                    <td className="py-2 text-center text-xs font-mono text-sky-700 dark:text-sky-400">Module 3</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{m3.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp</td>
                    <td className="py-2 text-right text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">ĐẠT TỐI ƯU</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Sụt áp cáp nguồn IEC</td>
                    <td className="py-2 text-center text-xs font-mono text-sky-700 dark:text-sky-400">Module 4</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{m4.voltageDropPercent.toFixed(2).replace(".", ",")}%</td>
                    <td className={`py-2 text-right text-xs font-mono font-bold ${m4.isPassed ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>{m4.isPassed ? "ĐẠT" : "CHƯA ĐẠT"}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Điện trở nối đất hệ thống</td>
                    <td className="py-2 text-center text-xs font-mono text-sky-700 dark:text-sky-400">Module 5</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{result.totalEarthResistance.toFixed(2).replace(".", ",")} Ω</td>
                    <td className={`py-2 text-right text-xs font-mono font-bold ${result.isEarthResistancePassed ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                      {result.isEarthResistancePassed ? "ĐẠT" : "CHƯA ĐẠT"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

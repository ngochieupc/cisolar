import React from "react";
import { Zap, RotateCcw, FileCode } from "lucide-react";
import { Module1State, ProjectProfileState, INITIAL_STATE } from "../types";
import { calculateModule1 } from "../utils/calculator";
import { MetricGauge } from "./MetricGauge";
import { CleanFormattedNumberInput } from "./CleanFormattedNumberInput";

interface Module1PanelProps {
  state: Module1State;
  profile?: ProjectProfileState;
  onChange: (fields: Partial<Module1State>) => void;
}

export const Module1Panel: React.FC<Module1PanelProps> = ({ state, profile, onChange }) => {
  const safeProfile = profile || INITIAL_STATE.projectProfile;
  const result = calculateModule1(state, safeProfile);

  const handleReset = () => {
    onChange({
      voltage: 380,
      inputMode: "currents",
      currentR: 100,
      currentS: 110,
      currentT: 105,
      activePowerKw: 58.7,
      apparentPowerKva: 69.1,
      cosphi: 0.85,
      transformerKva: 1000,
      useSystemLink: true
    });
  };

  const Imax = Math.max(state.currentR, state.currentS, state.currentT);
  const Imin = Math.min(state.currentR, state.currentS, state.currentT);
  const imbalance = result.avgCurrent > 0 ? ((Imax - Imin) / result.avgCurrent) * 100 : 0;

  const sampleP = result.activePowerKw || 30.9;
  const sampleCos = result.powerFactor || 0.85;
  const currentAt200V = (sampleP * 1000) / (Math.sqrt(3) * 200 * sampleCos);
  const currentAt380V = (sampleP * 1000) / (Math.sqrt(3) * 380 * sampleCos);
  const ratioVal = 380 / 200;

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <span>Module 1 — Kỹ Thuật Công Suất Điện 3 Pha</span>
          </h2>
          <p className="section-subtitle text-xs text-slate-700 dark:text-slate-300 mt-1 uppercase tracking-wider font-mono">
            3 PHƯƠNG ÁN NHẬP (DÒNG 3 PHA / P+COSφ / S+COSφ) · CÂN BẰNG PHA · DÒNG TRUNG TÍNH · TẢI MBA
          </p>
        </div>

        {/* System Link Switch */}
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-lg shadow-sm">
          <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">Liên kết Hồ sơ dự án:</span>
          <button
            type="button"
            aria-pressed={state.useSystemLink}
            onClick={() => onChange({ useSystemLink: !state.useSystemLink })}
            className={`choice-btn px-2.5 py-1 text-xs font-mono ${state.useSystemLink ? "choice-btn-active-green" : "choice-btn-idle"}`}
          >
            {state.useSystemLink ? "BẬT (Linked)" : "TẮT (Nhập tay)"}
          </button>
        </div>
      </div>

      {/* Formula & Reference Card */}
      <div className="card bg-sky-50 dark:bg-sky-950/25 border-sky-300 dark:border-sky-700/40 space-y-2">
        <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300 font-bold text-xs uppercase font-mono">
          <FileCode className="w-4 h-4" />
          <span>Mẫu Công Thức &amp; Căn Cứ Tiêu Chuẩn (QCVN QTĐ-8 &amp; JIS C 3301 / JEAC 8001)</span>
        </div>
        <div className="text-xs text-slate-800 dark:text-slate-200 font-mono space-y-1">
          <div>• Công thức P: <code className="text-sky-800 dark:text-sky-300 font-bold">P = √3 × U × I_avg × Cosφ</code> = √3 × {state.useSystemLink ? safeProfile.voltage : state.voltage}V × {result.avgCurrent.toFixed(1).replace(".", ",")}A × {result.powerFactor} = <strong className="text-emerald-700 dark:text-emerald-400">{result.activePowerKw.toFixed(1).replace(".", ",")} kW</strong></div>
          <div>• Công thức S: <code className="text-sky-800 dark:text-sky-300 font-bold">S = √3 × U × I_avg</code> = <strong className="text-emerald-700 dark:text-emerald-400">{result.apparentPowerKva.toFixed(1).replace(".", ",")} kVA</strong></div>
          {safeProfile.systemType === "3P3W" ? (
            <div className="text-amber-800 dark:text-amber-300 font-medium">• Lưu ý hệ 3P3W Nhật Bản (Tam giác không trung tính): Dòng trung tính I_N = 0 (N/A). Dòng dây bằng dòng pha (Id = Ip).</div>
          ) : (
            <div>• Dòng trung tính (120°): <code className="text-sky-800 dark:text-sky-300 font-bold">I_N = √(I_R² + I_S² + I_T² - I_R·I_S - I_S·I_T - I_T·I_R)</code> = <strong className="text-sky-800 dark:text-sky-300">{result.neutralCurrentA.toFixed(1).replace(".", ",")} A</strong></div>
          )}
          <div className="text-slate-700 dark:text-sky-200 pt-1 border-t border-sky-200 dark:border-sky-900/40">
            • So sánh nhanh VN (380V 3P4W) vs Nhật Bản (200V 3P3W): Cùng công suất P, hệ 200V có dòng điện lớn hơn ~1,9 lần (380/200), yêu cầu chọn tiết diện cáp và MCCB lớn hơn tương ứng.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-800 dark:text-slate-200 uppercase flex justify-between items-center">
            <span>Dữ Liệu Đầu Vào</span>
            <span className="text-[11px] text-sky-800 dark:text-sky-300 font-mono">
              {state.useSystemLink ? "Đang lấy từ Hồ sơ dự án" : "Chế độ Nhập tay độc lập"}
            </span>
          </div>

          <div className="space-y-4">
            <div className="input-group">
              <label className="input-label flex justify-between text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5">
                <span>Phương án nhập liệu tải</span>
              </label>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Phương án nhập liệu tải">
                {[
                  { id: "currents", label: "1. Dòng R/S/T" },
                  { id: "power", label: "2. P + Cosφ" },
                  { id: "apparent", label: "3. S + Cosφ" }
                ].map((m) => {
                  const isActive = state.inputMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onChange({ inputMode: m.id as any })}
                      className={`choice-btn py-2 px-2 text-xs font-mono ${isActive ? "choice-btn-active" : "choice-btn-idle"}`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {!state.useSystemLink && (
              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label flex justify-between text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">
                    <span>Điện áp dây (U)</span>
                  </label>
                  <select
                    className="inp"
                    value={state.voltage}
                    onChange={(e) => onChange({ voltage: parseInt(e.target.value) })}
                  >
                    <option value="380">380 V</option>
                    <option value="400">400 V</option>
                    <option value="415">415 V</option>
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label flex justify-between text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">
                    <span>Công suất MBA (kVA)</span>
                  </label>
                  <CleanFormattedNumberInput
                    className="inp"
                    value={state.transformerKva}
                    min={0}
                    onChange={(val) => onChange({ transformerKva: val })}
                  />
                </div>
              </div>
            )}

            {state.inputMode === "currents" && (
              <div className="grid grid-cols-3 gap-3">
                <div className="input-group">
                  <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Pha R (A)</label>
                  <CleanFormattedNumberInput
                    className="inp"
                    value={state.currentR}
                    min={0}
                    allowDecimals={true}
                    onChange={(val) => onChange({ currentR: val })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Pha S (A)</label>
                  <CleanFormattedNumberInput
                    className="inp"
                    value={state.currentS}
                    min={0}
                    allowDecimals={true}
                    onChange={(val) => onChange({ currentS: val })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Pha T (A)</label>
                  <CleanFormattedNumberInput
                    className="inp"
                    value={state.currentT}
                    min={0}
                    allowDecimals={true}
                    onChange={(val) => onChange({ currentT: val })}
                  />
                </div>
              </div>
            )}

            {state.inputMode === "power" && (
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Công suất tác dụng P (kW)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.activePowerKw}
                  min={0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ activePowerKw: val })}
                />
              </div>
            )}

            {state.inputMode === "apparent" && (
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Công suất biểu kiến S (kVA)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.apparentPowerKva}
                  min={0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ apparentPowerKva: val })}
                />
              </div>
            )}

            <div className="input-group">
              <label className="input-label flex justify-between text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Hệ số công suất (Cosφ)</span>
              </label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.cosphi}
                min={0.1}
                max={1.0}
                allowDecimals={true}
                onChange={(val) => onChange({ cosphi: val })}
              />
            </div>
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
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Công Suất Tác Dụng (P)</div>
              <div className="kpi-value cyan text-2xl font-bold font-display mt-1">{result.activePowerKw.toFixed(1).replace(".", ",")} kW</div>
              <div className="kpi-sub mt-1">Công suất hữu ích</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Công Suất Biểu Kiến (S)</div>
              <div className="kpi-value green text-2xl font-bold font-display mt-1">{result.apparentPowerKva.toFixed(1).replace(".", ",")} kVA</div>
              <div className="kpi-sub mt-1">Tải biểu kiến trạm MBA</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Công Suất Phản Kháng (Q)</div>
              <div className="kpi-value amber text-2xl font-bold font-display mt-1">{result.reactivePowerKvar.toFixed(1).replace(".", ",")} kVAr</div>
              <div className="kpi-sub mt-1">Yêu cầu bù phản kháng</div>
            </div>

            {safeProfile.systemType === "3P3W" ? (
              <div className="kpi-card purple flex flex-col justify-center">
                <div className="kpi-label text-[10px] uppercase tracking-wider font-mono text-purple-700 dark:text-purple-300">Dòng Trung Tính (3P3W)</div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 font-mono">Không có dây trung tính</div>
                <div className="kpi-sub mt-1">Hệ 3P3W tam giác — không tính dòng trung tính</div>
              </div>
            ) : (
              <div className="kpi-card purple">
                <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Dòng Trung Tính (I_N)</div>
                <div className="kpi-value purple text-2xl font-bold font-display mt-1">{result.neutralCurrentA.toFixed(1).replace(".", ",")} A</div>
                <div className="kpi-sub mt-1">Giả định lệch góc 120°</div>
              </div>
            )}
          </div>

          {/* Dynamic VN vs Japan Comparison Box */}
          <div className="card bg-slate-50 dark:bg-slate-900/80 border-sky-300 dark:border-sky-600/40 space-y-3 font-mono text-xs">
            <div className="font-bold text-sky-800 dark:text-sky-400 uppercase">So Sánh Dòng Điện Thực Tế (VN 380V vs Nhật Bản 200V)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white dark:bg-slate-950 p-2.5 rounded border border-slate-200 dark:border-slate-800">
                <div className="text-slate-700 dark:text-slate-300 text-[11px]">Tại 200V (Nhật Bản):</div>
                <div className="text-emerald-700 dark:text-emerald-400 font-bold text-base mt-0.5">I ≈ {currentAt200V.toFixed(1).replace(".", ",")} A</div>
                <div className="text-[10px] text-slate-700 dark:text-slate-300 mt-0.5">P = {sampleP.toFixed(1).replace(".", ",")} kW, cosφ = {sampleCos}</div>
              </div>
              <div className="bg-white dark:bg-slate-950 p-2.5 rounded border border-slate-200 dark:border-slate-800">
                <div className="text-slate-700 dark:text-slate-300 text-[11px]">Tại 380V (Việt Nam):</div>
                <div className="text-sky-700 dark:text-sky-400 font-bold text-base mt-0.5">I ≈ {currentAt380V.toFixed(1).replace(".", ",")} A</div>
                <div className="text-[10px] text-slate-700 dark:text-slate-300 mt-0.5">Cùng công suất P &amp; cosφ</div>
              </div>
              <div className="bg-white dark:bg-slate-950 p-2.5 rounded border border-slate-200 dark:border-slate-800">
                <div className="text-slate-700 dark:text-slate-300 text-[11px]">Tỉ lệ dòng điện:</div>
                <div className="text-amber-700 dark:text-amber-400 font-bold text-base mt-0.5">≈ {ratioVal.toFixed(2).replace(".", ",")} lần</div>
                <div className="text-[10px] text-slate-700 dark:text-slate-300 mt-0.5">Cáp &amp; MCCB cần chọn lớn hơn</div>
              </div>
            </div>
            <div className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-slate-800 pt-2">
              <strong className="text-amber-800 dark:text-amber-300">Lưu ý kỹ thuật điện Nhật Bản:</strong> Điện áp duy trì tại điểm cấp điện theo Luật Điện lực Nhật Bản là 202V ±20V (182–222V). Do dòng điện cao hơn ~1,9 lần so với hệ 380V, kỹ sư EPC bắt buộc chọn tiết diện cáp lực và định mức MCCB lớn hơn tương ứng, không dùng lẫn thiết bị 380V.
            </div>
          </div>

          <div className="card space-y-4">
            <h3 className="card-title text-xs tracking-wider uppercase text-slate-700 dark:text-slate-300">Tải MBA &amp; Ngắn Mạch Lưới</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <MetricGauge
                value={result.transformerLoadPercent}
                min={0}
                max={120}
                title="Mức mang tải MBA định danh"
                unit="%"
                type="mba"
              />
              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-200 dark:border-slate-700/50">
                  <span className="text-slate-700 dark:text-slate-300">Dòng điện pha trung bình:</span>
                  <span className="text-sky-700 dark:text-sky-400 font-bold">{result.avgCurrent.toFixed(1).replace(".", ",")} A</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-200 dark:border-slate-700/50">
                  <span className="text-slate-700 dark:text-slate-300">Độ mất cân bằng pha:</span>
                  <span className={imbalance > 15 ? "text-rose-700 dark:text-rose-400 font-bold" : "text-emerald-700 dark:text-emerald-400 font-bold"}>{imbalance.toFixed(1).replace(".", ",")}%</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-700 dark:text-slate-300">Dòng ngắn mạch LV (I_sc):</span>
                  <span className="text-amber-700 dark:text-amber-400 font-bold">{result.estimatedIscKa.toFixed(1).replace(".", ",")} kA</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from "react";
import { BatteryCharging, RotateCcw, AlertTriangle, CheckCircle2, FileCode, Cpu, ShieldAlert } from "lucide-react";
import { Module2State, ProjectProfileState, INITIAL_STATE } from "../types";
import { calculateModule2, Module1Results } from "../utils/calculator";
import { Bar } from "react-chartjs-2";
import { CleanFormattedNumberInput } from "./CleanFormattedNumberInput";

interface Module2PanelProps {
  state: Module2State;
  profile?: ProjectProfileState;
  m1Result?: Module1Results;
  onChange: (fields: Partial<Module2State>) => void;
}

export const Module2Panel: React.FC<Module2PanelProps> = ({ state, profile, m1Result, onChange }) => {
  const safeProfile = profile || INITIAL_STATE.projectProfile;
  const result = calculateModule2(state, m1Result, safeProfile);

  const handleReset = () => {
    onChange({
      loadKw: 250,
      currentPf: 0.78,
      targetPf: 0.95,
      voltage: 380,
      capacitorVoltageRating: 400,
      minLoadKw: 50,
      thdPercent: 5.0,
      hasDetunedReactor: true,
      selectedStepSize: 25,
      ctRatioPrimary: 600,
      ctRatioSecondary: 5,
      existingCapKvar: 200,
      existingCapSteps: 8,
      useSystemLink: true
    });
  };

  const isDark = typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false;
  const labelColor = isDark ? "#cbd5e1" : "#334155";
  const gridLineColor = isDark ? "#23354e" : "#e2e8f0";

  const barChartData = {
    labels: ["Cosφ₁ Hiện Trạng", "Cosφ Với Tủ Hiện Hữu", "Cosφ₂ Đạt Mục Tiêu"],
    datasets: [
      {
        data: [result.underCompensatedPf, result.existingResultingPf, result.compensatedPf],
        backgroundColor: ["rgba(225, 29, 72, 0.7)", "rgba(217, 119, 6, 0.75)", "rgba(5, 150, 105, 0.75)"],
        borderColor: ["#e11d48", "#d97706", "#059669"],
        borderWidth: 2,
        borderRadius: 4,
        barThickness: 42,
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        min: 0.4,
        max: 1.05,
        grid: { color: gridLineColor },
        ticks: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11 } }
      },
      x: {
        grid: { display: false },
        ticks: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11, weight: "bold" as const } }
      }
    }
  };

  const isCapMbaHealthy = result.proposedCapToMbaPercent >= 25 && result.proposedCapToMbaPercent <= 50;

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BatteryCharging className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Module 2 — Tủ Tụ Bù Cosφ, Đánh Giá Tủ Hiện Hữu &amp; C/K Relay</span>
          </h2>
          <p className="section-subtitle text-xs text-slate-600 dark:text-slate-400 mt-1 uppercase tracking-wider font-mono">
            HIỆU CHỈNH (U/U_đm)² + DỰ PHÒNG 15% · IEC 60831 MCCB ≥ 1,35×I_TỤ · CỘNG HƯỞNG HÀI · TT 15/2014/TT-BCT
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 px-3 py-1.5 rounded-lg shadow-sm">
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">Liên kết hệ thống:</span>
          <button
            onClick={() => onChange({ useSystemLink: !state.useSystemLink })}
            className={`px-2.5 py-1 rounded text-xs font-bold font-mono transition-colors cursor-pointer ${state.useSystemLink ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200"}`}
          >
            {state.useSystemLink ? "BẬT (Linked)" : "TẮT (Nhập tay)"}
          </button>
        </div>
      </div>

      {/* Formula & Reference Card */}
      <div className="card bg-emerald-50 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-700/40 space-y-2">
        <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs uppercase font-mono">
          <FileCode className="w-4 h-4" />
          <span>Mẫu Công Thức &amp; Căn Cứ Tiêu Chuẩn (Thông Tư 15/2014/TT-BCT &amp; IEC 60831)</span>
        </div>
        <div className="text-xs text-slate-800 dark:text-slate-200 font-mono space-y-1">
          <div>• Dung lượng bù: <code className="text-emerald-800 dark:text-emerald-300 font-bold">Qb = P × (tanφ₁ − tanφ₂) / (U / U_đm)²</code> = <strong className="text-emerald-700 dark:text-emerald-400">{result.requiredKvar.toFixed(1).replace(".", ",")} kVAr</strong> (Vận hành: {result.theoreticalKvar.toFixed(1).replace(".", ",")} kVAr; thêm 15% dự phòng: <strong>{result.proposedRequiredWithReserveKvar.toFixed(1).replace(".", ",")} kVAr</strong>).</div>
          <div>• Hệ số C/K Relay: <code className="text-emerald-800 dark:text-emerald-300 font-bold">C/K = I_c1 / (CT_p / CT_s)</code> = <strong className="text-emerald-700 dark:text-emerald-400">{result.ckRatio.toFixed(3).replace(".", ",")}</strong> · Phạt EVN khi Cosφ &lt; 0,90; mục tiêu thiết kế: <strong>{result.effectiveTargetPf.toFixed(2).replace(".", ",")}</strong>.</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-700 dark:text-slate-300 uppercase">
            <span>Thông Số Tải &amp; Tủ Tụ Bù</span>
          </div>

          <div className="space-y-4">
            <div className="input-group">
              <label className="input-label flex justify-between text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Công suất tải tác dụng P (kW)</span>
                {state.useSystemLink && <span className="text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">[Lấy từ Module 1]</span>}
              </label>
              <CleanFormattedNumberInput
                className={`inp ${state.useSystemLink ? "opacity-75 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60" : ""}`}
                value={state.useSystemLink && m1Result ? m1Result.activePowerKw : state.loadKw}
                min={1}
                allowDecimals={true}
                disabled={state.useSystemLink}
                onChange={(val) => onChange({ loadKw: val })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 flex justify-between items-center">
                  <span>Cosφ Hiện Trạng</span>
                  {state.useSystemLink && <span className="text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">[Từ M1]</span>}
                </label>
                <CleanFormattedNumberInput
                  className={`inp ${state.useSystemLink ? "opacity-75 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60" : ""}`}
                  value={state.useSystemLink && m1Result ? m1Result.powerFactor : state.currentPf}
                  min={0.1}
                  max={0.99}
                  allowDecimals={true}
                  disabled={state.useSystemLink}
                  onChange={(val) => onChange({ currentPf: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Cosφ Mục Tiêu</label>
                <CleanFormattedNumberInput
                  className={`inp ${state.useSystemLink ? "opacity-75 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60" : ""}`}
                  value={state.useSystemLink ? safeProfile.targetCosphi : state.targetPf}
                  min={0.5}
                  max={1.0}
                  allowDecimals={true}
                  disabled={state.useSystemLink}
                  onChange={(val) => onChange({ targetPf: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Điện áp định mức Tụ</label>
                <select
                  className="inp"
                  value={state.capacitorVoltageRating}
                  onChange={(e) => onChange({ capacitorVoltageRating: parseInt(e.target.value) })}
                >
                  <option value="220">220 V (Chuẩn hệ Nhật 200V)</option>
                  <option value="230">230 V (Tụ Nhật JIS)</option>
                  <option value="240">240 V (Tụ 240V)</option>
                  <option value="400">400 V (Chuẩn lưới 380V)</option>
                  <option value="440">440 V (Chống quá áp)</option>
                  <option value="480">480 V (Tải sóng hài)</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Cuộn kháng lọc sóng hài</label>
                <select
                  className="inp"
                  value={state.detunedReactorPercent || 7}
                  onChange={(e) => onChange({ detunedReactorPercent: parseInt(e.target.value) })}
                >
                  <option value="6">6% (Phổ biến hệ Nhật 200V/60Hz)</option>
                  <option value="7">7% (Tiêu chuẩn IEC chống cộng hưởng)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Cỡ Block Tụ / Cấp (kVAr)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.selectedStepSize}
                  min={5}
                  onChange={(val) => onChange({ selectedStepSize: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Sóng hài THD%</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.thdPercent}
                  min={0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ thdPercent: val })}
                />
              </div>
            </div>

            {/* Existing Capacitor Bank Inputs */}
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="text-xs font-bold font-mono uppercase text-sky-800 dark:text-sky-300">
                Thông Số Tủ Tụ Bù Hiện Hữu Tại Nhà Máy
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="input-group">
                  <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1 block">Tổng dung lượng hiện hữu (kVAr)</label>
                  <CleanFormattedNumberInput
                    className="inp"
                    value={state.existingCapKvar ?? 200}
                    min={0}
                    allowDecimals={true}
                    onChange={(val) => onChange({ existingCapKvar: val })}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1 block">Số cấp tủ hiện hữu</label>
                  <CleanFormattedNumberInput
                    className="inp"
                    value={state.existingCapSteps ?? 8}
                    min={0}
                    max={24}
                    onChange={(val) => onChange({ existingCapSteps: val })}
                  />
                </div>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Tải tối thiểu ban đêm Pmin (kW)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.minLoadKw}
                min={0}
                onChange={(val) => onChange({ minLoadKw: val })}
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
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Qb Lý Thuyết (Vận Hành)</div>
              <div className="kpi-value cyan text-2xl font-bold font-display mt-1">{result.theoreticalKvar.toFixed(1).replace(".", ",")} kVAr</div>
              <div className="kpi-sub mt-1">Tại điện áp lưới {result.effectiveVoltage}V</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Qb Định Mức Cần Lắp</div>
              <div className="kpi-value green text-2xl font-bold font-display mt-1">{result.requiredKvar.toFixed(1).replace(".", ",")} kVAr</div>
              <div className="kpi-sub mt-1">Hiệu chỉnh (U/Uđm)² tại tụ {result.capVoltageRating}V</div>
            </div>

            <div className="kpi-card purple">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Tủ Đề Xuất (+15% Dự Phòng)</div>
              <div className="kpi-value purple text-2xl font-bold font-display mt-1">{result.proposedTotalKvar} kVAr</div>
              <div className="kpi-sub mt-1">{result.proposedStepCount} cấp × {result.proposedStepSizeKvar} kVAr</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Cosφ Sau Bù Mục Tiêu</div>
              <div className="kpi-value amber text-2xl font-bold font-display mt-1">{result.compensatedPf.toFixed(3).replace(".", ",")}</div>
              <div className="kpi-sub mt-1">C/K Relay APFC: <strong>{result.ckRatio.toFixed(3).replace(".", ",")}</strong></div>
            </div>
          </div>

          {/* Proposed Cabinet for Transformer S_mba Card */}
          <div className="card border-sky-300 dark:border-sky-700/50 bg-sky-50/70 dark:bg-sky-950/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200 dark:border-sky-800/60 pb-2">
              <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300 font-bold text-xs uppercase font-mono">
                <Cpu className="w-4 h-4" />
                <span>Đề Xuất Tủ Tụ Bù Theo Trạm Biến Áp S_mba = {safeProfile.transformerKva} kVA</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded font-mono ${isCapMbaHealthy ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300" : "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300"}`}>
                Q_tủ / S_mba = {result.proposedCapToMbaPercent.toFixed(1).replace(".", ",")}% {isCapMbaHealthy ? "(Chuẩn 25–50%)" : "(Tham chiếu 25–50%)"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">Tải trạm MBA</div>
                <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {result.loadKva.toFixed(1).replace(".", ",")} kVA ({result.transformerLoadPercent.toFixed(1).replace(".", ",")}%)
                </div>
              </div>

              <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">Cấu hình tủ đề xuất</div>
                <div className="font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {result.proposedTotalKvar} kVAr ({result.proposedStepCount}×{result.proposedStepSizeKvar}kVAr)
                </div>
              </div>

              <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">MCCB tổng tủ (≥1,35·I_tụ)</div>
                <div className="font-bold text-sky-700 dark:text-sky-400 mt-0.5">
                  {result.recommendedMccbIn} A (I_tụ = {result.proposedCapCurrentA.toFixed(1).replace(".", ",")}A)
                </div>
              </div>

              <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">Tăng áp đóng hết tụ (ΔU)</div>
                <div className="font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                  +{result.voltageRisePercent.toFixed(2).replace(".", ",")}% (S_sc={result.shortCircuitMva.toFixed(1).replace(".", ",")} MVA)
                </div>
              </div>

              <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">Bậc cộng hưởng hài h_r</div>
                <div className="font-bold text-purple-700 dark:text-purple-300 mt-0.5">
                  h_r ≈ {result.harmonicResonanceOrder.toFixed(1).replace(".", ",")}
                </div>
              </div>

              <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">Biến dòng CT APFC đề xuất</div>
                <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {result.recommendedApfcCtPrimary} / 5 A
                </div>
              </div>
            </div>

            {result.needsDetunedReactor && (
              <div className="text-xs font-mono text-amber-800 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700/60 px-3 py-2 rounded">
                <ShieldAlert className="w-3.5 h-3.5 inline mr-1.5" />
                Khuyến nghị lắp cuộn kháng lọc sóng hài <strong>{state.detunedReactorPercent || 7}%</strong> (h_r ≈ {result.harmonicResonanceOrder.toFixed(1).replace(".", ",")}, THD = {state.thdPercent}%) để bảo vệ tụ và tránh cộng hưởng bậc 5/7.
              </div>
            )}
          </div>

          {/* Existing Capacitor Bank Evaluation Card */}
          <div className={`card space-y-2 border ${result.existingStatus === "thiếu" ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800" : result.existingStatus === "dư" ? "bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800" : "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800"}`}>
            <div className="flex flex-wrap justify-between items-center gap-2">
              <span className="font-bold text-xs uppercase font-mono text-slate-900 dark:text-slate-100">
                Đánh Giá Tủ Tụ Bù Hiện Hữu ({result.existingCapKvar} kVAr / {result.existingCapSteps} cấp)
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase font-mono ${result.existingStatus === "thiếu" ? "bg-rose-600 text-white" : result.existingStatus === "dư" ? "bg-amber-600 text-white" : "bg-emerald-600 text-white"}`}>
                Kết luận: {result.existingStatus.toUpperCase()}
              </span>
            </div>

            <div className="text-xs font-mono text-slate-800 dark:text-slate-200 space-y-1">
              <div>
                • Công suất bù thực tế tại {result.effectiveVoltage}V: <strong>{result.existingEffectiveKvar.toFixed(1).replace(".", ",")} kVAr</strong> → Cosφ đạt được: <strong className={result.existingResultingPf < 0.9 ? "text-rose-700 dark:text-rose-400" : "text-amber-700 dark:text-amber-300"}>{result.existingResultingPf.toFixed(3).replace(".", ",")}</strong> (Mục tiêu: {result.effectiveTargetPf.toFixed(2).replace(".", ",")}, TT 15/2014 ≥ 0,90).
              </div>
              {result.existingStatus === "thiếu" ? (
                <div className="text-rose-800 dark:text-rose-300 font-bold">
                  • Cần bổ sung tối thiểu ~{Math.max(0, result.existingShortageVsTargetKvar).toFixed(1).replace(".", ",")} kVAr để đạt Cosφ {result.effectiveTargetPf.toFixed(2).replace(".", ",")}, hoặc bổ sung <strong>{Math.max(0, result.existingShortageVsProposedKvar).toFixed(0)} kVAr</strong> để đạt tủ đề xuất {result.proposedTotalKvar} kVAr (đã gồm 15% dự phòng).
                </div>
              ) : result.existingStatus === "dư" ? (
                <div className="text-amber-800 dark:text-amber-300 font-bold">
                  • Công suất lắp đặt đang dư {Math.abs(result.existingShortageVsProposedKvar).toFixed(0)} kVAr so với tủ đề xuất. Cài đặt APFC giới hạn cấp đóng tránh quá bù ban đêm.
                </div>
              ) : (
                <div className="text-emerald-800 dark:text-emerald-300 font-bold">
                  • Tủ hiện hữu đáp ứng đủ nhu cầu bù phản kháng mục tiêu Cosφ ≥ {result.effectiveTargetPf.toFixed(2).replace(".", ",")}.
                </div>
              )}
            </div>
          </div>

          <div className="card space-y-4">
            <h3 className="card-title text-xs tracking-wider uppercase text-slate-700 dark:text-slate-300">So Sánh Hệ Số Cosφ Hiện Trạng, Tủ Hiện Hữu &amp; Mục Tiêu</h3>
            <div className="h-[200px] relative">
              <Bar {...{ key: "m2-bar", data: barChartData, options: barChartOptions } as any} />
            </div>

            {result.hasOvercompensationRisk ? (
              <div className="alert bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 p-3 rounded font-mono text-xs leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>CẢNH BÁO QUÁ BÙ: Dung lượng tụ lớn so với tải tối thiểu ban đêm (Pmin). Cần cài đặt rơ le chế độ tự động ngắt hoặc chia nhỏ cấp tụ.</span>
              </div>
            ) : (
              <div className="alert bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 p-3 rounded font-mono text-xs leading-relaxed flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>HỆ THỐNG AN TOÀN: Bù phản kháng chính xác, không gây phát ngược công suất phản kháng hoặc quá áp tự bù.</span>
              </div>
            )}

            <div className="text-xs leading-relaxed rounded-lg border border-sky-300 dark:border-sky-700/50 bg-sky-50 dark:bg-sky-950/25 text-sky-900 dark:text-sky-200 px-3 py-2 font-mono">
              Lưu ý tiêu chuẩn JIS C 4901 &amp; IEC 60831: Tần số 50/60Hz ảnh hưởng dung lượng tụ theo catalogue; Q thực tế hiệu chỉnh theo (U / Uđm)².
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

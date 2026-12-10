import React from "react";
import { ShieldCheck, RotateCcw, FileCode, Sun, Factory, CheckCircle2, AlertTriangle } from "lucide-react";
import { Module5State, ProjectProfileState, INITIAL_STATE, FactoryEarthingStandard } from "../types";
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
  const isJapanesePreset = (safeProfile.systemPreset || "vn_380").startsWith("jp_");

  const handleReset = () => {
    onChange({
      solarSoilResistivity: 100,
      solarElectrodeLength: 2.5,
      solarElectrodeDiameter: 0.016,
      solarElectrodeCount: 6,
      solarTargetResistance: 4.0,
      solarFrameGrounded: true,
      solarInverterGrounded: true,
      solarSpdGrounded: true,
      soilResistivity: 100,
      electrodeLength: 2.5,
      electrodeDiameter: 0.016,
      electrodeCount: 6,
      electrodeSpacing: 3.0,
      targetEarthResistance: isJapanesePreset ? 100 : 4.0,
      earthingClass: isJapanesePreset ? "class_d_100" : "vn_4",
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

  const handleFactoryStandardChange = (cls: FactoryEarthingStandard) => {
    let target = state.targetEarthResistance || 4.0;
    if (cls === "vn_4") target = 4.0;
    else if (cls === "vn_1") target = 1.0;
    else if (cls === "vn_10") target = 10.0;
    else if (cls === "class_d_100") target = 100;
    else if (cls === "class_d_500") target = 500;
    onChange({ earthingClass: cls, targetEarthResistance: target });
  };

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800">
        <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <span>Module 5 — Nối Đất &amp; An Toàn Điện (Tách Riêng Solar PV &amp; Nhà Máy)</span>
        </h2>
        <p className="section-subtitle text-xs text-slate-700 dark:text-slate-300 mt-1 uppercase tracking-wider font-mono">
          (A) HỆ SOLAR PV (≤ 4Ω · TCVN 7447-7-712) · (B) HỆ NHÀ MÁY (QCVN 25:2025/BCT · PE/PEN) · TỔNG HỢP EPC
        </p>
      </div>

      {/* Formula & Reference Card */}
      <div className="card bg-emerald-50 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-700/40 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs uppercase font-mono">
          <span className="flex items-center gap-2">
            <FileCode className="w-4 h-4" />
            <span>Công Thức Dwight &amp; Quy Chuẩn Áp Dụng (QCVN 25:2025/BCT · TCVN 7447-7-712)</span>
          </span>
          <span className="text-[11px] bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 text-slate-800 dark:text-slate-200">
            Hệ điện hiện tại: {safeProfile.voltage}V / {safeProfile.frequency || 50}Hz ({safeProfile.systemType})
          </span>
        </div>
        <div className="text-xs text-slate-800 dark:text-slate-200 font-mono space-y-1">
          <div>
            • Cọc đơn: <code className="text-emerald-800 dark:text-emerald-300 font-bold">R₁ = (ρ / 2πL) × [ln(4L/d) − 1]</code> · Hệ n cọc song song: <code className="text-emerald-800 dark:text-emerald-300 font-bold">R_n = R₁ / (n × η)</code> (η = 0,82)
          </div>
          <div className="flex flex-wrap gap-4 pt-1">
            <span>
              (a) Nối đất <strong>Solar PV</strong>:{" "}
              <strong className={result.isSolarSystemPassed ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>
                {result.solarTotalEarthResistance.toFixed(2).replace(".", ",")} Ω (Mục tiêu ≤ {result.solarTargetEarthResistance.toFixed(1).replace(".", ",")} Ω) — {result.isSolarSystemPassed ? "ĐẠT" : "KHÔNG ĐẠT"}
              </strong>
            </span>
            <span>
              (b) Nối đất <strong>Nhà máy</strong>:{" "}
              <strong className={result.isFactoryEarthResistancePassed ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>
                {result.factoryTotalEarthResistance.toFixed(2).replace(".", ",")} Ω (Mục tiêu ≤ {result.factoryTargetEarthResistance} Ω) — {result.isFactoryEarthResistancePassed ? "ĐẠT" : "KHÔNG ĐẠT"}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* TWO SEPARATE EARTHING SYSTEMS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* (a) HỆ THỐNG ĐIỆN MẶT TRỜI (SOLAR PV) */}
        <div className="card space-y-4 border-amber-300 dark:border-amber-700/60">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-900 dark:text-slate-100">
                (a) Hệ Thống Điện Mặt Trời (Solar PV)
              </h3>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded text-xs font-mono font-bold border flex items-center gap-1 ${
                result.isSolarSystemPassed
                  ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-400 dark:border-emerald-700"
                  : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-400 dark:border-rose-700"
              }`}
            >
              {result.isSolarSystemPassed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{result.isSolarSystemPassed ? "ĐẠT (≤ 4 Ω)" : "KHÔNG ĐẠT"}</span>
            </span>
          </div>

          <div className="p-2.5 rounded bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 text-[11px] font-mono text-slate-800 dark:text-slate-200 leading-relaxed">
            <strong>Căn cứ tiêu chuẩn PV:</strong> TCVN 7447-7-712:2019 (IEC 60364-7-712), QCVN 25:2025/BCT &amp; yêu cầu kỹ thuật của hãng sản xuất Inverter — Bắt buộc nối đất khung giàn tấm pin/kết cấu, vỏ Inverter, chống sét lan truyền SPD DC/AC với mục tiêu điện trở nối đất <strong>≤ 4 Ω</strong>.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1 block">Điện trở suất đất Solar ρ (Ω·m)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.solarSoilResistivity ?? state.soilResistivity ?? 100}
                min={10}
                onChange={(val) => onChange({ solarSoilResistivity: val })}
              />
            </div>

            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1 block">Mục tiêu nối đất Solar (Ω ≤ 4)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.solarTargetResistance ?? 4.0}
                min={0.5}
                max={4.0}
                allowDecimals={true}
                onChange={(val) => onChange({ solarTargetResistance: Math.min(4.0, Math.max(0.5, val)) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="input-group">
              <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Dài cọc L (m)</label>
              <CleanFormattedNumberInput
                className="inp text-xs"
                value={state.solarElectrodeLength ?? state.electrodeLength ?? 2.5}
                min={1.0}
                allowDecimals={true}
                onChange={(val) => onChange({ solarElectrodeLength: val })}
              />
            </div>

            <div className="input-group">
              <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Đường kính d (m)</label>
              <CleanFormattedNumberInput
                className="inp text-xs"
                value={state.solarElectrodeDiameter ?? state.electrodeDiameter ?? 0.016}
                min={0.01}
                allowDecimals={true}
                onChange={(val) => onChange({ solarElectrodeDiameter: val })}
              />
            </div>

            <div className="input-group">
              <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Số cọc Solar (n)</label>
              <CleanFormattedNumberInput
                className="inp text-xs"
                value={state.solarElectrodeCount ?? state.electrodeCount ?? 6}
                min={1}
                onChange={(val) => onChange({ solarElectrodeCount: val })}
              />
            </div>
          </div>

          <div className="space-y-1.5 text-xs font-mono">
            <div className="font-bold text-slate-800 dark:text-slate-200 text-[11px] uppercase">Hạng mục nối đất &amp; chống sét bắt buộc hệ PV:</div>
            <label className="flex items-center gap-2 p-2 rounded bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={state.solarFrameGrounded ?? true}
                onChange={(e) => onChange({ solarFrameGrounded: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
              <span className="text-slate-800 dark:text-slate-200">Nối đất khung tấm pin &amp; kết cấu rail/giá đỡ (dây Cu/Zn ≥ 6 mm²)</span>
            </label>
            <label className="flex items-center gap-2 p-2 rounded bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={state.solarInverterGrounded ?? true}
                onChange={(e) => onChange({ solarInverterGrounded: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
              <span className="text-slate-800 dark:text-slate-200">Nối đất vỏ Inverter DC/AC &amp; thanh đẳng thế PE</span>
            </label>
            <label className="flex items-center gap-2 p-2 rounded bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={state.solarSpdGrounded ?? true}
                onChange={(e) => onChange({ solarSpdGrounded: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
              <span className="text-slate-800 dark:text-slate-200">Nối đất chống sét lan truyền SPD phía DC (1000/1500V) &amp; AC Type I+II</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="kpi-card cyan">
              <div className="kpi-label text-[10px]">1 cọc đơn Solar (R₁)</div>
              <div className="kpi-value cyan text-xl font-bold font-display mt-0.5">
                {result.solarSingleElectrodeResistance.toFixed(2).replace(".", ",")} Ω
              </div>
            </div>
            <div className={`kpi-card ${result.isSolarSystemPassed ? "green" : "amber"}`}>
              <div className="kpi-label text-[10px]">Hệ thống Solar ({state.solarElectrodeCount ?? state.electrodeCount} cọc)</div>
              <div className={`kpi-value ${result.isSolarSystemPassed ? "green" : "amber"} text-xl font-bold font-display mt-0.5`}>
                {result.solarTotalEarthResistance.toFixed(2).replace(".", ",")} Ω
              </div>
            </div>
          </div>

          <div
            className={`p-2.5 rounded border text-xs font-mono font-semibold ${
              result.isSolarSystemPassed
                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200"
                : "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200"
            }`}
          >
            <strong>Kết luận Solar PV:</strong> {result.solarRecommendationText}
          </div>
        </div>

        {/* (b) HỆ THỐNG ĐIỆN NHÀ MÁY (TRẠM BIẾN ÁP, TỦ ĐIỆN, PE/PEN) */}
        <div className="card space-y-4 border-sky-300 dark:border-sky-700/60">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Factory className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-900 dark:text-slate-100">
                (b) Hệ Thống Điện Nhà Máy (TBA, Tủ Điện, PE/PEN)
              </h3>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded text-xs font-mono font-bold border flex items-center gap-1 ${
                result.isFactoryEarthResistancePassed
                  ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-400 dark:border-emerald-700"
                  : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-400 dark:border-rose-700"
              }`}
            >
              {result.isFactoryEarthResistancePassed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{result.isFactoryEarthResistancePassed ? `ĐẠT (≤ ${result.factoryTargetEarthResistance} Ω)` : "KHÔNG ĐẠT"}</span>
            </span>
          </div>

          <div className="p-2.5 rounded bg-sky-50 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-800/50 text-[11px] font-mono text-slate-800 dark:text-slate-200 leading-relaxed">
            <strong>Căn cứ tiêu chuẩn Nhà máy:</strong> QCVN 25:2025/BCT, QCVN QTĐ-8:2010/BCT &amp; TCVN 4756:1989 — Nối đất trung tính trạm biến áp, vỏ tủ điện MSB/DB, dây bảo vệ PE/PEN. Mặc định Việt Nam 380V/400V 50Hz mục tiêu <strong>≤ 4 Ω</strong> (hệ Nhật 200V chỉ dùng khi chọn preset Nhật).
          </div>

          <div className="input-group space-y-1.5">
            <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 block">
              Tiêu chuẩn nối đất Nhà máy (VN mặc định / Tùy chọn Nhật)
            </label>
            <select
              aria-label="Tiêu chuẩn nối đất Nhà máy"
              className="inp text-xs font-bold text-sky-800 dark:text-sky-300"
              value={state.earthingClass || "vn_4"}
              onChange={(e) => handleFactoryStandardChange(e.target.value as FactoryEarthingStandard)}
            >
              <option value="vn_4">Việt Nam — Trạm biến áp &amp; Tủ điện / PE-PEN (≤ 4 Ω — QCVN 25:2025/BCT)</option>
              <option value="vn_1">Việt Nam — Trạm công suất lớn / Thiết bị nhạy cảm (≤ 1 Ω)</option>
              <option value="vn_10">Việt Nam — Nối đất lặp lại dây trung tính PEN hạ áp (≤ 10 Ω)</option>
              <option value="class_d_100">Tùy chọn Nhật Bản — D種接地工事 Class D (≤ 100 Ω — JIS)</option>
              <option value="class_d_500">Tùy chọn Nhật Bản — Class D có ELB cắt ≤ 0,5s (≤ 500 Ω)</option>
              <option value="custom">Tùy chỉnh mục tiêu (Custom Ω)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1 block">Điện trở suất đất Nhà máy ρ (Ω·m)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.soilResistivity}
                min={10}
                onChange={(val) => onChange({ soilResistivity: val })}
              />
            </div>

            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1 block">Mục tiêu Nhà máy (Ω Max)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={result.factoryTargetEarthResistance}
                min={0.5}
                allowDecimals={true}
                disabled={state.earthingClass !== "custom"}
                onChange={(val) => onChange({ targetEarthResistance: val })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="input-group">
              <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Dài cọc L (m)</label>
              <CleanFormattedNumberInput
                className="inp text-xs"
                value={state.electrodeLength}
                min={1.0}
                allowDecimals={true}
                onChange={(val) => onChange({ electrodeLength: val })}
              />
            </div>

            <div className="input-group">
              <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Đường kính d (m)</label>
              <CleanFormattedNumberInput
                className="inp text-xs"
                value={state.electrodeDiameter}
                min={0.01}
                allowDecimals={true}
                onChange={(val) => onChange({ electrodeDiameter: val })}
              />
            </div>

            <div className="input-group">
              <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Số cọc Nhà máy (n)</label>
              <CleanFormattedNumberInput
                className="inp text-xs"
                value={state.electrodeCount}
                min={1}
                onChange={(val) => onChange({ electrodeCount: val })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="kpi-card cyan">
              <div className="kpi-label text-[10px]">1 cọc đơn Nhà máy (R₁)</div>
              <div className="kpi-value cyan text-xl font-bold font-display mt-0.5">
                {result.factorySingleElectrodeResistance.toFixed(2).replace(".", ",")} Ω
              </div>
            </div>
            <div className={`kpi-card ${result.isFactoryEarthResistancePassed ? "green" : "amber"}`}>
              <div className="kpi-label text-[10px]">Hệ thống Nhà máy ({state.electrodeCount} cọc)</div>
              <div className={`kpi-value ${result.isFactoryEarthResistancePassed ? "green" : "amber"} text-xl font-bold font-display mt-0.5`}>
                {result.factoryTotalEarthResistance.toFixed(2).replace(".", ",")} Ω
              </div>
            </div>
          </div>

          <div
            className={`p-2.5 rounded border text-xs font-mono font-semibold ${
              result.isFactoryEarthResistancePassed
                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200"
                : "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200"
            }`}
          >
            <strong>Kết luận Nhà máy:</strong> {result.factoryRecommendationText}
          </div>
        </div>
      </div>

      {/* SAFETY CHECKLIST + SUMMARY TABLE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-xs font-semibold tracking-wider text-slate-800 dark:text-slate-200 uppercase flex justify-between items-center">
            <span>Checklist An Toàn Thi Công (QCVN 25:2025)</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-mono font-bold">
              {result.safetyChecklistPassedCount}/{result.totalChecklistCount} Mục
            </span>
          </div>

          <div className="space-y-2 text-xs font-mono">
            {[
              { key: "loto" as const, label: "Quy trình Cắt điện – Khóa – Treo thẻ (LOTO)" },
              { key: "voltageZeroCheck" as const, label: "Thử hết điện / Kiểm tra không điện áp" },
              { key: "temporaryEarthing" as const, label: "Nối đất tạm thời tại công trường" },
              { key: "rcdInstalled" as const, label: "Trang bị thiết bị dòng rò RCD / RCCB" },
              { key: "spdInstalled" as const, label: "Lắp đặt chống sét lan truyền SPD (AC & DC)" },
              { key: "pvDcWarningLabels" as const, label: "Gắn nhãn cảnh báo nguy hiểm điện PV phía DC" },
              { key: "elbInstalled" as const, label: "Lắp đặt Relay chống rò ELB (≤ 0,5s)" },
              { key: "freqCheck" as const, label: "Kiểm tra tần số lưới 50/60Hz" },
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

          <div className="btn-row flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={handleReset} className="btn btn-outline text-xs px-4 py-2 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi Phục Mặc Định</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="kpi-card purple">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Checklist An Toàn</div>
              <div className="kpi-value purple text-2xl font-bold font-display mt-1">{result.safetyChecklistPassedCount} / {result.totalChecklistCount} Mục</div>
              <div className="kpi-sub mt-1">Tuân thủ quy chuẩn QCVN 25</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Ngắn Mạch LV (I_sc)</div>
              <div className="kpi-value amber text-2xl font-bold font-display mt-1">{(safeProfile.transformerKva * 1000 / (Math.sqrt(3) * safeProfile.voltage * (safeProfile.transformerUkPercent / 100)) / 1000).toFixed(1).replace(".", ",")} kA</div>
              <div className="kpi-sub mt-1">Trạm {safeProfile.transformerKva} kVA ({safeProfile.voltage}V)</div>
            </div>
          </div>

          <div className="card space-y-3">
            <h3 className="card-title text-xs tracking-wider uppercase text-slate-800 dark:text-slate-200 flex justify-between items-center">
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
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Solar Rooftop Tối Ưu NPV ({m3.provinceName})</td>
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
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Nối đất Hệ Solar PV (Mục tiêu ≤ {result.solarTargetEarthResistance} Ω)</td>
                    <td className="py-2 text-center text-xs font-mono text-amber-700 dark:text-amber-400">Module 5a</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{result.solarTotalEarthResistance.toFixed(2).replace(".", ",")} Ω</td>
                    <td className={`py-2 text-right text-xs font-mono font-bold ${result.isSolarSystemPassed ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                      {result.isSolarSystemPassed ? "ĐẠT" : "KHÔNG ĐẠT"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-xs font-mono text-slate-800 dark:text-slate-200">Nối đất Hệ Nhà máy PE/PEN (Mục tiêu ≤ {result.factoryTargetEarthResistance} Ω)</td>
                    <td className="py-2 text-center text-xs font-mono text-sky-700 dark:text-sky-400">Module 5b</td>
                    <td className="py-2 text-right text-xs font-mono text-slate-900 dark:text-slate-100">{result.factoryTotalEarthResistance.toFixed(2).replace(".", ",")} Ω</td>
                    <td className={`py-2 text-right text-xs font-mono font-bold ${result.isFactoryEarthResistancePassed ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                      {result.isFactoryEarthResistancePassed ? "ĐẠT" : "KHÔNG ĐẠT"}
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

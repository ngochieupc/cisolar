import React from "react";
import { Sun, RotateCcw, AlertTriangle, CheckCircle2, FileCode, Maximize2, Layers, MapPin, BarChart3 } from "lucide-react";
import { Module3State, ProjectProfileState, SOLAR_PANELS, INITIAL_STATE } from "../types";
import { calculateModule3, generateLoadSolarCurves, Module1Results } from "../utils/calculator";
import { Line, Bar } from "react-chartjs-2";
import { CleanFormattedNumberInput } from "./CleanFormattedNumberInput";
import { useIsDarkMode } from "../utils/useIsDarkMode";
import { VN_PROVINCE_PVOUT_2026, EVN_PVOUT_SOURCE_NOTE, getProvincePvoutById } from "../data/vnPvout2026";
import { formatVndCompact, formatVndFull, formatVndPerKwpCompact } from "../utils/formatCurrency";

interface Module3PanelProps {
  state: Module3State;
  profile?: ProjectProfileState;
  m1Result?: Module1Results;
  onChange: (fields: Partial<Module3State>) => void;
}

export const Module3Panel: React.FC<Module3PanelProps> = ({ state, profile, m1Result, onChange }) => {
  const safeProfile = profile || INITIAL_STATE.projectProfile;
  const linkedAvgKw = state.useSystemLink && m1Result ? m1Result.activePowerKw : undefined;
  const result = calculateModule3(state, linkedAvgKw, safeProfile);

  const radiationMode: "pvout_province" | "psh_manual" = state.radiationMode === "psh_manual" ? "psh_manual" : "pvout_province";
  const selectedProvince = getProvincePvoutById(state.provinceId);

  const sizingMode = state.roofSizingMode ?? "dimensions";
  const roofType = state.roofType ?? "metal";
  const currentLengthM = state.roofLengthM ?? 50;
  const currentWidthM = state.roofWidthM ?? 50;
  const layout = result.roofLayout;

  const handleProvinceChange = (provinceId: string) => {
    const prov = getProvincePvoutById(provinceId);
    onChange({ provinceId: prov.id, region: prov.region });
  };

  const handleReset = () => {
    onChange({
      radiationMode: "pvout_province",
      provinceId: "ho-chi-minh",
      region: "south",
      peakSunHours: 5.0,
      performanceRatio: 0.80,
      daytimeAvgLoadKw: 350,
      daytimeMinLoadKw: 150,
      operatingDaysPerYear: 300,
      roofAreaSqM: 2500,
      roofLengthM: 50,
      roofWidthM: 50,
      roofSizingMode: "dimensions",
      roofSetbackM: 0.6,
      panelGapMm: 20,
      walkwayWidthM: 0.6,
      concreteTiltDeg: 12,
      usableRoofRatio: 0.75,
      roofType: "metal",
      operationMode: "zero_export",
      surplusFeedinRateVnd: 844.8,
      electricityRateVnd: 2200,
      installationCostPerKwpVnd: 13500000,
      selectedPanelId: "longi-650-x10",
      dcAcRatio: 1.15,
      useSystemLink: true
    });
  };

  const effectiveAvgLoadKw = linkedAvgKw ?? state.daytimeAvgLoadKw;
  const hourlyCurves = generateLoadSolarCurves(state, result.recSolarPowerKwp, effectiveAvgLoadKw);
  const hours_label = hourlyCurves.map(r => r.hour);
  const solarGenData = hourlyCurves.map(r => r.solarGenKw);
  const loadData = hourlyCurves.map(r => r.loadKw);
  const actualAbsorbedSolar = hourlyCurves.map(r => r.actualSolarUsedKw);

  const isDark = useIsDarkMode();
  const labelColor = isDark ? "#e2e8f0" : "#1e293b";
  const gridLineColor = isDark ? "#2c4160" : "#e2e8f0";

  const lineChartData1 = {
    labels: hours_label,
    datasets: [
      {
        label: "Tải ban ngày làm việc (kW)",
        data: loadData,
        borderColor: "#d97706",
        backgroundColor: "rgba(217, 119, 6, 0.08)",
        tension: 0.35,
        borderWidth: 2,
        fill: true,
      },
      {
        label: "Phát Solar AC tiềm năng (kW)",
        data: solarGenData,
        borderColor: "#0284c7",
        borderDash: [4, 4],
        tension: 0.35,
        borderWidth: 2,
        fill: false,
      },
      {
        label: "Hấp thụ thực tế (kW)",
        data: actualAbsorbedSolar,
        borderColor: "#059669",
        backgroundColor: "rgba(5, 150, 105, 0.14)",
        tension: 0.35,
        borderWidth: 2.5,
        fill: true,
      }
    ]
  };

  const lineChartOptions1 = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11, weight: "bold" as const } } }
    },
    scales: {
      y: { grid: { color: gridLineColor }, ticks: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11 } } },
      x: { grid: { display: false }, ticks: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11 } } }
    }
  };

  // 12-Month PVout Chart (Sản lượng Ai & Trần bán dư 50% Ai)
  const monthlyBarData = {
    labels: result.monthlyBreakdown.map(m => m.label),
    datasets: [
      {
        label: "Sản lượng Ai = PVout × kWp (MWh)",
        data: result.monthlyBreakdown.map(m => Number((m.generationKwh / 1000).toFixed(2))),
        backgroundColor: isDark ? "rgba(56, 189, 248, 0.8)" : "rgba(2, 132, 199, 0.85)",
        borderRadius: 4,
      },
      {
        label: "Trần bán dư 50% Ai (MWh)",
        data: result.monthlyBreakdown.map(m => Number((m.surplusCap50Kwh / 1000).toFixed(2))),
        backgroundColor: isDark ? "rgba(251, 191, 36, 0.78)" : "rgba(217, 119, 6, 0.82)",
        borderRadius: 4,
      }
    ]
  };

  const monthlyBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11, weight: "bold" as const } } }
    },
    scales: {
      y: {
        grid: { color: gridLineColor },
        ticks: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11 } },
        title: { display: true, text: "Sản lượng (MWh/tháng)", color: labelColor, font: { size: 11, weight: "bold" as const } }
      },
      x: {
        grid: { display: false },
        ticks: { color: labelColor, font: { family: "Inter, system-ui, sans-serif", size: 11 } }
      }
    }
  };

  const controllingBadgeStyle =
    result.controllingFactor === "roof"
      ? "bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-400 dark:border-amber-700"
      : result.controllingFactor === "transformer"
        ? "bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300 border-sky-400 dark:border-sky-700"
        : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border-emerald-400 dark:border-emerald-700";

  const totalSelfConsumedMwh = result.annualSelfConsumedKwh / 1000;
  const totalExcessMwh = result.annualClippedOrSurplusKwh / 1000;
  const totalGenerationMwh = result.generationYearlyKwh / 1000;

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <span>Module 3 — Quy Hoạch Solar Rooftop Tự Sản Tự Tiêu</span>
          </h2>
          <p className="section-subtitle text-xs text-slate-700 dark:text-slate-300 mt-1 uppercase tracking-wider font-mono">
            BỨC XẠ PVout 34 TỈNH EVN 2026 · LAYOUT MÁI THỰC TẾ · GIỚI HẠN MBA (TT 05/2025/TT-BCT)
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-lg shadow-sm">
          <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">Liên kết Hồ sơ:</span>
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

      {/* Warning if min load > avg load */}
      {result.hasMinExceedsAvgWarning && (
        <div className="alert bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-start gap-2.5 font-mono text-xs font-bold">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <span>
            CẢNH BÁO DỮ LIỆU: Tải tối thiểu ban ngày ({state.daytimeMinLoadKw.toLocaleString("vi-VN")} kW) đang lớn hơn tải trung bình ban ngày ({effectiveAvgLoadKw.toFixed(1).replace(".", ",")} kW). Vui lòng kiểm tra lại giá trị đầu vào!
          </span>
        </div>
      )}

      {/* Formula & Controlling Factor Card */}
      <div className="card bg-amber-50 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700/40 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-bold text-xs uppercase font-mono">
            <FileCode className="w-4 h-4" />
            <span>Nguyên Tắc Chọn Công Suất Nhà Máy &amp; Căn Cứ Pháp Lý (TT 05/2025/TT-BCT &amp; NĐ 58/2025)</span>
          </div>
          <span className={`px-2.5 py-0.5 rounded border text-[11px] font-mono font-bold ${controllingBadgeStyle}`}>
            Khống chế: {result.controllingFactorLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-mono">
          <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded p-2">
            <div className="text-[10px] uppercase text-slate-700 dark:text-slate-300 font-semibold">1. Cơ sở Tải TB Ban Ngày</div>
            <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {result.loadBasisKw.toFixed(1).replace(".", ",")} kW ({state.operatingDaysPerYear ?? 300} ngày LV)
            </div>
            <div className="text-[10px] text-slate-700 dark:text-slate-300 mt-0.5">Tải min {state.daytimeMinLoadKw} kW chỉ tính ngày nghỉ</div>
          </div>

          <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded p-2">
            <div className="text-[10px] uppercase text-slate-700 dark:text-slate-300 font-semibold">2. Giới hạn Mái Thực Tế</div>
            <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {result.areaLimitKwp.toFixed(1).replace(".", ",")} kWp ({layout.maxPanels.toLocaleString("vi-VN")} tấm)
            </div>
            <div className="text-[10px] text-slate-700 dark:text-slate-300 mt-0.5">
              {layout.sizingMode === "dimensions"
                ? `${layout.cols}×${layout.rows} · ${layout.chosenOrientationLabel}`
                : `${Math.round(layout.effectiveUsableRatio * 100)}% diện tích`}
            </div>
          </div>

          <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded p-2">
            <div className="text-[10px] uppercase text-slate-700 dark:text-slate-300 font-semibold">3. Giới hạn MBA (TT 05/2025)</div>
            <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Trần DC {result.mbaLimitDcKwp.toFixed(1).replace(".", ",")} kWp (S_mba {safeProfile.transformerKva} kVA)
            </div>
            <div className="text-[10px] text-slate-700 dark:text-slate-300 mt-0.5">AC Inverter ≤ {safeProfile.transformerKva} kW (DC/AC {(state.dcAcRatio ?? 1.15).toFixed(2).replace(".", ",")})</div>
          </div>
        </div>

        <div className="text-xs text-slate-800 dark:text-slate-200 font-mono space-y-1">
          <div>• <strong>Kết luận khống chế:</strong> {result.controllingFactorDetail}</div>
          <div>• <strong>Tấm pin đang chọn:</strong> {result.selectedPanel?.brand} {result.selectedPanel?.model} ({result.selectedPanel?.powerWp}Wp · {result.selectedPanel?.dimensions} · {result.selectedPanel?.area.toFixed(3).replace(".", ",")} m² · {result.selectedPanel?.efficiency}% · {result.selectedPanel?.weight} kg).</div>
          <div>• <strong>{EVN_PVOUT_SOURCE_NOTE}</strong></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-800 dark:text-slate-200 uppercase">
            <span>Thông Số Bức Xạ PVout, Mặt Bằng Mái &amp; Vận Hành</span>
          </div>

          <div className="space-y-4">
            {/* RADIATION SOURCE MODE & 34 PROVINCE SELECTOR */}
            <div className="p-3 rounded-lg bg-sky-50/70 dark:bg-slate-900/70 border border-sky-300 dark:border-sky-700/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="input-label text-xs font-mono text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Dữ Liệu Bức Xạ Mặt Trời</span>
                </label>
                <div className="flex gap-1 text-[11px] font-mono" role="group" aria-label="Chế độ tính bức xạ Solar">
                  <button
                    type="button"
                    aria-pressed={radiationMode === "pvout_province"}
                    onClick={() => onChange({ radiationMode: "pvout_province" })}
                    className={`choice-btn px-2.5 py-1 ${radiationMode === "pvout_province" ? "choice-btn-active" : "choice-btn-idle"}`}
                  >
                    PVout Tỉnh EVN 2026
                  </button>
                  <button
                    type="button"
                    aria-pressed={radiationMode === "psh_manual"}
                    onClick={() => onChange({ radiationMode: "psh_manual" })}
                    className={`choice-btn px-2.5 py-1 ${radiationMode === "psh_manual" ? "choice-btn-active" : "choice-btn-idle"}`}
                  >
                    Nhập tay PSH / PR
                  </button>
                </div>
              </div>

              {radiationMode === "pvout_province" ? (
                <div className="space-y-2">
                  <div className="input-group">
                    <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1 block">
                      Chọn Tỉnh / Thành Phố (34 tỉnh — Bảng EVN 2026)
                    </label>
                    <select
                      aria-label="Chọn Tỉnh Thành phố PVout EVN 2026"
                      className="inp text-xs font-bold text-sky-900 dark:text-sky-200"
                      value={selectedProvince.id}
                      onChange={(e) => handleProvinceChange(e.target.value)}
                    >
                      {VN_PROVINCE_PVOUT_2026.map((prov) => (
                        <option key={prov.id} value={prov.id}>
                          {prov.name} — {prov.annualPvout.toLocaleString("vi-VN")} kWh/kWp/năm
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-xs">
                      <div className="text-[10px] text-slate-700 dark:text-slate-300">PVout năm ({selectedProvince.name})</div>
                      <div className="font-bold text-sky-700 dark:text-sky-300 text-sm">
                        {selectedProvince.annualPvout.toLocaleString("vi-VN")} kWh/kWp/năm
                      </div>
                    </div>
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Ngày vận hành / năm</label>
                      <CleanFormattedNumberInput
                        className="inp"
                        value={state.operatingDaysPerYear ?? 300}
                        min={1}
                        max={365}
                        onChange={(val) => onChange({ operatingDaysPerYear: val })}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div className="input-group">
                    <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Giờ nắng PSH (h)</label>
                    <CleanFormattedNumberInput
                      className="inp"
                      value={state.peakSunHours}
                      min={2.0}
                      max={8.0}
                      allowDecimals={true}
                      onChange={(val) => onChange({ peakSunHours: val })}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Hiệu suất PR</label>
                    <CleanFormattedNumberInput
                      className="inp"
                      value={state.performanceRatio}
                      min={0.5}
                      max={0.95}
                      allowDecimals={true}
                      onChange={(val) => onChange({ performanceRatio: val })}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Ngày VH / năm</label>
                    <CleanFormattedNumberInput
                      className="inp"
                      value={state.operatingDaysPerYear ?? 300}
                      min={1}
                      max={365}
                      onChange={(val) => onChange({ operatingDaysPerYear: val })}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">
                  Tải TB ban ngày (kW)
                  {state.useSystemLink && m1Result && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold ml-1">[Từ M1]</span>
                  )}
                </label>
                <CleanFormattedNumberInput
                  className="inp"
                  key={state.useSystemLink && m1Result ? "linked-m1-" + m1Result.activePowerKw : "manual"}
                  value={effectiveAvgLoadKw}
                  min={1}
                  allowDecimals={true}
                  disabled={Boolean(state.useSystemLink && m1Result)}
                  onChange={(val) => { if (!(state.useSystemLink && m1Result)) onChange({ daytimeAvgLoadKw: val }); }}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Tải tối thiểu / ngày nghỉ (kW)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.daytimeMinLoadKw}
                  min={0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ daytimeMinLoadKw: val })}
                />
              </div>
            </div>

            {/* ROOF GEOMETRY & LAYOUT SECTION */}
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Bố Trí Mặt Bằng Mái</span>
                </span>
                <div className="flex gap-1 text-[11px] font-mono" role="group" aria-label="Chế độ nhập mái">
                  <button
                    type="button"
                    aria-pressed={sizingMode === "dimensions"}
                    onClick={() => onChange({ roofSizingMode: "dimensions", roofAreaSqM: currentLengthM * currentWidthM })}
                    className={`choice-btn px-2.5 py-1 ${sizingMode === "dimensions" ? "choice-btn-active" : "choice-btn-idle"}`}
                  >
                    Dài × Rộng
                  </button>
                  <button
                    type="button"
                    aria-pressed={sizingMode === "area"}
                    onClick={() => onChange({ roofSizingMode: "area" })}
                    className={`choice-btn px-2.5 py-1 ${sizingMode === "area" ? "choice-btn-active" : "choice-btn-idle"}`}
                  >
                    Diện tích + %
                  </button>
                </div>
              </div>

              {sizingMode === "dimensions" ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Dài mái (m)</label>
                      <CleanFormattedNumberInput
                        className="inp"
                        value={currentLengthM}
                        min={4}
                        allowDecimals={true}
                        onChange={(val) => onChange({ roofLengthM: val, roofAreaSqM: Number((val * currentWidthM).toFixed(1)) })}
                      />
                    </div>
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Rộng mái (m)</label>
                      <CleanFormattedNumberInput
                        className="inp"
                        value={currentWidthM}
                        min={4}
                        allowDecimals={true}
                        onChange={(val) => onChange({ roofWidthM: val, roofAreaSqM: Number((currentLengthM * val).toFixed(1)) })}
                      />
                    </div>
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Diện tích (m²)</label>
                      <div className="inp bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono flex items-center">
                        {Math.round(currentLengthM * currentWidthM).toLocaleString("vi-VN")}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Loại mái lắp đặt</label>
                      <select
                        className="inp text-xs"
                        value={roofType}
                        onChange={(e) => onChange({ roofType: e.target.value as any })}
                      >
                        <option value="metal">Mái tôn áp mái (Flush)</option>
                        <option value="concrete">Mái bằng bê tông (Đặt nghiêng)</option>
                        <option value="deck">Mái sảnh / Kết cấu thép</option>
                      </select>
                    </div>
                    {roofType === "concrete" ? (
                      <div className="input-group">
                        <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Góc nghiêng giàn (°)</label>
                        <CleanFormattedNumberInput
                          className="inp"
                          value={state.concreteTiltDeg ?? 12}
                          min={3}
                          max={35}
                          allowDecimals={true}
                          onChange={(val) => onChange({ concreteTiltDeg: val })}
                        />
                      </div>
                    ) : (
                      <div className="input-group">
                        <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Tỷ lệ dùng được (tự tính)</label>
                        <div className="inp bg-slate-200 dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 font-bold font-mono flex items-center">
                          {(layout.effectiveUsableRatio * 100).toFixed(1).replace(".", ",")}%
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Lùi biên (m)</label>
                      <CleanFormattedNumberInput
                        className="inp"
                        value={state.roofSetbackM ?? 0.6}
                        min={0}
                        max={3}
                        allowDecimals={true}
                        onChange={(val) => onChange({ roofSetbackM: val })}
                      />
                    </div>
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Khe hở (mm)</label>
                      <CleanFormattedNumberInput
                        className="inp"
                        value={state.panelGapMm ?? 20}
                        min={0}
                        max={100}
                        onChange={(val) => onChange({ panelGapMm: val })}
                      />
                    </div>
                    <div className="input-group">
                      <label className="input-label text-[11px] font-mono text-slate-800 dark:text-slate-200 mb-1 block">Lối đi (m)</label>
                      <CleanFormattedNumberInput
                        className="inp"
                        value={state.walkwayWidthM ?? 0.6}
                        min={0}
                        max={2}
                        allowDecimals={true}
                        onChange={(val) => onChange({ walkwayWidthM: val })}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="input-group">
                    <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Diện tích mái (m²)</label>
                    <CleanFormattedNumberInput
                      className="inp"
                      value={state.roofAreaSqM}
                      min={20}
                      onChange={(val) => onChange({ roofAreaSqM: val })}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Tỷ lệ mái dùng được (%)</label>
                    <CleanFormattedNumberInput
                      className="inp"
                      value={Math.round((state.usableRoofRatio ?? 0.75) * 100)}
                      min={10}
                      max={100}
                      onChange={(val) => onChange({ usableRoofRatio: Math.max(0.1, Math.min(1, val / 100)) })}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Chọn tấm pin (Mặc định: LONGi X10 650W)</label>
                <select
                  className="inp text-xs"
                  value={state.selectedPanelId || "longi-650-x10"}
                  onChange={(e) => onChange({ selectedPanelId: e.target.value })}
                >
                  {SOLAR_PANELS.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.brand} {p.powerWp}Wp ({p.area.toFixed(3).replace(".", ",")}m²)
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Tỷ số DC / AC</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.dcAcRatio ?? 1.15}
                  min={0.9}
                  max={1.45}
                  allowDecimals={true}
                  onChange={(val) => onChange({ dcAcRatio: val })}
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Phương án vận hành</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label="Phương án vận hành Solar">
                {[
                  { id: "zero_export", title: "Zero Export", sub: "Bám tải không phát ngược" },
                  { id: "self_consumption", title: "Tự dùng + Bán dư", sub: "Tối đa 50% Ai (NĐ 58)" },
                  { id: "unlimited", title: "Phát toàn phần", sub: "Không giới hạn phát" }
                ].map((mode) => {
                  const isActive = state.operationMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onChange({ operationMode: mode.id as any })}
                      className={`choice-btn px-2.5 py-2 text-left flex flex-col justify-center ${
                        isActive ? "choice-btn-active" : "choice-btn-idle"
                      }`}
                    >
                      <span className="text-xs font-bold leading-tight">{mode.title}</span>
                      <span className={`text-[10px] mt-0.5 leading-tight ${isActive ? "text-sky-100" : "text-slate-700 dark:text-slate-300"}`}>
                        {mode.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Giá điện tiết kiệm (đ/kWh)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.electricityRateVnd}
                  min={500}
                  onChange={(val) => onChange({ electricityRateVnd: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">Giá bán điện dư (đ/kWh)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.surplusFeedinRateVnd}
                  min={0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ surplusFeedinRateVnd: val })}
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-800 dark:text-slate-200 mb-1.5 block">
                Suất đầu tư EPC trọn gói (đ/kWp)
                <span className="text-[11px] font-normal text-sky-700 dark:text-sky-300 ml-1.5">
                  ({formatVndPerKwpCompact(state.installationCostPerKwpVnd)})
                </span>
              </label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.installationCostPerKwpVnd}
                min={5000000}
                onChange={(val) => onChange({ installationCostPerKwpVnd: val })}
              />
            </div>
          </div>

          <div className="btn-row flex gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={handleReset} className="btn btn-outline text-xs px-4 py-2 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi Phục Mặc Định</span>
            </button>
          </div>
        </div>

        {/* RESULTS PANEL */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="kpi-card cyan">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Solar Khuyến Nghị DC</div>
              <div className="kpi-value cyan text-xl font-bold font-display mt-1">{result.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp</div>
              <div className="kpi-sub mt-1">{result.panelCount.toLocaleString("vi-VN")} tấm × {result.selectedPanel?.powerWp}Wp</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Inverter AC Chuẩn</div>
              <div className="kpi-value green text-xl font-bold font-display mt-1">{result.inverterPowerKw.toLocaleString("vi-VN")} kW</div>
              <div className="kpi-sub mt-1">DC/AC = {result.dcToAcRatio.toFixed(2).replace(".", ",")} · Trần MBA {safeProfile.transformerKva} kVA</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Sản Lượng / Tự Dùng</div>
              <div className="kpi-value amber text-xl font-bold font-display mt-1">{Math.round(totalGenerationMwh).toLocaleString("vi-VN")} MWh/năm</div>
              <div className="kpi-sub mt-1">
                {radiationMode === "pvout_province"
                  ? `${result.provinceName} (${result.provinceAnnualPvout.toLocaleString("vi-VN")} kWh/kWp) · Tự dùng ${result.selfConsumptionPercent.toFixed(1).replace(".", ",")}%`
                  : `Tự dùng: ${result.selfConsumptionPercent.toFixed(1).replace(".", ",")}% (PR=${state.performanceRatio})`}
              </div>
            </div>

            <div className="kpi-card purple">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Vốn Đầu Tư Capex</div>
              <div className="kpi-value purple text-xl font-bold font-display mt-1">{formatVndCompact(result.capitalCostVnd)}</div>
              <div className="kpi-sub mt-1">{formatVndFull(result.capitalCostVnd)}</div>
            </div>

            <div className="kpi-card cyan">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Tiết Kiệm Hàng Năm</div>
              <div className="kpi-value cyan text-xl font-bold font-display mt-1">{formatVndCompact(result.annualTotalBenefitVnd)}</div>
              <div className="kpi-sub mt-1">
                {formatVndFull(result.annualTotalBenefitVnd)} / năm · Hoàn vốn CK (8%):{" "}
                <strong>{result.isPaybackWithin20Years ? `${result.discountedPaybackYears.toFixed(1).replace(".", ",")} năm` : "> 20 năm"}</strong>
              </div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">NPV Dự Án (20 Năm)</div>
              <div className="kpi-value green text-xl font-bold font-display mt-1">{formatVndCompact(result.npvVnd)}</div>
              <div className="kpi-sub mt-1">
                {formatVndFull(result.npvVnd)} · IRR: <strong>{result.irrPercent.toFixed(1).replace(".", ",")}%</strong>
              </div>
            </div>
          </div>

          {/* Roof Layout As-Built Comparison Card */}
          <div className="card space-y-2.5">
            <div className="card-title text-xs tracking-wider uppercase flex flex-wrap justify-between items-center gap-2">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Kiểm Tra Bố Trí Tấm Pin Trên Mái Thực Tế</span>
              </span>
              <span className="text-[11px] font-mono text-sky-700 dark:text-sky-300 font-bold">
                {layout.sizingMode === "dimensions"
                  ? `Mái ${currentLengthM}×${currentWidthM}m = ${Math.round(layout.grossAreaSqM).toLocaleString("vi-VN")} m²`
                  : `Diện tích ${Math.round(layout.grossAreaSqM).toLocaleString("vi-VN")} m²`}
              </span>
            </div>

            {layout.sizingMode === "dimensions" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                {[layout.portraitOption, layout.landscapeOption].map((opt) => {
                  const isChosen = layout.chosenOrientation === opt.orientation;
                  return (
                    <div
                      key={opt.orientation}
                      className={`p-2.5 rounded border ${
                        isChosen
                          ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700"
                          : "bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-slate-100">{opt.orientationLabel}</span>
                        {isChosen && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                            Tối ưu mái
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-slate-800 dark:text-slate-200">
                        Lưới: <strong>{opt.cols} cột × {opt.rows} hàng</strong> = <strong>{opt.panelCount.toLocaleString("vi-VN")} tấm</strong>
                      </div>
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 mt-0.5">
                        Công suất mái: <strong>{opt.dcKwp.toFixed(1).replace(".", ",")} kWp</strong> · Chiếm {Math.round(opt.occupiedAreaSqM).toLocaleString("vi-VN")} m² ({(layout.grossAreaSqM > 0 ? (opt.occupiedAreaSqM / layout.grossAreaSqM) * 100 : 0).toFixed(1).replace(".", ",")}%)
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded border border-slate-200 dark:border-slate-800">
                Đang tính theo diện tích hữu ích ({Math.round(layout.grossAreaSqM * layout.effectiveUsableRatio).toLocaleString("vi-VN")} m²) → tối đa <strong>{layout.maxPanels.toLocaleString("vi-VN")} tấm</strong> ({layout.maxDcKwp.toFixed(1).replace(".", ",")} kWp). Chuyển sang tab <strong>Dài × Rộng</strong> để xếp hàng × cột theo kích thước bản vẽ.
              </div>
            )}
          </div>

          {/* 3-Scenario Comparison Table */}
          <div className="card space-y-3">
            <div className="card-title text-xs tracking-wider uppercase flex flex-wrap justify-between items-center gap-2">
              <span>Bảng So Sánh 3 Phương Án Chọn Công Suất Solar</span>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                Khuyến nghị: {result.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp (NPV cao nhất)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table text-xs">
                <thead>
                  <tr>
                    <th className="py-2 px-2.5 text-left">Phương án</th>
                    <th className="py-2 px-2 text-right">DC / Tấm</th>
                    <th className="py-2 px-2 text-right">Inverter AC</th>
                    <th className="py-2 px-2 text-right">Sản lượng</th>
                    <th className="py-2 px-2 text-right">Vốn ĐT / Tiết kiệm</th>
                    <th className="py-2 px-2 text-right">Hoàn vốn CK / IRR</th>
                    <th className="py-2 px-2.5 text-right">NPV 20 năm</th>
                  </tr>
                </thead>
                <tbody>
                  {result.scenarios.map((sc) => {
                    const isOpt = sc.key === "optimal_npv";
                    return (
                      <tr key={sc.key} className={isOpt ? "bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold" : ""}>
                        <td className="py-2 px-2.5">
                          <div className="flex items-center gap-1.5">
                            {isOpt && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                            <span>{sc.label}</span>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          <div>{sc.dcKwp.toFixed(1).replace(".", ",")} kWp</div>
                          <div className="text-[10px] text-slate-700 dark:text-slate-300">{sc.panelCount.toLocaleString("vi-VN")} tấm</div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">{sc.inverterKw.toLocaleString("vi-VN")} kW</td>
                        <td className="py-2 px-2 text-right font-mono">
                          <div>{Math.round(sc.yearlyMwh).toLocaleString("vi-VN")} MWh</div>
                          <div className="text-[10px] text-slate-700 dark:text-slate-300">Tự dùng {sc.selfConsumptionPercent.toFixed(1).replace(".", ",")}%</div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          <div>{formatVndCompact(sc.capitalCostVnd)}</div>
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-300">+{formatVndCompact(sc.annualBenefitVnd)}/năm</div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          <div>{sc.isPaybackWithin20Years ? `${sc.discountedPaybackYears.toFixed(1).replace(".", ",")} năm` : ">20 năm"}</div>
                          <div className="text-[10px] text-slate-700 dark:text-slate-300">IRR {sc.irrPercent.toFixed(1).replace(".", ",")}%</div>
                        </td>
                        <td className={`py-2 px-2.5 text-right font-mono font-bold ${sc.npvVnd >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                          {formatVndCompact(sc.npvVnd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 12-Month PVout Generation & 50% Ai Cap Chart + Table */}
          <div className="card space-y-4">
            <div className="card-title text-xs tracking-wider uppercase flex flex-wrap justify-between items-center gap-2">
              <span className="flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>
                  Sản Lượng 12 Tháng &amp; Trần Bán Điện Dư 50% Ai ({radiationMode === "pvout_province" ? `${result.provinceName} — ${result.provinceAnnualPvout.toLocaleString("vi-VN")} kWh/kWp/năm` : "Chế độ PSH/PR nhập tay"})
                </span>
              </span>
              <span className="text-[11px] font-mono text-sky-700 dark:text-sky-300 font-bold">
                Ai = PVout tháng × {result.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp
              </span>
            </div>

            <div className="h-[220px]">
              <Bar data={monthlyBarData} options={monthlyBarOptions as any} />
            </div>

            <div className="overflow-x-auto">
              <table className="data-table text-xs">
                <thead>
                  <tr>
                    <th className="py-1.5 px-2 text-left">Tháng</th>
                    <th className="py-1.5 px-2 text-right">PVout (kWh/kWp)</th>
                    <th className="py-1.5 px-2 text-right">Sản lượng Ai (MWh)</th>
                    <th className="py-1.5 px-2 text-right">Trần bán dư 50% Ai (MWh)</th>
                    <th className="py-1.5 px-2 text-right">Tự dùng (MWh)</th>
                    <th className="py-1.5 px-2 text-right">Điện dư (MWh)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.monthlyBreakdown.map((row) => (
                    <tr key={row.month}>
                      <td className="py-1.5 px-2 font-mono font-bold">Tháng {row.month}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{row.pvoutKwhPerKwp.toFixed(0)}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold text-sky-700 dark:text-sky-300">
                        {(row.generationKwh / 1000).toFixed(1).replace(".", ",")}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono font-semibold text-amber-700 dark:text-amber-300">
                        {(row.surplusCap50Kwh / 1000).toFixed(1).replace(".", ",")}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono text-emerald-700 dark:text-emerald-300">
                        {(row.selfConsumedKwh / 1000).toFixed(1).replace(".", ",")}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono">
                        {(row.excessKwh / 1000).toFixed(1).replace(".", ",")}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-sky-50/80 dark:bg-sky-950/40 font-bold">
                    <td className="py-2 px-2 font-mono">TỔNG NĂM</td>
                    <td className="py-2 px-2 text-right font-mono">
                      {Math.round(result.monthlyBreakdown.reduce((s, r) => s + r.pvoutKwhPerKwp, 0)).toLocaleString("vi-VN")}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-sky-800 dark:text-sky-200">
                      {totalGenerationMwh.toFixed(1).replace(".", ",")} MWh
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-amber-800 dark:text-amber-200">
                      {(totalGenerationMwh * 0.5).toFixed(1).replace(".", ",")} MWh
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-emerald-800 dark:text-emerald-200">
                      {totalSelfConsumedMwh.toFixed(1).replace(".", ",")} MWh
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {totalExcessMwh.toFixed(1).replace(".", ",")} MWh
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded p-2.5 leading-relaxed">
              {EVN_PVOUT_SOURCE_NOTE}
            </div>
          </div>

          <div className="chart-wrap min-h-[260px] flex flex-col justify-between">
            <div className="chart-title flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
              <span>ĐỒ THỊ BAN NGÀY 06H–18H: PHÁT SOLAR VS TẢI NHÀ MÁY</span>
              <span className="text-[11px] font-mono text-sky-700 dark:text-sky-300">
                {state.operationMode === "zero_export" ? "Bám tải Zero Export" : state.operationMode === "self_consumption" ? "Tự dùng + Bán dư ≤50%" : "Phát toàn phần"}
              </span>
            </div>
            <div className="flex-1 min-h-[210px] pt-4">
              <Line data={lineChartData1} options={lineChartOptions1 as any} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

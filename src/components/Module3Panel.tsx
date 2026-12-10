import React from "react";
import { Sun, RotateCcw, AlertTriangle, CheckCircle2, FileCode } from "lucide-react";
import { Module3State, ProjectProfileState, SOLAR_PANELS, INITIAL_STATE } from "../types";
import { calculateModule3, generateLoadSolarCurves, Module1Results } from "../utils/calculator";
import { Line } from "react-chartjs-2";
import { CleanFormattedNumberInput } from "./CleanFormattedNumberInput";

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

  const handleRegionChange = (reg: "north" | "central" | "south") => {
    let psh = 5.0;
    if (reg === "north") psh = 3.8;
    else if (reg === "central") psh = 4.5;
    onChange({ region: reg, peakSunHours: psh });
  };

  const handleReset = () => {
    onChange({
      region: "south",
      peakSunHours: 5.0,
      performanceRatio: 0.80,
      daytimeAvgLoadKw: 350,
      daytimeMinLoadKw: 150,
      operatingDaysPerYear: 300,
      roofAreaSqM: 2500,
      usableRoofRatio: 0.75,
      operationMode: "zero_export",
      surplusFeedinRateVnd: 844.8,
      electricityRateVnd: 2200,
      installationCostPerKwpVnd: 13500000,
      selectedPanelId: "ja-630-bifacial",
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

  const isDark = typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false;
  const labelColor = isDark ? "#cbd5e1" : "#334155";
  const gridLineColor = isDark ? "#23354e" : "#e2e8f0";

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

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="section-title text-2xl font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <span>Module 3 — Quy Hoạch Solar Rooftop Tự Sản Tự Tiêu</span>
          </h2>
          <p className="section-subtitle text-xs text-slate-600 dark:text-slate-400 mt-1 uppercase tracking-wider font-mono">
            MÔ PHỎNG GIỜ 06H–18H · QUÉT TỐI ƯU NPV 20 NĂM · GIỚI HẠN MÁI &amp; MBA (TT 05/2025/TT-BCT)
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 px-3 py-1.5 rounded-lg shadow-sm">
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">Liên kết Hồ sơ:</span>
          <button
            onClick={() => onChange({ useSystemLink: !state.useSystemLink })}
            className={`px-2.5 py-1 rounded text-xs font-bold font-mono transition-colors cursor-pointer ${state.useSystemLink ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200"}`}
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

      {/* Formula & Reference Card */}
      <div className="card bg-amber-50 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700/40 space-y-2">
        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs uppercase font-mono">
          <FileCode className="w-4 h-4" />
          <span>Mô Hình Tối Ưu &amp; Căn Cứ Quy Định (Thông Tư 05/2025/TT-BCT &amp; NĐ 58/2025/NĐ-CP)</span>
        </div>
        <div className="text-xs text-slate-800 dark:text-slate-200 font-mono space-y-1">
          <div>• Quét mô phỏng 06h–18h ({state.operatingDaysPerYear ?? 300} ngày làm việc / {365 - (state.operatingDaysPerYear ?? 300)} ngày nghỉ) chọn công suất có <strong className="text-emerald-700 dark:text-emerald-400">NPV 20 năm cao nhất</strong> trong giới hạn mái ({result.areaLimitKwp.toFixed(1).replace(".", ",")} kWp) &amp; S_mba ({safeProfile.transformerKva} kVA → trần DC {result.mbaLimitDcKwp.toFixed(1).replace(".", ",")} kWp).</div>
          <div>• Sản lượng năm: <code className="text-amber-800 dark:text-amber-300 font-bold">E_year = P_kwp × PSH × 365 × PR</code> = <strong className="text-emerald-700 dark:text-emerald-400">{Math.round(result.generationYearlyKwh).toLocaleString("vi-VN")} kWh/năm</strong> (Tự dùng: <strong className="text-sky-700 dark:text-sky-300">{result.selfConsumptionPercent.toFixed(1).replace(".", ",")}%</strong>).</div>
          <div>• Cấu hình chọn: <strong>{result.panelCount.toLocaleString("vi-VN")} tấm</strong> {result.selectedPanel?.brand} {result.selectedPanel?.powerWp}Wp = <strong>{result.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp</strong> · Inverter chuẩn <strong>{result.inverterPowerKw.toLocaleString("vi-VN")} kW</strong> (DC/AC = {result.dcToAcRatio.toFixed(2).replace(".", ",")}).</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-700 dark:text-slate-300 uppercase">
            <span>Thông Số Mặt Bằng, Tải &amp; Vận Hành Solar</span>
          </div>

          <div className="space-y-4">
            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Vùng Bức Xạ Việt Nam</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRegionChange("north")}
                  className={`py-1.5 px-2 rounded text-xs font-mono font-bold transition-colors cursor-pointer border ${state.region === "north" ? "bg-sky-600 text-white border-sky-600" : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700"}`}
                >
                  Miền Bắc (3,8h)
                </button>
                <button
                  type="button"
                  onClick={() => handleRegionChange("central")}
                  className={`py-1.5 px-2 rounded text-xs font-mono font-bold transition-colors cursor-pointer border ${state.region === "central" ? "bg-sky-600 text-white border-sky-600" : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700"}`}
                >
                  Miền Trung (4,5h)
                </button>
                <button
                  type="button"
                  onClick={() => handleRegionChange("south")}
                  className={`py-1.5 px-2 rounded text-xs font-mono font-bold transition-colors cursor-pointer border ${state.region === "south" ? "bg-sky-600 text-white border-sky-600" : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700"}`}
                >
                  Miền Nam (5,0h)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Giờ nắng PSH (h)</label>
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
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Hiệu suất PR</label>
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
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Ngày VH / năm</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.operatingDaysPerYear ?? 300}
                  min={1}
                  max={365}
                  onChange={(val) => onChange({ operatingDaysPerYear: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">
                  Tải TB ban ngày (kW)
                  {state.useSystemLink && m1Result && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold ml-1">[Từ M1]</span>
                  )}
                </label>
                <CleanFormattedNumberInput
                  className={`inp ${state.useSystemLink && m1Result ? "opacity-75 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60" : ""}`}
                  key={state.useSystemLink && m1Result ? "linked-m1-" + m1Result.activePowerKw : "manual"}
                  value={effectiveAvgLoadKw}
                  min={1}
                  allowDecimals={true}
                  disabled={Boolean(state.useSystemLink && m1Result)}
                  onChange={(val) => { if (!(state.useSystemLink && m1Result)) onChange({ daytimeAvgLoadKw: val }); }}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Tải tối thiểu / ngày nghỉ (kW)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.daytimeMinLoadKw}
                  min={0}
                  allowDecimals={true}
                  onChange={(val) => onChange({ daytimeMinLoadKw: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Diện tích mái (m²)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.roofAreaSqM}
                  min={20}
                  onChange={(val) => onChange({ roofAreaSqM: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Tỷ lệ mái dùng được (%)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={Math.round((state.usableRoofRatio ?? 0.75) * 100)}
                  min={10}
                  max={100}
                  onChange={(val) => onChange({ usableRoofRatio: Math.max(0.1, Math.min(1, val / 100)) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Chọn tấm pin Solar</label>
                <select
                  className="inp text-xs"
                  value={state.selectedPanelId || "ja-630-bifacial"}
                  onChange={(e) => onChange({ selectedPanelId: e.target.value })}
                >
                  {SOLAR_PANELS.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.brand} {p.powerWp}Wp ({p.area}m²)
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Tỷ số DC / AC</label>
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
              <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Phương án vận hành</label>
              <select
                className="inp text-xs"
                value={state.operationMode}
                onChange={(e) => onChange({ operationMode: e.target.value as any })}
              >
                <option value="zero_export">Bám tải (Zero Export — không phát ngược)</option>
                <option value="self_consumption">Tự dùng + Bán điện dư (tối đa 50% NĐ 58/2025)</option>
                <option value="unlimited">Phát toàn phần không giới hạn</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Giá điện tiết kiệm (đ/kWh)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.electricityRateVnd}
                  min={500}
                  onChange={(val) => onChange({ electricityRateVnd: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Giá bán điện dư (đ/kWh)</label>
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
              <label className="input-label text-xs font-mono text-slate-700 dark:text-slate-300 mb-1.5 block">Suất đầu tư EPC trọn gói (đ/kWp)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.installationCostPerKwpVnd}
                min={5000000}
                onChange={(val) => onChange({ installationCostPerKwpVnd: val })}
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
              <div className="kpi-value amber text-xl font-bold font-display mt-1">{Math.round(result.generationYearlyKwh / 1000).toLocaleString("vi-VN")} MWh</div>
              <div className="kpi-sub mt-1">Tự dùng: <strong>{result.selfConsumptionPercent.toFixed(1).replace(".", ",")}%</strong> (PR={state.performanceRatio})</div>
            </div>

            <div className="kpi-card purple">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Vốn Đầu Tư Capex</div>
              <div className="kpi-value purple text-xl font-bold font-display mt-1">{Math.round(result.capitalCostVnd / 1e6).toLocaleString("vi-VN")} Trđ</div>
              <div className="kpi-sub mt-1">Trọn gói EPC</div>
            </div>

            <div className="kpi-card cyan">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">Hoàn Vốn Chiết Khấu</div>
              <div className="kpi-value cyan text-xl font-bold font-display mt-1">{result.discountedPaybackYears.toFixed(1).replace(".", ",")} Năm</div>
              <div className="kpi-sub mt-1">IRR: ~{result.irrPercent.toFixed(1).replace(".", ",")}% / năm</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[10px] uppercase tracking-wider font-mono">NPV Dự Án (20 Năm)</div>
              <div className="kpi-value green text-xl font-bold font-display mt-1">{Math.round(result.npvVnd / 1e6).toLocaleString("vi-VN")} Trđ</div>
              <div className="kpi-sub mt-1">Lợi nhuận ròng hiện giá</div>
            </div>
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
                    <th className="py-2 px-2 text-right">Tự dùng</th>
                    <th className="py-2 px-2 text-right">Hoàn vốn</th>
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
                          <div className="text-[10px] text-slate-600 dark:text-slate-400">{sc.panelCount.toLocaleString("vi-VN")} tấm</div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">{sc.inverterKw.toLocaleString("vi-VN")} kW</td>
                        <td className="py-2 px-2 text-right font-mono">{Math.round(sc.yearlyMwh).toLocaleString("vi-VN")} MWh</td>
                        <td className="py-2 px-2 text-right font-mono">{sc.selfConsumptionPercent.toFixed(1).replace(".", ",")}%</td>
                        <td className="py-2 px-2 text-right font-mono">{sc.paybackYears.toFixed(1).replace(".", ",")} năm</td>
                        <td className={`py-2 px-2.5 text-right font-mono font-bold ${sc.npvVnd >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                          {Math.round(sc.npvVnd / 1e6).toLocaleString("vi-VN")} Trđ
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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
              <Line {...{ key: "m3-line", data: lineChartData1, options: lineChartOptions1 } as any} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

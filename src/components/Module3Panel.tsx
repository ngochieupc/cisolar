import React from "react";
import { Sun, RotateCcw, AlertTriangle, CheckCircle2, FileCode } from "lucide-react";
import { Module3State, ProjectProfileState, SOLAR_PANELS, INITIAL_STATE } from "../types";
import { calculateModule3, Module1Results } from "../utils/calculator";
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
  const result = calculateModule3(state, m1Result?.activePowerKw, safeProfile);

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

  const hours_label = ["06h","07h","08h","09h","10h","11h","12h","13h","14h","15h","16h","17h","18h"];
  const solar_profile = [0.05, 0.2, 0.5, 0.75, 0.9, 0.95, 1.0, 0.95, 0.85, 0.7, 0.5, 0.25, 0.05];
  const load_profile =  [0.7, 0.75, 0.82, 0.85, 0.90, 0.95, 1.0, 0.98, 0.95, 0.90, 0.88, 0.82, 0.6];

  const solarGenData = solar_profile.map(f => +(result.recSolarPowerKwp * f).toFixed(1).replace(".", ","));
  const loadData = load_profile.map(f => +((state.useSystemLink && m1Result ? m1Result.activePowerKw : state.daytimeAvgLoadKw) * f).toFixed(1).replace(".", ","));

  const actualAbsorbedSolar = solarGenData.map((s, idx) => {
    const l = loadData[idx];
    if (state.operationMode === "zero_export" && s > l) {
      return l;
    }
    return s;
  });

  const lineChartData1 = {
    labels: hours_label,
    datasets: [
      {
        label: "Tải công nghiệp (kW)",
        data: loadData,
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245, 158, 11, 0.05)",
        tension: 0.4,
        borderWidth: 2,
        fill: true,
      },
      {
        label: "Phát Solar (kWp)",
        data: solarGenData,
        borderColor: "#0284c7",
        borderDash: [4, 4],
        tension: 0.4,
        borderWidth: 1.5,
        fill: false,
      },
      {
        label: "Hấp thụ thực tế bám tải (kW)",
        data: actualAbsorbedSolar,
        borderColor: "#10b981",
        backgroundColor: "rgba(16, 185, 129, 0.12)",
        tension: 0.4,
        borderWidth: 2.5,
        fill: true,
      }
    ]
  };

  const isDark = typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false;
  const labelColor = isDark ? "#7aa3c8" : "#475569";
  const gridLineColor = isDark ? "#23354e" : "#e2e8f0";

  const lineChartOptions1 = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: labelColor, font: { size: 10 } } } },
    scales: {
      y: { grid: { color: gridLineColor }, ticks: { color: labelColor, font: { size: 9 } } },
      x: { grid: { display: false }, ticks: { color: labelColor, font: { size: 9 } } }
    }
  };

  return (
    <div className="space-y-6">
      <div className="section-header pb-4 border-b border-[#1e3248]/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="section-title text-2xl font-bold font-display text-slate-100 flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-400" />
            <span>Module 3 — Quy Hoạch Solar Rooftop Tự Sản Tự Tiêu</span>
          </h2>
          <p className="section-subtitle text-xs text-slate-400 mt-1 uppercase tracking-wider font-mono">
            VÙNG BẮC/TRUNG/NAM · DIỆN TÍCH MÁI · BÁM TẢI (ZERO EXPORT) · KINH TẾ NPV &amp; IRR
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
          <span className="text-xs font-mono text-slate-400">Liên kết Hồ sơ:</span>
          <button
            onClick={() => onChange({ useSystemLink: !state.useSystemLink })}
            className={`px-2.5 py-1 rounded text-xs font-bold font-mono transition-colors cursor-pointer ${state.useSystemLink ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}
          >
            {state.useSystemLink ? "BẬT (Linked)" : "TẮT (Nhập tay)"}
          </button>
        </div>
      </div>

      {/* Formula & Reference Card */}
      <div className="card bg-amber-950/20 border-amber-600/30 space-y-2">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase font-mono">
          <FileCode className="w-4 h-4" />
          <span>Mẫu Công Thức &amp; Căn Cứ Tiêu Chuẩn (Thông Tư 05/2025/TT-BCT &amp; Nghị Định 58/2025/NĐ-CP)</span>
        </div>
        <div className="text-xs text-slate-300 font-mono space-y-1">
          <div>• Sản lượng năm: <code className="text-amber-300">E_year = P_kwp × PSH × 365 × PR</code> = <strong className="text-emerald-400">{Math.round(result.generationYearlyKwh).toLocaleString("vi-VN")} kWh/năm</strong></div>
          <div>• Cơ chế đấu nối: Tự sản tự tiêu hạ áp. Không phát công suất phản kháng, Cosφ &gt; 0,98. Giá điện dư năm 2026: <strong className="text-amber-400">{state.surplusFeedinRateVnd} đ/kWh</strong>.</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUT PANEL */}
        <div className="lg:col-span-5 card space-y-4">
          <div className="card-title text-sm font-semibold tracking-wider text-slate-400 uppercase">
            <span>Thông Số Mặt Bằng &amp; Vận Hành Solar</span>
          </div>

          <div className="space-y-4">
            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Vùng Bức Xạ Việt Nam</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRegionChange("north")}
                  className={`py-1.5 px-2 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${state.region === "north" ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300"}`}
                >
                  Miền Bắc (3.8h)
                </button>
                <button
                  type="button"
                  onClick={() => handleRegionChange("central")}
                  className={`py-1.5 px-2 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${state.region === "central" ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300"}`}
                >
                  Miền Trung (4.5h)
                </button>
                <button
                  type="button"
                  onClick={() => handleRegionChange("south")}
                  className={`py-1.5 px-2 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${state.region === "south" ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300"}`}
                >
                  Miền Nam (5.0h)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Năng lượng đỉnh PSH (h)</label>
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
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Hiệu suất hệ PR</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.performanceRatio}
                  min={0.5}
                  max={0.95}
                  allowDecimals={true}
                  onChange={(val) => onChange({ performanceRatio: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Tải trung bình ban ngày (kW){state.useSystemLink && m1Result ? " [Lấy từ Module 1]" : ""}</label>
                <CleanFormattedNumberInput
                  className="inp"
                  key={state.useSystemLink && m1Result ? "linked-m1-" + m1Result.activePowerKw : "manual"} value={(state.useSystemLink && m1Result ? m1Result.activePowerKw : state.daytimeAvgLoadKw)}
                  min={10}
                  onChange={(val) => { if (!(state.useSystemLink && m1Result)) onChange({ daytimeAvgLoadKw: val }); }}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Tải tối thiểu ngày (kW)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.daytimeMinLoadKw}
                  min={5}
                  onChange={(val) => onChange({ daytimeMinLoadKw: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Diện tích mái (m²)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.roofAreaSqM}
                  min={50}
                  onChange={(val) => onChange({ roofAreaSqM: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Phương án vận hành</label>
                <select
                  className="inp text-xs"
                  value={state.operationMode}
                  onChange={(e) => onChange({ operationMode: e.target.value as any })}
                >
                  <option value="zero_export">Bám tải (Zero Export)</option>
                  <option value="self_consumption">Tự dùng + Bán điện dư</option>
                  <option value="unlimited">Phát toàn phần không giới hạn</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Giá điện tiết kiệm (đ/kWh)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.electricityRateVnd}
                  min={500}
                  onChange={(val) => onChange({ electricityRateVnd: val })}
                />
              </div>

              <div className="input-group">
                <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Giá bán điện dư (đ/kWh)</label>
                <CleanFormattedNumberInput
                  className="inp"
                  value={state.surplusFeedinRateVnd}
                  min={100}
                  allowDecimals={true}
                  onChange={(val) => onChange({ surplusFeedinRateVnd: val })}
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label text-xs font-mono text-slate-400 mb-1.5 block">Suất đầu tư EPC trọn gói (đ/kWp)</label>
              <CleanFormattedNumberInput
                className="inp"
                value={state.installationCostPerKwpVnd}
                min={5000000}
                onChange={(val) => onChange({ installationCostPerKwpVnd: val })}
              />
            </div>
          </div>

          <div className="btn-row flex gap-2 pt-4 border-t border-[#1e3248]/20">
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
              <div className="kpi-label text-[9px] uppercase tracking-wider font-mono">Solar Khuyến Nghị DC</div>
              <div className="kpi-value cyan text-xl font-bold font-display mt-1">{result.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp</div>
              <div className="kpi-sub mt-1 text-slate-400">Tối ưu theo diện tích &amp; tải</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[9px] uppercase tracking-wider font-mono">Inverter AC Đề Xuất</div>
              <div className="kpi-value green text-xl font-bold font-display mt-1">{result.inverterPowerKw.toFixed(1).replace(".", ",")} kW</div>
              <div className="kpi-sub mt-1 text-slate-400">Tỷ số DC/AC: 1.15</div>
            </div>

            <div className="kpi-card amber">
              <div className="kpi-label text-[9px] uppercase tracking-wider font-mono">Sản Lượng Hằng Năm</div>
              <div className="kpi-value amber text-xl font-bold font-display mt-1">{Math.round(result.generationYearlyKwh / 1000).toLocaleString("vi-VN")} MWh</div>
              <div className="kpi-sub mt-1 text-slate-400">Khấu trừ hao hụt PR={state.performanceRatio}</div>
            </div>

            <div className="kpi-card purple">
              <div className="kpi-label text-[9px] uppercase tracking-wider font-mono">Vốn Đầu Tư Capex</div>
              <div className="kpi-value purple text-xl font-bold font-display mt-1">{Math.round(result.capitalCostVnd / 1e6).toLocaleString("vi-VN")} Trđ</div>
              <div className="kpi-sub mt-1 text-slate-400">Trọn gói EPC</div>
            </div>

            <div className="kpi-card cyan">
              <div className="kpi-label text-[9px] uppercase tracking-wider font-mono">Hoàn Vốn Chiết Khấu</div>
              <div className="kpi-value cyan text-xl font-bold font-display mt-1">{result.discountedPaybackYears.toFixed(1).replace(".", ",")} Năm</div>
              <div className="kpi-sub mt-1 text-slate-400">IRR: ~{result.irrPercent.toFixed(1).replace(".", ",")}% / năm</div>
            </div>

            <div className="kpi-card green">
              <div className="kpi-label text-[9px] uppercase tracking-wider font-mono">NPV Dự Án (20 Năm)</div>
              <div className="kpi-value green text-xl font-bold font-display mt-1">{(result.npvVnd / 1e6).toFixed(0).replace(".", ",")} Trđ</div>
              <div className="kpi-sub mt-1 text-slate-400">Lợi nhuận ròng hiện giá</div>
            </div>
          </div>

          <div className="chart-wrap min-h-[260px] flex flex-col justify-between">
            <div className="chart-title flex justify-between items-center pb-2 border-b border-[#1e3248]/35">
              <span>ĐỒ THỊ 24 GIỜ: PHÁT SOLAR VS TẢI CÔNG NGHIỆP</span>
            </div>
            <div className="flex-1 min-h-[200px] pt-4">
              <Line {...{ key: "m3-line", data: lineChartData1, options: lineChartOptions1 } as any} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

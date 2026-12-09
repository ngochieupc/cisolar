import React from "react";
import { MetricGauge } from "./MetricGauge";
import { Line, Doughnut } from "react-chartjs-2";
import { 
  Zap, Sun, ShieldAlert, ClipboardList, BadgePercent, Coins, HelpCircle, AlertTriangle, CheckCircle2, TrendingUp, Info
} from "lucide-react";
import { Module1Results, Module2Results, Module3Results, CableResult } from "../utils/calculator";
import { FullAppState, ProjectProfileState } from "../types";

interface DashboardPanelProps {
  state: FullAppState;
  m1: Module1Results;
  m2: Module2Results;
  m3: Module3Results;
  m4: CableResult;
  setActiveTab: (tab: "dashboard" | "m1" | "m2" | "m3" | "m4" | "m5" | "ref") => void;
  onSaveScenario: (name: string) => void;
  onLoadScenario: (id: string) => void;
  onDeleteScenario: (id: string) => void;
  onUpdateProfile: (update: Partial<ProjectProfileState>) => void;
}

export const DashboardPanel: React.FC<DashboardPanelProps> = ({
  state,
  m1,
  m2,
  m3,
  m4,
  setActiveTab,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
  onUpdateProfile,
}) => {
  const [scenarioNameInput, setScenarioNameInput] = React.useState("");
  const netLoadKw = Math.max(0, m1.activePowerKw - m3.inverterPowerKw);
  // Compute whole system alerts
  const alerts: { type: "green" | "amber" | "red" | "cyan"; text: string; actionTab?: "m1" | "m2" | "m3" | "m4" }[] = [];

  // PF verification
  if (m1.powerFactor < 0.85) {
    alerts.push({
      type: "red",
      text: `PF hiện tại quá thấp: ${m1.powerFactor.toFixed(2).replace(".", ",")} (< 0,85). EVN sẽ phạt bổ sung công suất phản kháng tiền điện hằng tháng.`,
      actionTab: "m2"
    });
  } else if (m1.powerFactor < 0.90) {
    alerts.push({
      type: "amber",
      text: `PF hiện tại: ${m1.powerFactor.toFixed(2).replace(".", ",")} — Đạt phạt tối thiểu nhưng chưa tối ưu tổn hao cáp. Khuyến nghị bù cải thiện lên ≥ 0.92`,
      actionTab: "m2"
    });
  } else {
    alerts.push({
      type: "green",
      text: `PF hiện tại: ${m1.powerFactor.toFixed(2).replace(".", ",")} — Đạt yêu cầu kỹ thuật lưới EVN. Không bị phạt.`
    });
  }

  // MBA transformer verification
  if (state.module1.transformerKva > 0) {
    if (m1.transformerLoadPercent > 95) {
      alerts.push({
        type: "red",
        text: `MBA trạm tải quá cao: ${m1.transformerLoadPercent.toFixed(1).replace(".", ",")}%. Nguy hiểm nghiêm trọng về bảo vệ rơ le quá tải và sinh phát nhiệt dây quấn!`,
        actionTab: "m1"
      });
    } else if (m1.transformerLoadPercent > 80) {
      alerts.push({
        type: "amber",
        text: `MBA tải cảnh báo: ${m1.transformerLoadPercent.toFixed(1).replace(".", ",")}% — Cần xem xét luân phiên dãn tải đỉnh sản xuất hằng ngày.`,
        actionTab: "m1"
      });
    } else {
      alerts.push({
        type: "green",
        text: `Tải trạm MBA máy biến áp ổn định: ${m1.transformerLoadPercent.toFixed(1).replace(".", ",")}%. Ở ngưỡng khai thác an toàn.`
      });
    }
  }

  // Solar Rooftop verification
  if (m3.recSolarPowerKwp > 10) {
    alerts.push({
      type: "green",
      text: `Solar đề xuất lắp: ${m3.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp giúp giảm đến ${(m3.annualElectricitySavedVnd / 1e6).toFixed(1).replace(".", ",")} triệu VNĐ tiền điện hằng năm.`,
      actionTab: "m3"
    });

    if (m3.hasEvnFeedinRisk) {
      alerts.push({
        type: "red",
        text: "Hệ thống Solar có nguy cơ phát ngược điện EVN vào ngày nghỉ lễ/Tải thấp! Hãy bật Zero Export hoặc cài đặt bám tải bảo vệ.",
        actionTab: "m3"
      });
    }

    if (m3.lowPfRiskAfterSolar) {
      alerts.push({
        type: "amber",
        text: "Mối đe dọa hệ số công suất cosφ giảm: Công suất phát Solar lớn kéo giảm tải thực grid làm tụ sụt hệ số công suất chung. Cần cảm biến bù linh động.",
        actionTab: "m2"
      });
    }
  }

  // Cable voltage drop verification
  if (m4.voltageDropPercent > state.module4.allowableDropPercent) {
    alerts.push({
      type: "red",
      text: `Sụt áp cáp nguồn vượt giới hạn cho phép: ${m4.voltageDropPercent.toFixed(2).replace(".", ",")}% > ${state.module4.allowableDropPercent}%. Phát sinh tổn thất hụt tải và rủi ro điện áp không đủ cuối nguồn!`,
      actionTab: "m4"
    });
  } else if (m4.voltageDropPercent > 2.5) {
    alerts.push({
      type: "amber",
      text: `Sụt áp cáp: ${m4.voltageDropPercent.toFixed(2).replace(".", ",")}% có cảnh báo. Tuyến cáp khá dài hoặc tiết diện sát ngưỡng.`,
      actionTab: "m4"
    });
  } else {
    alerts.push({
      type: "green",
      text: `Sụt áp trên đường dẫn: ${m4.voltageDropPercent.toFixed(2).replace(".", ",")}% nằm trong giới hạn thiết kế của quy chuẩn IEC.`
    });
  }

  const isDark = typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false;
  const textColor = isDark ? "#e2e8f0" : "#1e293b";
  const mutedTextColor = isDark ? "#94a3b8" : "#475569";
  const gridLineColor = isDark ? "#23354e" : "#e2e8f0";
  const tooltipBgColor = isDark ? "#0f172a" : "#ffffff";
  const tooltipBorderColor = isDark ? "#23354e" : "#cbd5e1";
  const tooltipTitleColor = isDark ? "#f8fafc" : "#0f172a";
  const tooltipBodyColor = isDark ? "#94a3b8" : "#334155";

  // Doughnut Chart data for P vs Q
  const doughnutData = {
    labels: ["Tải tác dụng P (kW)", "Tải phản kháng Q (kvar)"],
    datasets: [
      {
        data: [m1.activePowerKw || 1, m1.reactivePowerkvar || 0.1],
        backgroundColor: ["#0284c7", "#ca8a04"],
        borderColor: isDark ? "#111c2a" : "#ffffff",
        borderWidth: 2,
        hoverOffset: 6,
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "70%",
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: textColor,
          font: { family: "Times New Roman", size: 14, weight: "bold" },
          padding: 12
        }
      },
      tooltip: {
        backgroundColor: tooltipBgColor,
        borderColor: tooltipBorderColor,
        borderWidth: 1,
        titleColor: tooltipTitleColor,
        bodyColor: tooltipBodyColor,
        bodyFont: { family: "Times New Roman", size: 13 }
      }
    }
  };

  // Solar vs Load bell curve profile (Hourly)
  // Generation starting from 06h to 18h typical
  const hourlyLabels = ["06h","07h","08h","09h","10h","11h","12h","13h","14h","15h","16h","17h","18h"];
  const solarFactors = [0.05, 0.2, 0.45, 0.75, 0.9, 0.98, 1.0, 0.95, 0.85, 0.65, 0.4, 0.15, 0.05];
  const loadFactors  = [0.65, 0.75, 0.88, 0.95, 0.98, 1.0, 0.95, 0.92, 0.90, 0.88, 0.82, 0.72, 0.55];

  const solarGenCurve = solarFactors.map(f => +(m3.recSolarPowerKwp * f).toFixed(1));
  const loadCurve = loadFactors.map(f => +(m1.activePowerKw * f).toFixed(1));

  // If bám tải/zero-export is strictly on: actual solar used is capped by load curve at each hour
  const actualSolarCurve = solarGenCurve.map((sVal, idx) => {
    const lVal = loadCurve[idx];
    if (state.module3.hasZeroExport && sVal > lVal) {
      return lVal; // clipped
    }
    return sVal;
  });

  const lineChartData = {
    labels: hourlyLabels,
    datasets: [
      {
        label: "Danh định Tải Công nghiệp (kW)",
        data: loadCurve,
        borderColor: "#ea580c",
        backgroundColor: "rgba(234, 88, 12, 0.05)",
        borderWidth: 2.5,
        tension: 0.4,
        fill: true,
        pointStyle: "circle" as const,
        pointRadius: 2,
        pointHoverRadius: 6,
      },
      {
        label: "Sản lượng phát Solar PV (kWp)",
        data: solarGenCurve,
        borderColor: "#0284c7",
        backgroundColor: "rgba(2, 130, 199, 0.05)",
        borderWidth: 2.5,
        tension: 0.4,
        fill: true,
        pointStyle: "circle" as const,
        pointRadius: 2,
        pointHoverRadius: 6,
      },
      {
        label: "Hấp thụ Solar tự dùng (kW)",
        data: actualSolarCurve,
        borderColor: "#16a34a",
        borderWidth: 0,
        backgroundColor: "rgba(22, 163, 74, 0.12)",
        tension: 0.4,
        fill: true,
        pointRadius: 0,
      }
    ]
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index" as const,
      intersect: false,
    },
    plugins: {
      legend: {
        labels: {
          color: textColor,
          font: { size: 13, family: "Times New Roman", weight: "bold" }
        }
      },
      tooltip: {
        backgroundColor: tooltipBgColor,
        borderColor: tooltipBorderColor,
        borderWidth: 1,
        titleColor: tooltipTitleColor,
        bodyColor: tooltipBodyColor,
        bodyFont: { family: "Times New Roman", size: 13 },
        padding: 10
      }
    },
    scales: {
      y: {
        grid: { color: gridLineColor },
        ticks: { color: mutedTextColor, font: { family: "Times New Roman", size: 13, weight: "bold" } },
        title: { display: true, text: "Công Suất (kW)", color: textColor, font: { size: 13, family: "Times New Roman", weight: "bold" } }
      },
      x: {
        grid: { display: false },
        ticks: { color: mutedTextColor, font: { family: "Times New Roman", size: 13, weight: "bold" } }
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* System Preset & Profile Info Banner */}
      <div className="card bg-slate-900/90 border-sky-600/40 p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="space-y-1">
          <div className="text-xs font-mono text-sky-400 uppercase tracking-wider font-bold flex items-center gap-2">
            <span>Hệ thống điện hiện tại:</span>
            <span className="bg-sky-950 px-2 py-0.5 rounded text-sky-200 border border-sky-800 font-bold">
              {state.projectProfile.voltage}V · f = {state.projectProfile.frequency || 50}Hz · {state.projectProfile.systemType === "3P3W" ? "3P3W tam giác không trung tính" : "3P4W sao có trung tính"}
            </span>
          </div>
          {state.projectProfile.voltage === 210 && (
            <div className="text-[11px] font-mono text-amber-300">
              *Lưu ý hệ 210V: Điện áp danh định thiết bị/một số hệ, điện áp tiêu chuẩn cấp điện là 200V.
            </div>
          )}
        </div>
        <div className="text-xs font-mono text-slate-400">
          Dự án: <strong className="text-slate-200">{state.projectProfile.projectName}</strong>
        </div>
      </div>

      {/* KPI Display Header */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <button 
          onClick={() => setActiveTab("m1")}
          className="kpi-card cyan hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">HỆ SỐ CÔNG SUẤT</div>
          <div className="kpi-value cyan text-2xl font-display font-semibold mt-1">
            {m1.powerFactor > 0 ? m1.powerFactor.toFixed(3).replace(".", ",") : "—"}
          </div>
          <div className="kpi-sub mt-1 text-slate-400">cosφ tại tủ điện hạ áp tổng (MSB)</div>
        </button>

        <button 
          onClick={() => setActiveTab("m1")}
          className="kpi-card green hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Tổng Tải Đo Đạc</div>
          <div className="kpi-value green text-2xl font-display font-semibold mt-1">
            {m1.activePowerKw > 0 ? `${m1.activePowerKw.toFixed(0).replace(".", ",")}` : "—"}<span className="text-sm font-normal ml-0.5">kW</span>
          </div>
          <div className="kpi-sub mt-1 text-slate-400">{m1.apparentPowerKva.toFixed(0).replace(".", ",")} kVA biểu kiến</div>
        </button>

        <button 
          onClick={() => setActiveTab("m3")}
          className="kpi-card amber hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Công Suất Solar</div>
          <div className="kpi-value amber text-2xl font-display font-semibold mt-1">
            {m3.recSolarPowerKwp > 0 ? `${m3.recSolarPowerKwp.toFixed(1).replace(".", ",")}` : "—"}<span className="text-sm font-normal ml-0.5">kWp</span>
          </div>
          <div className="kpi-sub mt-1 text-slate-400">{m3.inverterPowerKw.toFixed(1).replace(".", ",")} kW Bộ nghịch lưu (inverter)</div>
        </button>

        <button 
          onClick={() => setActiveTab("m2")}
          className="kpi-card purple hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Tụ Bù Cần Thiết</div>
          <div className="kpi-value purple text-2xl font-display font-semibold mt-1">
            {m2.requiredkvar > 0 ? `${m2.requiredkvar.toFixed(0).replace(".", ",")}` : "—"}<span className="text-sm font-normal ml-0.5">kvar</span>
          </div>
          <div className="kpi-sub mt-1 text-slate-400">{m2.recommendedStepCount} bước x {state.module2.selectedStepSize} kvar</div>
        </button>

        <button 
          onClick={() => setActiveTab("m4")}
          className="kpi-card cyan hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Sụt Áp Cáp Nguồn</div>
          <div className="kpi-value cyan text-2xl font-display font-semibold mt-1">
            {m4.voltageDropPercent > 0 ? `${m4.voltageDropPercent.toFixed(2).replace(".", ",")}` : "—"}<span className="text-sm font-normal ml-0.5">%</span>
          </div>
          <div className="kpi-sub mt-1 text-slate-400">IEC Limit: {state.module4.allowableDropPercent}%</div>
        </button>

        <button 
          onClick={() => setActiveTab("m3")}
          className="kpi-card green hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Tiết Kiệm / Năm</div>
          <div className="kpi-value green text-2xl font-display font-semibold mt-1">
            {m3.annualElectricitySavedVnd > 0 ? `~${(m3.annualElectricitySavedVnd / 1e6).toFixed(1).replace(".", ",")}M` : "—"}<span className="text-xs font-normal ml-0.5">đ</span>
          </div>
          <div className="kpi-sub mt-1 text-slate-400">Thu hồi cực tốt: {m3.paybackPeriodYears.toFixed(1).replace(".", ",")}y</div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Load Chart */}
        <div className="chart-wrap min-h-[300px] flex flex-col justify-between">
          <div className="chart-title flex justify-between items-center pb-2 border-b border-slate-200">
            <span>Phân Bố Công Suất Trạm Biến Áp (P VS Q)</span>
            <span className="text-[11px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded">Tổng quan hệ thống</span>
          </div>
          <div className="flex-1 relative min-h-[220px]">
            <Doughnut {...{ key: "dashboard-doughnut", data: doughnutData, options: doughnutOptions } as any} />
          </div>
        </div>

        {/* Solar VS Load Profile */}
        <div className="chart-wrap min-h-[300px] flex flex-col justify-between">
          <div className="chart-title flex justify-between items-center pb-2 border-b border-slate-200">
            <span>Chu Kỳ Sương Nắng 24H (Tải vs Solar Bám Tải)</span>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">Bám tải — không phát ngược</span>
          </div>
          <div className="flex-1 min-h-[220px] pt-4">
            <Line {...{ key: "dashboard-line", data: lineChartData, options: lineChartOptions } as any} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* GAUGES PANEL */}
        <div className="md:col-span-2 card grid grid-cols-1 sm:grid-cols-2 gap-4">
          <MetricGauge 
            value={m1.powerFactor} 
            min={0.5} 
            max={1.0} 
            title="HỆ SỐ CÔNG SUẤT hệ thống" 
            unit="" 
            type="pf" 
          />
          <MetricGauge 
            value={m1.transformerLoadPercent} 
            min={0} 
            max={120} 
            title="Tốc độ mang tải Máy biến áp" 
            unit="%" 
            type="mba" 
          />
        </div>

        {/* SCADA MONITOR ALERTS LIST & SCENARIOS */}
        <div className="card flex flex-col h-full justify-between space-y-4">
          <div>
            <div className="card-title pb-2 border-b border-slate-200 dark:border-slate-800 mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Hệ Thống Cảnh Báo &amp; Giám Sát Kỹ Thuật</span>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {alerts.map((alt, idx) => {
                const alertClasses = {
                  green: "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300",
                  amber: "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300",
                  red: "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300",
                  cyan: "bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300",
                };

                return (
                  <div 
                    key={idx} 
                    onClick={() => alt.actionTab && setActiveTab(alt.actionTab)}
                    className={`alert flex gap-2 border p-3 rounded-md text-[13px] leading-relaxed group transition-all duration-200 ${alertClasses[alt.type]} ${alt.actionTab ? "cursor-pointer hover:border-slate-400 font-bold" : "font-bold"}`}
                  >
                    {alt.type === "red" && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                    {alt.type === "amber" && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />}
                    {alt.type === "green" && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                    {alt.type === "cyan" && <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />}
                    
                    <div className="flex-1">
                      <p>{alt.text}</p>
                      {alt.actionTab && (
                        <span className="text-[11px] underline block mt-1 opacity-80 group-hover:opacity-100">
                          Nhấp để hiệu chỉnh trong Module
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center text-[12px] text-slate-600 dark:text-slate-400 font-bold">
            Tải ròng sau Solar: <strong className="text-emerald-400">{netLoadKw.toFixed(1).replace(".", ",")} kW</strong> · Vận hành bám tải thực tế
          </div>
        </div>
      </div>

      {/* SCENARIO MANAGEMENT CARD */}
      <div className="card space-y-4">
        <div className="card-title text-sm font-semibold tracking-wider text-slate-300 uppercase flex items-center justify-between">
          <span className="flex items-center gap-2"><ClipboardList className="w-4 h-4" /> Lưu &amp; So Sánh Kịch Bản Dự Án (Tối đa 3 kịch bản)</span>
          <span className="text-xs font-mono text-sky-400">{state.scenarios?.length || 0} / 3 Đã Lưu</span>
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-center">
          <input
            type="text"
            className="inp flex-1 text-xs"
            placeholder="Nhập tên kịch bản (vd: Kịch bản trạm 1000kVA + Solar 500kWp)..."
            value={scenarioNameInput}
            onChange={(e) => setScenarioNameInput(e.target.value)}
          />
          <button
            onClick={() => {
              onSaveScenario(scenarioNameInput);
              setScenarioNameInput("");
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-4 rounded transition-colors cursor-pointer shrink-0"
          >
            Lưu Kịch Bản Hiện Tại
          </button>
        </div>

        {state.scenarios && state.scenarios.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            {state.scenarios.map((sc) => (
              <div key={sc.id} className="bg-slate-800/60 border border-slate-700 p-3 rounded-lg flex flex-col justify-between space-y-2">
                <div>
                  <div className="font-bold text-xs text-sky-300 truncate">{sc.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">Lưu lúc: {sc.timestamp}</div>
                  <div className="text-[11px] font-mono text-slate-300 mt-1">
                    <div>P trạm: <strong>{sc.state.module1?.activePowerKw?.toFixed(1).replace(".", ",") || 58.7} kW</strong></div>
                    <div>Solar: <strong>{sc.state.module3?.recommendationKw || 120} kWp</strong></div>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => onLoadScenario(sc.id)}
                    className="flex-1 bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold py-1 px-2 rounded transition-colors cursor-pointer"
                  >
                    Nạp Kịch Bản
                  </button>
                  <button
                    onClick={() => onDeleteScenario(sc.id)}
                    className="bg-rose-600/80 hover:bg-rose-700 text-white text-[11px] font-bold py-1 px-2.5 rounded transition-colors cursor-pointer"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

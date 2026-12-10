import React from "react";
import { MetricGauge } from "./MetricGauge";
import { Line, Doughnut } from "react-chartjs-2";
import {
  ShieldAlert, ClipboardList, AlertTriangle, CheckCircle2, Info
} from "lucide-react";
import { Module1Results, Module2Results, Module3Results, CableResult, generateLoadSolarCurves, calculateModule3 } from "../utils/calculator";
import { FullAppState, ProjectProfileState } from "../types";
import { useIsDarkMode } from "../utils/useIsDarkMode";
import { formatVndCompact, formatVndFull } from "../utils/formatCurrency";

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
  isDarkTheme?: boolean;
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
  isDarkTheme,
}) => {
  const [scenarioNameInput, setScenarioNameInput] = React.useState("");
  const netLoadKw = Math.max(0, m1.activePowerKw - m3.inverterPowerKw);
  const alerts: { type: "green" | "amber" | "red" | "cyan"; text: string; actionTab?: "m1" | "m2" | "m3" | "m4" }[] = [];

  // PF verification (TT 15/2014/TT-BCT)
  if (m1.powerFactor < 0.90) {
    alerts.push({
      type: "red",
      text: `Cosφ hiện tại quá thấp: ${m1.powerFactor.toFixed(2).replace(".", ",")} (< 0,90 theo TT 15/2014/TT-BCT). Cần bù phản kháng lên ≥ 0,95.`,
      actionTab: "m2"
    });
  } else if (m1.powerFactor < 0.95) {
    alerts.push({
      type: "amber",
      text: `Cosφ hiện tại: ${m1.powerFactor.toFixed(2).replace(".", ",")} — Không bị phạt nhưng chưa tối ưu tổn hao. Khuyến nghị bù lên ≥ 0,95.`,
      actionTab: "m2"
    });
  } else {
    alerts.push({
      type: "green",
      text: `Cosφ hiện tại: ${m1.powerFactor.toFixed(2).replace(".", ",")} — Đạt yêu cầu kỹ thuật lưới EVN. Không bị phạt.`
    });
  }

  // MBA transformer verification
  if (state.projectProfile.transformerKva > 0) {
    if (m1.transformerLoadPercent > 95) {
      alerts.push({
        type: "red",
        text: `MBA trạm tải quá cao: ${m1.transformerLoadPercent.toFixed(1).replace(".", ",")}%. Nguy cơ quá tải và phát nhiệt cuộn dây!`,
        actionTab: "m1"
      });
    } else if (m1.transformerLoadPercent > 80) {
      alerts.push({
        type: "amber",
        text: `MBA tải cảnh báo: ${m1.transformerLoadPercent.toFixed(1).replace(".", ",")}% — Cần theo dõi phân bổ tải đỉnh sản xuất.`,
        actionTab: "m1"
      });
    } else {
      alerts.push({
        type: "green",
        text: `Tải trạm MBA ổn định: ${m1.transformerLoadPercent.toFixed(1).replace(".", ",")}%. Ở ngưỡng khai thác an toàn.`
      });
    }
  }

  // Solar Rooftop verification
  if (m3.recSolarPowerKwp > 5) {
    alerts.push({
      type: "green",
      text: `Solar đề xuất (${m3.provinceName}): ${m3.recSolarPowerKwp.toFixed(1).replace(".", ",")} kWp (Inverter ${m3.inverterPowerKw.toLocaleString("vi-VN")} kW) giúp tiết kiệm ${formatVndCompact(m3.annualTotalBenefitVnd)}/năm (${formatVndFull(m3.annualTotalBenefitVnd)}) · Capex: ${formatVndCompact(m3.capitalCostVnd)}.`,
      actionTab: "m3"
    });

    if (m3.hasEvnFeedinRisk) {
      alerts.push({
        type: "red",
        text: "Hệ thống Solar có nguy cơ phát ngược vượt tải tối thiểu ngày nghỉ! Cân nhắc bật Zero Export hoặc kiểm tra giới hạn bán dư.",
        actionTab: "m3"
      });
    }

    if (m3.lowPfRiskAfterSolar) {
      alerts.push({
        type: "amber",
        text: "Lưu ý Cosφ khi phát Solar lớn: Công suất tác dụng lưới giảm dễ làm tụt Cosφ tổng. Cần tủ tụ bù đáp ứng nhanh.",
        actionTab: "m2"
      });
    }
  }

  // Cable voltage drop verification
  if (m4.voltageDropPercent > state.module4.allowableDropPercent) {
    alerts.push({
      type: "red",
      text: `Sụt áp cáp nguồn vượt giới hạn cho phép: ${m4.voltageDropPercent.toFixed(2).replace(".", ",")}% > ${state.module4.allowableDropPercent}%.`,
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
      text: `Sụt áp trên đường dẫn: ${m4.voltageDropPercent.toFixed(2).replace(".", ",")}% nằm trong giới hạn thiết kế IEC.`
    });
  }

  const observedDark = useIsDarkMode();
  const isDark = isDarkTheme ?? observedDark;
  const textColor = isDark ? "#f1f5f9" : "#0f172a";
  const mutedTextColor = isDark ? "#e2e8f0" : "#1e293b";
  const gridLineColor = isDark ? "#2c4160" : "#e2e8f0";
  const tooltipBgColor = isDark ? "#0f172a" : "#ffffff";
  const tooltipBorderColor = isDark ? "#475569" : "#cbd5e1";
  const tooltipTitleColor = isDark ? "#f8fafc" : "#0f172a";
  const tooltipBodyColor = isDark ? "#e2e8f0" : "#1e293b";

  const doughnutData = {
    labels: ["Tải tác dụng P (kW)", "Tải phản kháng Q (kvar)"],
    datasets: [
      {
        data: [m1.activePowerKw || 1, m1.reactivePowerKvar || 0.1],
        backgroundColor: ["#0284c7", "#d97706"],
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
          font: { family: "Inter, system-ui, sans-serif", size: 13, weight: "bold" as const },
          padding: 12
        }
      },
      tooltip: {
        backgroundColor: tooltipBgColor,
        borderColor: tooltipBorderColor,
        borderWidth: 1,
        titleColor: tooltipTitleColor,
        bodyColor: tooltipBodyColor,
        bodyFont: { family: "Inter, system-ui, sans-serif", size: 12 }
      }
    }
  };

  const hourlyCurves = generateLoadSolarCurves(
    state.module3,
    m3.recSolarPowerKwp,
    state.module3.useSystemLink ? m1.activePowerKw : state.module3.daytimeAvgLoadKw
  );
  const hourlyLabels = hourlyCurves.map(r => r.hour);
  const loadCurve = hourlyCurves.map(r => r.loadKw);
  const solarGenCurve = hourlyCurves.map(r => r.solarGenKw);
  const actualSolarCurve = hourlyCurves.map(r => r.actualSolarUsedKw);

  const lineChartData = {
    labels: hourlyLabels,
    datasets: [
      {
        label: "Tải công nghiệp (kW)",
        data: loadCurve,
        borderColor: "#d97706",
        backgroundColor: "rgba(217, 119, 6, 0.08)",
        borderWidth: 2.5,
        tension: 0.35,
        fill: true,
        pointStyle: "circle" as const,
        pointRadius: 2,
        pointHoverRadius: 6,
      },
      {
        label: "Phát Solar PV (kW)",
        data: solarGenCurve,
        borderColor: "#0284c7",
        backgroundColor: "rgba(2, 132, 199, 0.06)",
        borderWidth: 2.5,
        tension: 0.35,
        fill: true,
        pointStyle: "circle" as const,
        pointRadius: 2,
        pointHoverRadius: 6,
      },
      {
        label: "Hấp thụ Solar tự dùng (kW)",
        data: actualSolarCurve,
        borderColor: "#059669",
        borderWidth: 0,
        backgroundColor: "rgba(5, 150, 105, 0.14)",
        tension: 0.35,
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
          font: { size: 12, family: "Inter, system-ui, sans-serif", weight: "bold" as const }
        }
      },
      tooltip: {
        backgroundColor: tooltipBgColor,
        borderColor: tooltipBorderColor,
        borderWidth: 1,
        titleColor: tooltipTitleColor,
        bodyColor: tooltipBodyColor,
        bodyFont: { family: "Inter, system-ui, sans-serif", size: 12 },
        padding: 10
      }
    },
    scales: {
      y: {
        grid: { color: gridLineColor },
        ticks: { color: mutedTextColor, font: { family: "Inter, system-ui, sans-serif", size: 12, weight: "bold" as const } },
        title: { display: true, text: "Công Suất (kW)", color: textColor, font: { size: 12, family: "Inter, system-ui, sans-serif", weight: "bold" as const } }
      },
      x: {
        grid: { display: false },
        ticks: { color: mutedTextColor, font: { family: "Inter, system-ui, sans-serif", size: 12, weight: "bold" as const } }
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* System Preset & Profile Info Banner */}
      <div className="card bg-sky-50/80 dark:bg-slate-900/90 border-sky-300 dark:border-sky-600/40 p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="space-y-1">
          <div className="text-xs font-mono text-sky-800 dark:text-sky-400 uppercase tracking-wider font-bold flex flex-wrap items-center gap-2">
            <span>Hệ thống điện hiện tại:</span>
            <span className="bg-sky-100 dark:bg-sky-950 px-2.5 py-0.5 rounded text-sky-900 dark:text-sky-200 border border-sky-300 dark:border-sky-800 font-bold">
              {state.projectProfile.voltage}V · f = {state.projectProfile.frequency || 50}Hz · {state.projectProfile.systemType === "3P3W" ? "3P3W tam giác không trung tính" : "3P4W sao có trung tính"}
            </span>
          </div>
          {state.projectProfile.voltage === 210 && (
            <div className="text-[11px] font-mono text-amber-800 dark:text-amber-300 font-medium">
              *Lưu ý hệ 210V: Điện áp danh định thiết bị/một số hệ, điện áp tiêu chuẩn cấp điện là 200V.
            </div>
          )}
        </div>
        <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
          Dự án: <strong className="text-slate-900 dark:text-slate-100">{state.projectProfile.projectName}</strong>
        </div>
      </div>

      {/* KPI Display Header */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <button
          onClick={() => setActiveTab("m1")}
          className="kpi-card cyan hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">HỆ SỐ CÔNG SUẤT</div>
          <div className="kpi-value cyan text-2xl font-display font-bold mt-1">
            {m1.powerFactor > 0 ? m1.powerFactor.toFixed(3).replace(".", ",") : "—"}
          </div>
          <div className="kpi-sub mt-1">cosφ tại tủ tổng (MSB)</div>
        </button>

        <button
          onClick={() => setActiveTab("m1")}
          className="kpi-card green hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Tổng Tải Đo Đạc</div>
          <div className="kpi-value green text-2xl font-display font-bold mt-1">
            {m1.activePowerKw > 0 ? `${m1.activePowerKw.toFixed(0).replace(".", ",")}` : "—"}<span className="text-sm font-semibold ml-0.5">kW</span>
          </div>
          <div className="kpi-sub mt-1">{m1.apparentPowerKva.toFixed(0).replace(".", ",")} kVA biểu kiến</div>
        </button>

        <button
          onClick={() => setActiveTab("m3")}
          className="kpi-card amber hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Công Suất Solar</div>
          <div className="kpi-value amber text-2xl font-display font-bold mt-1">
            {m3.recSolarPowerKwp > 0 ? `${m3.recSolarPowerKwp.toFixed(1).replace(".", ",")}` : "—"}<span className="text-sm font-semibold ml-0.5">kWp</span>
          </div>
          <div className="kpi-sub mt-1">{m3.inverterPowerKw.toLocaleString("vi-VN")} kW AC · {m3.provinceName}</div>
        </button>

        <button
          onClick={() => setActiveTab("m2")}
          className="kpi-card purple hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Tụ Bù Đề Xuất</div>
          <div className="kpi-value purple text-2xl font-display font-bold mt-1">
            {m2.proposedTotalKvar > 0 ? `${m2.proposedTotalKvar.toFixed(0)}` : "0"}<span className="text-sm font-semibold ml-0.5">kVAr</span>
          </div>
          <div className="kpi-sub mt-1">{m2.proposedStepCount} cấp × {m2.proposedStepSizeKvar} kVAr</div>
        </button>

        <button
          onClick={() => setActiveTab("m4")}
          className="kpi-card cyan hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Sụt Áp Cáp Nguồn</div>
          <div className="kpi-value cyan text-2xl font-display font-bold mt-1">
            {m4.voltageDropPercent > 0 ? `${m4.voltageDropPercent.toFixed(2).replace(".", ",")}` : "—"}<span className="text-sm font-semibold ml-0.5">%</span>
          </div>
          <div className="kpi-sub mt-1">Giới hạn: {state.module4.allowableDropPercent}%</div>
        </button>

        <button
          onClick={() => setActiveTab("m3")}
          className="kpi-card green hover:scale-[1.02] cursor-pointer transition-transform text-left"
        >
          <div className="kpi-label">Tiết Kiệm / Năm</div>
          <div className="kpi-value green text-xl font-display font-bold mt-1">
            {m3.annualTotalBenefitVnd > 0 ? formatVndCompact(m3.annualTotalBenefitVnd) : "—"}
          </div>
          <div className="kpi-sub mt-1">
            Vốn: {formatVndCompact(m3.capitalCostVnd)} · Hoàn vốn {m3.discountedPaybackYears.toFixed(1).replace(".", ",")} năm
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Load Chart */}
        <div className="chart-wrap min-h-[300px] flex flex-col justify-between">
          <div className="chart-title flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
            <span>Phân Bố Công Suất Trạm Biến Áp (P VS Q)</span>
            <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 px-2 py-0.5 rounded">Tổng quan hệ thống</span>
          </div>
          <div className="flex-1 relative min-h-[220px]">
            <Doughnut data={doughnutData} options={doughnutOptions as any} />
          </div>
        </div>

        {/* Solar VS Load Profile */}
        <div className="chart-wrap min-h-[300px] flex flex-col justify-between">
          <div className="chart-title flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
            <span>Biểu Đồ Ban Ngày 06H–18H (Tải vs Solar)</span>
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded">
              {state.module3.operationMode === "zero_export" ? "Bám tải — không phát ngược" : "Tự dùng + Phát dư"}
            </span>
          </div>
          <div className="flex-1 min-h-[220px] pt-4">
            <Line data={lineChartData} options={lineChartOptions as any} />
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
            title="HỆ SỐ CÔNG SUẤT HỆ THỐNG"
            unit=""
            type="pf"
          />
          <MetricGauge
            value={m1.transformerLoadPercent}
            min={0}
            max={120}
            title="Mức mang tải Máy biến áp"
            unit="%"
            type="mba"
          />
        </div>

        {/* SCADA MONITOR ALERTS LIST & SCENARIOS */}
        <div className="card flex flex-col h-full justify-between space-y-4">
          <div>
            <div className="card-title pb-2 border-b border-slate-200 dark:border-slate-800 mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Hệ Thống Cảnh Báo &amp; Giám Sát Kỹ Thuật</span>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {alerts.map((alt, idx) => {
                const alertClasses = {
                  green: "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200",
                  amber: "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200",
                  red: "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200",
                  cyan: "bg-sky-50 dark:bg-sky-950/30 border-sky-300 dark:border-sky-800 text-sky-900 dark:text-sky-200",
                };

                return (
                  <div
                    key={idx}
                    onClick={() => alt.actionTab && setActiveTab(alt.actionTab)}
                    className={`alert flex gap-2 border p-3 rounded-md text-[13px] leading-relaxed group transition-all duration-200 ${alertClasses[alt.type]} ${alt.actionTab ? "cursor-pointer hover:border-slate-400 font-bold" : "font-bold"}`}
                  >
                    {alt.type === "red" && <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />}
                    {alt.type === "amber" && <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />}
                    {alt.type === "green" && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />}
                    {alt.type === "cyan" && <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />}

                    <div className="flex-1">
                      <p>{alt.text}</p>
                      {alt.actionTab && (
                        <span className="text-[11px] underline block mt-1 font-semibold">
                          Nhấp để hiệu chỉnh trong Module
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center text-[12px] text-slate-800 dark:text-slate-200 font-bold">
            Tải ròng sau Solar AC: <strong className="text-emerald-700 dark:text-emerald-400">{netLoadKw.toFixed(1).replace(".", ",")} kW</strong> · Vận hành bám tải thực tế
          </div>
        </div>
      </div>

      {/* SCENARIO MANAGEMENT CARD */}
      <div className="card space-y-4">
        <div className="card-title text-sm font-semibold tracking-wider text-slate-800 dark:text-slate-200 uppercase flex items-center justify-between">
          <span className="flex items-center gap-2"><ClipboardList className="w-4 h-4 text-sky-700 dark:text-sky-400" /> Lưu &amp; So Sánh Kịch Bản Dự Án (Tối đa 3 kịch bản)</span>
          <span className="text-xs font-mono text-sky-800 dark:text-sky-300 font-bold">{state.scenarios?.length || 0} / 3 Đã Lưu</span>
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
            type="button"
            onClick={() => {
              onSaveScenario(scenarioNameInput);
              setScenarioNameInput("");
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-4 rounded border border-emerald-700 transition-colors cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            Lưu Kịch Bản Hiện Tại
          </button>
        </div>

        {state.scenarios && state.scenarios.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            {state.scenarios.map((sc) => {
              const scSolar = calculateModule3(sc.state.module3, sc.state.module1?.activePowerKw, sc.state.projectProfile).recSolarPowerKwp;
              return (
                <div key={sc.id} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 p-3 rounded-lg flex flex-col justify-between space-y-2">
                  <div>
                    <div className="font-bold text-xs text-sky-800 dark:text-sky-300 truncate">{sc.name}</div>
                    <div className="text-[10px] text-slate-700 dark:text-slate-300 font-mono mt-0.5">Lưu lúc: {sc.timestamp}</div>
                    <div className="text-[11px] font-mono text-slate-800 dark:text-slate-200 mt-1">
                      <div>P trạm: <strong>{(sc.state.module1?.activePowerKw ?? 58.7).toFixed(1).replace(".", ",")} kW</strong></div>
                      <div>Solar đề xuất: <strong>{scSolar.toFixed(1).replace(".", ",")} kWp</strong></div>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => onLoadScenario(sc.id)}
                      className="flex-1 bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold py-1.5 px-2 rounded transition-colors cursor-pointer"
                    >
                      Nạp Kịch Bản
                    </button>
                    <button
                      onClick={() => onDeleteScenario(sc.id)}
                      className="bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold py-1.5 px-2.5 rounded transition-colors cursor-pointer"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};


import React, { useState, useEffect, ErrorInfo, ReactNode } from "react";
import { 
  Zap, Sun, Moon, Home, Layers, BatteryCharging, Info, 
  Download, Printer, FileSpreadsheet, RotateCcw,
  CheckCircle2, AlertTriangle, Clock, Menu, X, Landmark, Compass, ShieldCheck
} from "lucide-react";

import { FullAppState, Module1State, Module2State, Module3State, Module4State, Module5State, INITIAL_STATE, ProjectProfileState, FactoryEarthingStandard } from "./types";
import { calculateModule1, calculateModule2, calculateModule3, calculateCable, calculateModule5 } from "./utils/calculator";
import { exportToExcel } from "./utils/exporter";

import { DashboardPanel } from "./components/DashboardPanel";
import { Module1Panel } from "./components/Module1Panel";
import { Module2Panel } from "./components/Module2Panel";
import { Module3Panel } from "./components/Module3Panel";
import { Module4Panel } from "./components/Module4Panel";
import { Module5Panel } from "./components/Module5Panel";
import { QuickRefPanel } from "./components/QuickRefPanel";
import { useIsDarkMode } from "./utils/useIsDarkMode";
import { logoUrl } from "./logoData";

// Error Boundary Component
interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: undefined };
  props: ErrorBoundaryProps;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error captured by ErrorBoundary:", error, errorInfo);
  }

  private handleReset = () => {
    localStorage.removeItem("vitycalc_state_v3");
    localStorage.removeItem("vitycalc_state_v2");
    localStorage.removeItem("vitycalc_state");
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-industrial-dark flex items-center justify-center p-6 text-slate-100 font-sans">
          <div className="max-w-md w-full card border-rose-500/40 bg-rose-950/20 p-6 space-y-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 flex items-center justify-center mx-auto text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold font-display text-rose-300">Đã Xảy Ra Lỗi Hiển Thị Hoặc Tính Toán</h2>
            <p className="text-xs text-slate-300 font-mono leading-relaxed">
              Ứng dụng phát hiện dữ liệu trạng thái lưu trữ cũ hoặc không tương thích (Missing modules/inputs). Vui lòng bấm khôi phục mặc định để tiếp tục sử dụng.
            </p>
            {this.state.error && (
              <div className="p-2.5 bg-black/40 rounded text-[11px] font-mono text-rose-400 text-left overflow-auto max-h-24">
                {this.state.error.message}
              </div>
            )}
            <button
              onClick={this.handleReset}
              className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 px-4 rounded flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Khôi Phục Mặc Định &amp; Khởi Động Lại</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function MainApp() {
  // Local session persistence with deep merge fallback and migration (ngochieupc_solar_state_v1)
  const [appState, setAppState] = useState<FullAppState>(() => {
    const saved = localStorage.getItem("ngochieupc_solar_state_v1") || 
                  localStorage.getItem("vitycalc_state_v4") || 
                  localStorage.getItem("vitycalc_state_v3") || 
                  localStorage.getItem("vitycalc_state_v2") || 
                  localStorage.getItem("vitycalc_state");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const parsedM3 = parsed.module3 || {};
        const hasLegacyAreaOnly =
          parsedM3.roofLengthM === undefined &&
          parsedM3.roofAreaSqM !== undefined &&
          parsedM3.roofAreaSqM !== INITIAL_STATE.module3.roofAreaSqM;
        const parsedProfile = { ...INITIAL_STATE.projectProfile, ...(parsed.projectProfile || {}) };
        const parsedM5 = parsed.module5 || {};
        const isVnPreset = !(parsedProfile.systemPreset || "vn_380").startsWith("jp_");
        // Migrate old schema bug where VN 380V had earthingClass="class_d_100"
        const migratedEarthingClass: FactoryEarthingStandard =
          isVnPreset && (!parsedM5.earthingClass || parsedM5.earthingClass === "class_d_100")
            ? "vn_4"
            : parsedM5.earthingClass || (isVnPreset ? "vn_4" : "class_d_100");
        const migratedTargetEarth =
          isVnPreset && migratedEarthingClass === "vn_4" ? 4.0 : (parsedM5.targetEarthResistance ?? 4.0);

        return {
          ...INITIAL_STATE,
          ...parsed,
          projectProfile: parsedProfile,
          module1: { ...INITIAL_STATE.module1, ...(parsed.module1 || {}) },
          module2: { ...INITIAL_STATE.module2, ...(parsed.module2 || {}) },
          module3: {
            ...INITIAL_STATE.module3,
            ...parsedM3,
            ...(hasLegacyAreaOnly ? { roofSizingMode: "area" as const } : {})
          },
          module4: { ...INITIAL_STATE.module4, ...(parsed.module4 || {}) },
          module5: {
            ...INITIAL_STATE.module5,
            ...parsedM5,
            earthingClass: migratedEarthingClass,
            targetEarthResistance: migratedTargetEarth,
            safetyChecklist: { ...INITIAL_STATE.module5.safetyChecklist, ...(parsedM5.safetyChecklist || {}) }
          },
          scenarios: parsed.scenarios || []
        };
      } catch (e) {
        console.error("Failed to restore previous state, fallback to initial", e);
      }
    }
    return INITIAL_STATE;
  });

  const [activeTab, setActiveTab] = useState<"dashboard" | "m1" | "m2" | "m3" | "m4" | "m5" | "ref">("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>("--:--:--");
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const isDarkThemeActive = useIsDarkMode();

  // Sync state hằng thay đổi với ngochieupc_solar_state_v1
  useEffect(() => {
    localStorage.setItem("ngochieupc_solar_state_v1", JSON.stringify(appState));
  }, [appState]);

  // Synchronize dynamic active theme
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (t: "light" | "dark") => {
      if (t === "dark") {
        root.setAttribute("data-theme", "dark");
        root.classList.add("dark");
      } else {
        root.setAttribute("data-theme", "light");
        root.classList.remove("dark");
      }
    };

    if (appState.theme === "auto") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      applyTheme(mediaQuery.matches ? "dark" : "light");

      const listener = (e: MediaQueryListEvent) => {
        applyTheme(e.matches ? "dark" : "light");
      };
      mediaQuery.addEventListener("change", listener);
      return () => mediaQuery.removeEventListener("change", listener);
    } else {
      applyTheme(appState.theme || "light");
    }
  }, [appState.theme]);

  // Show scroll-to-top button
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Real-time tick clock
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(
        String(now.getHours()).padStart(2, "0") + ":" +
        String(now.getMinutes()).padStart(2, "0") + ":" +
        String(now.getSeconds()).padStart(2, "0")
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Structural computed values shared across pages hằng thay đổi (with safe inputs and project profile linking)
  const m1Res = calculateModule1(appState.module1, appState.projectProfile);
  const m2Res = calculateModule2(appState.module2, m1Res, appState.projectProfile);
  const m3Res = calculateModule3(appState.module3, m1Res.activePowerKw, appState.projectProfile);
  const m4Res = calculateCable(appState.module4, m1Res, m2Res, appState.projectProfile);
  const m5Res = calculateModule5(appState.module5);

  // Scenario management handlers (max 3 scenarios)
  const handleSaveScenario = (name: string) => {
    const newScenario = {
      id: "sc_" + Date.now(),
      name: name || `Kịch bản ${appState.scenarios.length + 1}`,
      timestamp: new Date().toLocaleString("vi-VN"),
      state: JSON.parse(JSON.stringify(appState))
    };
    const updatedScenarios = [newScenario, ...appState.scenarios].slice(0, 3);
    setAppState(prev => ({ ...prev, scenarios: updatedScenarios }));
  };

  const handleLoadScenario = (id: string) => {
    const sc = appState.scenarios.find(s => s.id === id);
    if (sc) {
      setAppState(prev => ({ ...sc.state, scenarios: prev.scenarios }));
    }
  };

  const handleDeleteScenario = (id: string) => {
    setAppState(prev => ({ ...prev, scenarios: prev.scenarios.filter(s => s.id !== id) }));
  };

  const handleUpdateProfile = (update: Partial<ProjectProfileState>) => {
    setAppState(prev => ({ ...prev, projectProfile: { ...prev.projectProfile, ...update } }));
  };

  const handleSystemPresetChange = (preset: string) => {
    let voltage = 380;
    let frequency = 50;
    let systemType: "3P4W" | "3P3W" = "3P4W";
    let capRating = 400;
    let allowableDrop = 3.0;
    let targetEarth = 4.0;
    let earthingClass: FactoryEarthingStandard = "vn_4";
    let detunedPct = 7;

    if (preset === "vn_380") { voltage = 380; frequency = 50; systemType = "3P4W"; capRating = 400; allowableDrop = 3.0; targetEarth = 4.0; earthingClass = "vn_4"; detunedPct = 7; }
    else if (preset === "vn_400") { voltage = 400; frequency = 50; systemType = "3P4W"; capRating = 400; allowableDrop = 3.0; targetEarth = 4.0; earthingClass = "vn_4"; detunedPct = 7; }
    else if (preset === "vn_415") { voltage = 415; frequency = 50; systemType = "3P4W"; capRating = 400; allowableDrop = 3.0; targetEarth = 4.0; earthingClass = "vn_4"; detunedPct = 7; }
    else if (preset === "jp_200_50") { voltage = 200; frequency = 50; systemType = "3P3W"; capRating = 220; allowableDrop = 4.0; targetEarth = 100; earthingClass = "class_d_100"; detunedPct = 6; }
    else if (preset === "jp_200_60") { voltage = 200; frequency = 60; systemType = "3P3W"; capRating = 220; allowableDrop = 4.0; targetEarth = 100; earthingClass = "class_d_100"; detunedPct = 6; }
    else if (preset === "jp_210_60") { voltage = 210; frequency = 60; systemType = "3P3W"; capRating = 220; allowableDrop = 4.0; targetEarth = 100; earthingClass = "class_d_100"; detunedPct = 6; }

    setAppState(prev => ({
      ...prev,
      projectProfile: {
        ...prev.projectProfile,
        systemPreset: preset as any,
        voltage,
        frequency,
        systemType
      },
      module1: { ...prev.module1, voltage },
      module2: { ...prev.module2, voltage, capacitorVoltageRating: capRating, detunedReactorPercent: detunedPct },
      module4: { ...prev.module4, voltage, allowableDropPercent: allowableDrop },
      module5: { ...prev.module5, targetEarthResistance: targetEarth, earthingClass }
    }));
  };

  // Expose Excel Export
  const handleExportExcel = () => {
    exportToExcel(appState, m1Res, m2Res, m3Res, m4Res, m5Res);
  };

  // Modern browser-native print trigger with clean black and white layouts
  const handlePrint = () => {
    window.print();
  };

  const handleResetAll = () => {
    if (window.confirm("Bạn có thực sự muốn khôi phục toàn bộ các trường thông số của các Module về trạng thái mặc định ban đầu?")) {
      localStorage.removeItem("vitycalc_state_v3");
      localStorage.removeItem("vitycalc_state_v2");
      localStorage.removeItem("vitycalc_state");
      setAppState(INITIAL_STATE);
    }
  };

  const setM1 = (update: Partial<Module1State>) => {
    setAppState(prev => ({ ...prev, module1: { ...prev.module1, ...update } }));
  };

  const setM2 = (update: Partial<Module2State>) => {
    setAppState(prev => ({ ...prev, module2: { ...prev.module2, ...update } }));
  };

  const setM3 = (update: Partial<Module3State>) => {
    setAppState(prev => ({ ...prev, module3: { ...prev.module3, ...update } }));
  };

  const setM4 = (update: Partial<Module4State>) => {
    setAppState(prev => ({ ...prev, module4: { ...prev.module4, ...update } }));
  };

  const setM5 = (update: Partial<Module5State>) => {
    setAppState(prev => ({ ...prev, module5: { ...prev.module5, ...update } }));
  };

  const currentTabTitle = {
    dashboard: "Tổng Quan Trạm Biến Áp & Solar",
    m1: "Tính Toán Công Suất Điện 3 Pha",
    m2: "Tủ bù công suất phản kháng & rơ-le C/K",
    m3: "Quy Hoạch Điện Mặt Trời Áp Mái Bám Tải",
    m4: "Sizing Tiết Diện Cáp & Sụt Áp IEC",
    m5: "Bảo Vệ, Nối Đất & An Toàn Điện",
    ref: "Tiêu Chuẩn & Tra Cứu Kỹ Thuật"
  }[activeTab];

  return (
    <div className="min-h-screen bg-industrial-dark text-[#0f172a] dark:text-[#f8fafc] font-sans antialiased relative selection:bg-sky-500/30">
      <div className="grid-overlay" />

      {/* Side sidebar menu */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-slate-50 dark:bg-[#0e1726] border-r border-slate-300 dark:border-[#2c4160] z-50 flex flex-col justify-between transform transition-transform duration-300 ease-in-out md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div>
          <div className="p-5 border-b border-slate-300 dark:border-[#2c4160] flex justify-between items-center bg-white dark:bg-[#111a2e]">
            <div>
              <div className="font-display font-bold text-2xl tracking-wider text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
                <img src={logoUrl} alt="NGOCHIEUPC SOLAR" className="h-11 w-auto max-w-[190px] object-contain bg-white rounded-lg px-1 shrink-0" />
                <span className="sr-only">NGOCHIEUPC SOLAR — Tính toán điện & Solar EPC</span>
              </div>
              <div className="text-[11px] font-bold tracking-wider text-slate-700 dark:text-slate-300 uppercase mt-1">
                Tính toán điện & Solar EPC v2.0
              </div>
              <div className="text-[10px] normal-case tracking-normal leading-relaxed mt-1 text-slate-700 dark:text-slate-300 font-medium">
                <a href="tel:+84766396699" className="hover:text-sky-700 dark:hover:text-sky-300">Tel: 0766.39.6699</a><br />
                <a href="https://zalo.me/0908923886" target="_blank" rel="noreferrer" className="hover:text-sky-700 dark:hover:text-sky-300">Zalo: 0908923886</a><br />
                <a href="https://facebook.com/ngochieupc" target="_blank" rel="noreferrer" className="hover:text-sky-700 dark:hover:text-sky-300">Facebook: facebook.com/ngochieupc</a>
              </div>
            </div>
            <button
              type="button"
              className="md:hidden text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer p-1 rounded focus:outline-none focus:ring-2 focus:ring-sky-500"
              onClick={() => setSidebarOpen(false)}
              aria-label="Đóng menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1.5" aria-label="Điều hướng chính">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300 block px-3 mb-2">QUẢN TRỊ TRẠM BIẾN ÁP</span>
            
            <button
              type="button"
              onClick={() => { setActiveTab("dashboard"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 border ${
                activeTab === "dashboard"
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm dark:bg-sky-600 dark:text-white dark:border-sky-400"
                  : "bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:bg-sky-50 dark:hover:bg-slate-800 hover:border-sky-400"
              }`}
            >
              <Compass className="w-4.5 h-4.5 shrink-0" />
              <span>Dashboard Giám Sát</span>
            </button>

            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300 block px-3 pt-3 mb-2">PHÂN TÍCH CHUYÊN SÂU</span>

            <button
              type="button"
              onClick={() => { setActiveTab("m1"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 border ${
                activeTab === "m1"
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm dark:bg-sky-600 dark:text-white dark:border-sky-400"
                  : "bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:bg-sky-50 dark:hover:bg-slate-800 hover:border-sky-400"
              }`}
            >
              <Zap className="w-4.5 h-4.5 shrink-0" />
              <span>Công Suất Điện 3 Pha</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab("m2"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 border ${
                activeTab === "m2"
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm dark:bg-sky-600 dark:text-white dark:border-sky-400"
                  : "bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:bg-sky-50 dark:hover:bg-slate-800 hover:border-sky-400"
              }`}
            >
              <BatteryCharging className="w-4.5 h-4.5 shrink-0" />
              <span>Tính Toán Tụ Bù Cosφ</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab("m3"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 border ${
                activeTab === "m3"
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm dark:bg-sky-600 dark:text-white dark:border-sky-400"
                  : "bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:bg-sky-50 dark:hover:bg-slate-800 hover:border-sky-400"
              }`}
            >
              <Sun className="w-4.5 h-4.5 shrink-0" />
              <span>Điện Mặt Trời Áp Mái Bám Tải</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab("m4"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 border ${
                activeTab === "m4"
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm dark:bg-sky-600 dark:text-white dark:border-sky-400"
                  : "bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:bg-sky-50 dark:hover:bg-slate-800 hover:border-sky-400"
              }`}
            >
              <Layers className="w-4.5 h-4.5 shrink-0" />
              <span>Chọn Tiết Diện Cáp & Sụt Áp IEC</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab("m5"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 border ${
                activeTab === "m5"
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm dark:bg-sky-600 dark:text-white dark:border-sky-400"
                  : "bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:bg-sky-50 dark:hover:bg-slate-800 hover:border-sky-400"
              }`}
            >
              <ShieldCheck className={`w-4.5 h-4.5 shrink-0 ${activeTab === "m5" ? "text-white" : "text-emerald-600 dark:text-emerald-400"}`} />
              <span>Bảo Vệ &amp; Nối Đất</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab("ref"); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] font-bold tracking-wide transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 border ${
                activeTab === "ref"
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm dark:bg-sky-600 dark:text-white dark:border-sky-400"
                  : "bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:bg-sky-50 dark:hover:bg-slate-800 hover:border-sky-400"
              }`}
            >
              <Info className="w-4.5 h-4.5 shrink-0" />
              <span>Tiêu Chuẩn &amp; Tra Cứu</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer Engineering Signature */}
        <div className="p-3.5 border-t border-slate-300 dark:border-[#2c4160] bg-slate-100 dark:bg-[#0f1b2d] text-center text-[11px] space-y-1 text-slate-800 dark:text-slate-200 font-bold">
          <div>Cố vấn: NgocHieuPC</div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Hotline: 0766 396 699</div>
          <div className="text-[10px] text-slate-700 dark:text-slate-300">Zalo: 0908 923 886</div>
        </div>
      </aside>

      {/* Main Container screen */}
      <div className="md:ml-64 flex flex-col min-h-screen relative z-10">
        {/* Top Header Controls bar */}
        <header className="h-16 bg-white/95 dark:bg-[#0e1726]/95 backdrop-filter backdrop-blur-md border-b border-slate-300 dark:border-[#2c4160] px-6 flex justify-between items-center sticky top-0 z-40 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="md:hidden text-slate-800 dark:text-slate-100 hover:text-sky-700 dark:hover:text-sky-300 p-1.5 rounded cursor-pointer border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img src={logoUrl} alt="NGOCHIEUPC SOLAR" className="h-10 w-auto max-w-[170px] object-contain bg-white rounded-lg px-1 shrink-0" />
            <div className="font-sans font-bold text-xl text-slate-900 dark:text-slate-100 tracking-wide md:block hidden">
              <div className="font-sans font-bold text-lg text-slate-900 dark:text-white">{currentTabTitle}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Selector Toggle Group */}
            <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-slate-900 p-1 rounded-lg border border-slate-300 dark:border-slate-700" role="group" aria-label="Chọn giao diện Sáng Tối">
              <button
                type="button"
                onClick={() => setAppState(prev => ({ ...prev, theme: "light" }))}
                className={`choice-btn px-2 py-1 rounded flex items-center gap-1 text-[11px] font-bold ${
                  appState.theme === "light" ? "choice-btn-active" : "choice-btn-idle"
                }`}
                title="Giao diện sáng (Light Mode)"
                aria-pressed={appState.theme === "light"}
              >
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Sáng</span>
              </button>
              <button
                type="button"
                onClick={() => setAppState(prev => ({ ...prev, theme: "dark" }))}
                className={`choice-btn px-2 py-1 rounded flex items-center gap-1 text-[11px] font-bold ${
                  appState.theme === "dark" ? "choice-btn-active" : "choice-btn-idle"
                }`}
                title="Giao diện tối (Dark Mode)"
                aria-pressed={appState.theme === "dark"}
              >
                <Moon className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Tối</span>
              </button>
              <button
                type="button"
                onClick={() => setAppState(prev => ({ ...prev, theme: "auto" }))}
                className={`choice-btn px-2 py-1 rounded flex items-center justify-center text-[10px] font-bold tracking-wider ${
                  appState.theme === "auto" ? "choice-btn-active-green" : "choice-btn-idle"
                }`}
                title="Tự động đồng bộ cài đặt thiết bị (Auto Mode)"
                aria-pressed={appState.theme === "auto"}
              >
                AUTO
              </button>
            </div>

            {/* Clock */}
            <div className="hidden sm:flex text-[12px] font-bold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-3 py-1 rounded items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>UTC+7: {currentTime}</span>
            </div>

             {/* Quick action triggers */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleExportExcel}
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-sky-800 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-slate-700 hover:border-sky-500 text-[13px] font-bold py-1.5 px-3 rounded flex items-center gap-1.5 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500"
                title="Xuất bảng dữ liệu XLSX sang Excel"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Excel Report</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-slate-700 hover:border-emerald-500 text-[13px] font-bold py-1.5 px-3 rounded flex items-center gap-1.5 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
                title="In quyết toán kỹ thuật 3 pha sụt áp"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Print / PDF</span>
              </button>

              <button
                type="button"
                onClick={handleResetAll}
                className="bg-white dark:bg-slate-800 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:border-rose-500 text-[13px] font-bold py-1.5 px-2.5 rounded cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500"
                title="Khôi phục toàn bộ Module về gốc"
                aria-label="Khôi phục toàn bộ Module về gốc"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Dynamic page container */}
        <div className="px-4 md:px-6 pt-4 max-w-[1600px] w-full mx-auto">
          <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 shadow-sm space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <span className="font-bold text-sm text-slate-900 dark:text-slate-100 pb-2">Hồ sơ dự án</span>
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">Tên dự án
                <input aria-label="Tên dự án" className="block mt-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm font-medium min-w-[200px]" value={appState.projectProfile.projectName} onChange={(e) => setAppState(prev => ({ ...prev, projectProfile: { ...prev.projectProfile, projectName: e.target.value } }))} />
              </label>
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">Hệ điện (Preset)
                <select
                  aria-label="Hệ điện Preset"
                  className="block mt-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-sm font-bold text-sky-800 dark:text-sky-300"
                  value={appState.projectProfile.systemPreset || "vn_380"}
                  onChange={(e) => handleSystemPresetChange(e.target.value)}
                >
                  <option value="vn_380">Việt Nam 3 pha 380V/50Hz (3P4W — Mặc định)</option>
                  <option value="vn_400">Việt Nam 3 pha 400V/50Hz (3P4W)</option>
                  <option value="vn_415">Việt Nam 3 pha 415V/50Hz (3P4W)</option>
                  <option value="jp_200_50">Tùy chọn Nhật Bản 3 pha 200V/50Hz (3P3W Tam giác)</option>
                  <option value="jp_200_60">Tùy chọn Nhật Bản 3 pha 200V/60Hz (3P3W Tam giác)</option>
                  <option value="jp_210_60">Tùy chọn Nhật Bản 3 pha 210V/60Hz (3P3W ĐD Thiết Bị)</option>
                </select>
              </label>
              <div className="text-[11px] font-mono text-slate-800 dark:text-slate-200 py-1 px-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded">
                <div>U = <strong className="text-slate-950 dark:text-white">{appState.projectProfile.voltage}V</strong> | f = <strong className="text-slate-950 dark:text-white">{appState.projectProfile.frequency || 50}Hz</strong></div>
                <div>Kiểu: <strong className="text-sky-800 dark:text-sky-300">{appState.projectProfile.systemType || "3P4W"}</strong></div>
              </div>
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">S_mba (kVA)
                <input aria-label="Công suất máy biến áp S_mba" type="number" className="block mt-1 w-28 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm font-bold" value={appState.projectProfile.transformerKva} onChange={(e) => { const v = Number(e.target.value) || 0; setAppState(prev => ({ ...prev, projectProfile: { ...prev.projectProfile, transformerKva: v }, module1: { ...prev.module1, transformerKva: v } })); }} />
              </label>
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">uk%
                <input aria-label="Điện áp ngắn mạch uk" type="number" step="0.1" className="block mt-1 w-20 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm font-bold" value={appState.projectProfile.transformerUkPercent} onChange={(e) => { const v = Number(e.target.value.replace(',', '.')) || 0; setAppState(prev => ({ ...prev, projectProfile: { ...prev.projectProfile, transformerUkPercent: v } })); }} />
              </label>
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">cosφ mục tiêu
                <input aria-label="Hệ số công suất mục tiêu" type="number" step="0.01" min="0.5" max="1" className="block mt-1 w-24 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm font-bold" value={appState.projectProfile.targetCosphi} onChange={(e) => { const v = Number(e.target.value.replace(',', '.')) || 0; setAppState(prev => ({ ...prev, projectProfile: { ...prev.projectProfile, targetCosphi: v }, module2: { ...prev.module2, targetPf: v } })); }} />
              </label>
            </div>

            {/* Quick System Preset Button Strip */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800" role="group" aria-label="Chọn nhanh Preset Hệ điện">
              <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 mr-1">Chọn nhanh hệ điện:</span>
              {[
                { id: "vn_380", label: "VN 380V / 50Hz (Mặc định)" },
                { id: "vn_400", label: "VN 400V / 50Hz" },
                { id: "vn_415", label: "VN 415V / 50Hz" },
                { id: "jp_200_50", label: "Nhật 200V / 50Hz (Tùy chọn)" },
                { id: "jp_200_60", label: "Nhật 200V / 60Hz (Tùy chọn)" },
                { id: "jp_210_60", label: "Nhật 210V / 60Hz (Tùy chọn)" }
              ].map((p) => {
                const isSelected = (appState.projectProfile.systemPreset || "vn_380") === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSystemPresetChange(p.id)}
                    className={`choice-btn px-2.5 py-1 text-[11px] font-mono ${isSelected ? "choice-btn-active" : "choice-btn-idle"}`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
          {activeTab === "dashboard" && (
            <DashboardPanel
              state={appState}
              m1={m1Res}
              m2={m2Res}
              m3={m3Res}
              m4={m4Res}
              setActiveTab={setActiveTab}
              onSaveScenario={handleSaveScenario}
              onLoadScenario={handleLoadScenario}
              onDeleteScenario={handleDeleteScenario}
              onUpdateProfile={handleUpdateProfile}
              isDarkTheme={isDarkThemeActive}
            />
          )}

          {activeTab === "m1" && (
            <Module1Panel
              state={appState.module1}
              profile={appState.projectProfile}
              onChange={setM1}
            />
          )}

          {activeTab === "m2" && (
            <Module2Panel
              state={appState.module2}
              profile={appState.projectProfile}
              m1Result={m1Res}
              onChange={setM2}
            />
          )}

          {activeTab === "m3" && (
            <Module3Panel
              state={appState.module3}
              profile={appState.projectProfile}
              onChange={setM3}
              m1Result={m1Res}
            />
          )}

          {activeTab === "m4" && (
            <Module4Panel
              state={appState.module4}
              profile={appState.projectProfile}
              m1Result={m1Res}
              m2Result={m2Res}
              onChange={setM4}
            />
          )}

          {activeTab === "m5" && (
            <Module5Panel
              state={appState.module5}
              profile={appState.projectProfile}
              onChange={setM5}
              m1={m1Res}
              m2={m2Res}
              m3={m3Res}
              m4={m4Res}
            />
          )}

          {activeTab === "ref" && (
            <QuickRefPanel />
          )}
        </main>

        {/* Global Footer Signature */}
        <footer className="py-6 border-t border-[#cbd5e1] dark:border-[#23354e] bg-slate-100 dark:bg-[#0f1b2d] text-center text-[13px] text-slate-700 dark:text-slate-300 no-print">
          <div>Ứng dụng Thiết kế Kỹ thuật Thiết bị Điện Trạm Biến Áp &amp; Solar EPC Toàn Quốc — NGOCHIEUPC SOLAR</div>
          <div className="text-[12px] text-slate-700 dark:text-slate-300 mt-1">
            <img src={logoUrl} alt="NGOCHIEUPC SOLAR" className="h-12 w-auto max-w-[220px] object-contain bg-white rounded-lg px-2 mx-auto mb-2" /> Tel: <a href="tel:+84766396699" className="font-bold text-emerald-700 dark:text-emerald-400">0766.39.6699</a> — Zalo: <a href="https://zalo.me/0908923886" target="_blank" rel="noreferrer" className="font-bold text-emerald-700 dark:text-emerald-400">0908923886</a> — Facebook: <a href="https://facebook.com/ngochieupc" target="_blank" rel="noreferrer" className="font-bold text-emerald-700 dark:text-emerald-400">facebook.com/ngochieupc</a>
          </div>
        </footer>

        {/* Floating back-to-top HOME button next to scrollbar */}
        {showScrollTop && (
          <button
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 bg-sky-600 hover:bg-sky-700 text-white p-3.5 rounded-full shadow-xl z-50 cursor-pointer transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center border border-white/20 animate-bounce no-print"
            title="Quay về Đầu Trang"
          >
            <Home className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
// NGOCHIEUPC SOLAR - bản cập nhật triển khai Vercel cisolar
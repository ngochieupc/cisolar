/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CableData {
  size: number; // mm²
  ampacityCu: number; // Ampere in air/tray
  ampacityAl: number; // Ampere in air/tray
  rCu: number; // Resistance Ohm/km at 70°C
  rAl: number; // Resistance Ohm/km at 70°C
  x: number; // Reactance Ohm/km
}

export const CABLE_TABLE: CableData[] = [
  { size: 1.5, ampacityCu: 20, ampacityAl: 0, rCu: 14.8, rAl: 0, x: 0.101 },
  { size: 2.5, ampacityCu: 27, ampacityAl: 0, rCu: 8.91, rAl: 0, x: 0.095 },
  { size: 4, ampacityCu: 36, ampacityAl: 0, rCu: 5.57, rAl: 0, x: 0.09 },
  { size: 6, ampacityCu: 46, ampacityAl: 0, rCu: 3.71, rAl: 0, x: 0.085 },
  { size: 10, ampacityCu: 63, ampacityAl: 41, rCu: 2.21, rAl: 3.63, x: 0.08 },
  { size: 16, ampacityCu: 85, ampacityAl: 55, rCu: 1.38, rAl: 2.28, x: 0.08 },
  { size: 25, ampacityCu: 112, ampacityAl: 86, rCu: 0.87, rAl: 1.43, x: 0.08 },
  { size: 35, ampacityCu: 138, ampacityAl: 106, rCu: 0.62, rAl: 1.02, x: 0.075 },
  { size: 50, ampacityCu: 168, ampacityAl: 129, rCu: 0.46, rAl: 0.76, x: 0.075 },
  { size: 70, ampacityCu: 213, ampacityAl: 164, rCu: 0.32, rAl: 0.53, x: 0.075 },
  { size: 95, ampacityCu: 258, ampacityAl: 198, rCu: 0.23, rAl: 0.38, x: 0.075 },
  { size: 120, ampacityCu: 299, ampacityAl: 230, rCu: 0.18, rAl: 0.30, x: 0.075 },
  { size: 150, ampacityCu: 344, ampacityAl: 265, rCu: 0.15, rAl: 0.24, x: 0.075 },
  { size: 185, ampacityCu: 392, ampacityAl: 302, rCu: 0.12, rAl: 0.20, x: 0.075 },
  { size: 240, ampacityCu: 461, ampacityAl: 355, rCu: 0.09, rAl: 0.15, x: 0.075 },
  { size: 300, ampacityCu: 530, ampacityAl: 408, rCu: 0.07, rAl: 0.12, x: 0.075 },
  { size: 400, ampacityCu: 610, ampacityAl: 470, rCu: 0.05, rAl: 0.09, x: 0.075 }
];

export interface ProjectProfileState {
  projectName: string;
  systemPreset: "vn_380" | "vn_400" | "vn_415" | "jp_200_50" | "jp_200_60" | "jp_210_60";
  voltage: number; // 380, 400, 415, 200, 210
  frequency: number; // 50 or 60 Hz
  systemType: "3P4W" | "3P3W"; // 3P4W star with neutral vs 3P3W delta no neutral
  transformerKva: number; // S_mba
  transformerUkPercent: number; // uk% e.g. 4.0
  targetCosphi: number; // target cosphi e.g. 0.95
}

export interface Module1State {
  voltage: number; // U (V)
  inputMode: "currents" | "power" | "apparent"; // 3 phương án nhập: dòng 3 pha / P+cosphi / S+cosphi
  currentR: number; // IR (A)
  currentS: number; // IS (A)
  currentT: number; // IT (A)
  activePowerKw: number; // P (kW) for mode 'power'
  apparentPowerKva: number; // S (kVA) for mode 'apparent'
  cosphi: number; // Power factor
  kwhConsumption: number; // monthly kWh context
  transformerKva: number; // Transformer capacity (kVA)
  useSystemLink: boolean;
}

export interface Module2State {
  loadKw: number; // P (kW)
  currentPf: number; // cosphi 1
  targetPf: number; // cosphi 2
  voltage: number; // V (V)
  capacitorVoltageRating: number; // 220 | 230 | 240 | 400 | 440 | 480 V
  minLoadKw: number; // Pmin for overcompensation check
  thdPercent: number; // THD% for detuned reactor warning (> 8% triggers 7% or 6% detuned reactor recommendation)
  hasDetunedReactor: boolean; // cuộn kháng lọc sóng hài
  detunedReactorPercent: number; // 6 or 7%
  ctRatioPrimary: number; // Primary current
  ctRatioSecondary: number; // Secondary current
  selectedStepSize: number; // e.g., 20, 25, 30, 40, 50 kVAr
  existingCapKvar: number; // Công suất tủ tụ bù hiện hữu (kVAr)
  existingCapSteps: number; // Số cấp tủ tụ bù hiện hữu
  useSystemLink: boolean;
}

export interface Module3State {
  radiationMode?: "pvout_province" | "psh_manual"; // Mặc định PVout tỉnh EVN 2026; tùy chọn nhập tay PSH/PR
  provinceId?: string; // Mã tỉnh thành theo EVN 2026 (34 tỉnh)
  region: "north" | "central" | "south"; // Bắc / Trung / Nam (dự phòng/tương thích)
  peakSunHours: number; // PSH (h/ngày) - dùng khi chọn chế độ nhập tay PSH/PR
  performanceRatio: number; // PR (e.g. 0.80) - dùng khi chọn chế độ nhập tay PSH/PR
  daytimeAvgLoadKw: number; // kW average load in daylight
  daytimeMinLoadKw: number; // kW minimum daytime / holiday load
  operatingDaysPerYear: number; // Số ngày làm việc/năm (mặc định 300)
  actualLoadCurrent: number; // Current (A)
  pf: number; // Cosphi during daytime
  operatingHours: number; // hours of factory ops
  roofAreaSqM: number; // available Roof Area
  roofLengthM: number; // Chiều dài mái (m)
  roofWidthM: number; // Chiều rộng mái (m)
  roofSizingMode: "dimensions" | "area"; // Tính từ Dài×Rộng hoặc chỉ nhập diện tích + %
  roofSetbackM: number; // Khoảng lùi biên mái (m), mặc định 0.6m
  panelGapMm: number; // Khe hở giữa tấm (mm), mặc định 20mm
  walkwayWidthM: number; // Chiều rộng lối đi bảo trì (m), mặc định 0.6m
  concreteTiltDeg: number; // Độ nghiêng dàn pin mái bê tông (°), mặc định 12°
  usableRoofRatio: number; // e.g. 0.75 (75% usable roof when using area-only mode)
  roofType: "metal" | "concrete" | "deck";
  operationMode: "zero_export" | "self_consumption" | "unlimited"; // 3 phương án vận hành
  surplusFeedinRateVnd: number; // 844.8 đ/kWh (NĐ 58/2025 & NĐ 243/2026)
  electricityRateVnd: number; // standard or average cost (VND/kWh)
  installationCostPerKwpVnd: number; // VND per kWp installed (đ/kWp)
  selectedPanelId?: string;
  dcAcRatio: number; // e.g. 1.15
  useSystemLink: boolean;
}

export interface SolarPanelData {
  id: string;
  brand: string;
  model: string;
  powerWp: number;
  efficiency: number;
  dimensions: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  area: number;
  weight: number;
  cellType: string;
}

export const SOLAR_PANELS: SolarPanelData[] = [
  {
    id: "longi-650-x10",
    brand: "LONGi Hi-MO X10",
    model: "LR7-72HVH-650M",
    powerWp: 650,
    efficiency: 24.1,
    dimensions: "2382 × 1134 × 30 mm",
    lengthMm: 2382,
    widthMm: 1134,
    thicknessMm: 30,
    area: 2.701,
    weight: 28.5,
    cellType: "HPBC 2.0 Back-Contact Single Glass"
  },
  {
    id: "ja-630-bifacial",
    brand: "JA Solar",
    model: "JAM72D42-630/LB",
    powerWp: 630,
    efficiency: 22.5,
    dimensions: "2465 × 1134 × 30 mm",
    lengthMm: 2465,
    widthMm: 1134,
    thicknessMm: 30,
    area: 2.795,
    weight: 34.6,
    cellType: "N-type Double Glass Bifacial (16BB)"
  },
  {
    id: "longi-640-bc",
    brand: "LONGi Solar",
    model: "LR7-72HVHF-640M",
    powerWp: 640,
    efficiency: 23.7,
    dimensions: "2382 × 1134 × 30 mm",
    lengthMm: 2382,
    widthMm: 1134,
    thicknessMm: 30,
    area: 2.701,
    weight: 28.5,
    cellType: "BC-Cell HPBC 2.0 Single Glass"
  },
  {
    id: "jinko-605-mono",
    brand: "Jinko Solar",
    model: "JKM605N-72HL4-(V)",
    powerWp: 605,
    efficiency: 23.42,
    dimensions: "2278 × 1134 × 30 mm",
    lengthMm: 2278,
    widthMm: 1134,
    thicknessMm: 30,
    area: 2.583,
    weight: 27.0,
    cellType: "Tiger Neo N-type Mono-facial"
  },
  {
    id: "trina-700-vertex",
    brand: "Trina Solar",
    model: "TSM-700DE21",
    powerWp: 700,
    efficiency: 22.5,
    dimensions: "2384 × 1303 × 33 mm",
    lengthMm: 2384,
    widthMm: 1303,
    thicknessMm: 33,
    area: 3.106,
    weight: 38.7,
    cellType: "Vertex Dual Glass N-type TOPCon Ultimate"
  }
];

export interface Module4State {
  loadKw: number; // kW
  currentA: number; // A
  cableLength: number; // meters
  cableMaterial: "copper" | "aluminum";
  insulationType: "xlpe" | "pvc";
  installationMethod: "tray" | "conduit" | "underground";
  groupCircuitsCount: number; // số mạch đi chung k_nhóm
  ambientTemp: number; // °C
  allowableDropPercent: number; // e.g. 3%
  cosphi: number; // PF
  voltage: number; // U (V)
  shortCircuitDurationSec: number; // t (s) for thermal withstand check S >= Isc*sqrt(t)/k
  useSystemLink: boolean;
}

export type FactoryEarthingStandard =
  | "vn_4"
  | "vn_1"
  | "vn_10"
  | "class_d_100"
  | "class_d_500"
  | "custom";

export interface Module5State {
  // (a) Hệ thống Điện Mặt Trời (Solar PV — TCVN 7447-7-712, QCVN 25:2025/BCT, yêu cầu Inverter ≤ 4Ω)
  solarSoilResistivity?: number; // rho (Ohm.m)
  solarElectrodeLength?: number; // L (m)
  solarElectrodeDiameter?: number; // d (m)
  solarElectrodeCount?: number; // n
  solarTargetResistance?: number; // mục tiêu ≤ 4.0 Ohm
  solarFrameGrounded?: boolean; // Nối đất khung tấm pin & kết cấu giá đỡ
  solarInverterGrounded?: boolean; // Nối đất vỏ Inverter DC/AC
  solarSpdGrounded?: boolean; // Nối đất chống sét lan truyền SPD DC/AC

  // (b) Hệ thống Điện Nhà Máy (Trạm biến áp, tủ điện, PE/PEN)
  soilResistivity: number; // rho (Ohm.m) e.g. 100
  electrodeLength: number; // L (m) e.g. 2.5
  electrodeDiameter: number; // d (m) e.g. 0.016
  electrodeCount: number; // n e.g. 6
  electrodeSpacing: number; // s (m) e.g. 3.0
  targetEarthResistance: number; // Ohm, mặc định 4.0 theo QCVN VN (hoặc 100/500 nếu chọn Nhật Class D)
  earthingClass: FactoryEarthingStandard;
  hasElb05Sec: boolean; // Earth Leakage Breaker cutting within 0.5s
  safetyChecklist: {
    loto: boolean;
    voltageZeroCheck: boolean;
    temporaryEarthing: boolean;
    rcdInstalled: boolean;
    spdInstalled: boolean;
    pvDcWarningLabels: boolean;
    elbInstalled: boolean; // Relay chống rò ELB cho hệ 200V / hạ áp
    freqCheck: boolean; // Kiểm tra tần số khu vực 50/60Hz
    phaseSeqCheck: boolean; // Kiểm tra thứ tự pha trước khi đóng điện động cơ
  };
}

export interface ScenarioData {
  id: string;
  name: string;
  timestamp: string;
  state: FullAppState;
}

export interface FullAppState {
  projectProfile: ProjectProfileState;
  module1: Module1State;
  module2: Module2State;
  module3: Module3State;
  module4: Module4State;
  module5: Module5State;
  scenarios: ScenarioData[];
  theme: "dark" | "light" | "auto";
}

export const INITIAL_STATE: FullAppState = {
  projectProfile: {
    projectName: "Dự Án Trạm Biến Áp & Solar Nhà Xưởng",
    systemPreset: "vn_380",
    voltage: 380,
    frequency: 50,
    systemType: "3P4W",
    transformerKva: 1000,
    transformerUkPercent: 4.0,
    targetCosphi: 0.95
  },
  module1: {
    voltage: 380,
    inputMode: "currents",
    currentR: 100,
    currentS: 110,
    currentT: 105,
    activePowerKw: 58.7,
    apparentPowerKva: 69.1,
    cosphi: 0.85,
    kwhConsumption: 120000,
    transformerKva: 1000,
    useSystemLink: true
  },
  module2: {
    loadKw: 250,
    currentPf: 0.78,
    targetPf: 0.95,
    voltage: 380,
    capacitorVoltageRating: 400,
    minLoadKw: 50,
    thdPercent: 5.0,
    hasDetunedReactor: true,
    detunedReactorPercent: 7,
    ctRatioPrimary: 600,
    ctRatioSecondary: 5,
    selectedStepSize: 25,
    existingCapKvar: 200,
    existingCapSteps: 8,
    useSystemLink: true
  },
  module3: {
    radiationMode: "pvout_province",
    provinceId: "ho-chi-minh",
    region: "south",
    peakSunHours: 5.0,
    performanceRatio: 0.80,
    daytimeAvgLoadKw: 350,
    daytimeMinLoadKw: 150,
    operatingDaysPerYear: 300,
    actualLoadCurrent: 550,
    pf: 0.85,
    operatingHours: 10,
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
    installationCostPerKwpVnd: 13500000, // 13.5M đ/kWp
    selectedPanelId: "longi-650-x10",
    dcAcRatio: 1.15,
    useSystemLink: true
  },
  module4: {
    loadKw: 150,
    currentA: 260,
    cableLength: 120,
    cableMaterial: "copper",
    insulationType: "xlpe",
    installationMethod: "tray",
    groupCircuitsCount: 1,
    ambientTemp: 35,
    allowableDropPercent: 3.0,
    cosphi: 0.85,
    voltage: 380,
    shortCircuitDurationSec: 1.0,
    useSystemLink: true
  },
  module5: {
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
    targetEarthResistance: 4.0,
    earthingClass: "vn_4",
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
  },
  scenarios: [],
  theme: "auto"
};

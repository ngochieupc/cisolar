/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CABLE_TABLE,
  CableData,
  Module1State,
  Module2State,
  Module3State,
  Module4State,
  Module5State,
  ProjectProfileState,
  SOLAR_PANELS,
  INITIAL_STATE
} from "../types";

export function cosToTan(cosphi: number): number {
  const c = cosphi ?? 0.85;
  if (c <= 0 || c >= 1) return 0;
  const sinphi = Math.sqrt(1 - c * c);
  return sinphi / c;
}

export function cosToSin(cosphi: number): number {
  const c = cosphi ?? 0.85;
  if (c < 0 || c > 1) return 0;
  return Math.sqrt(1 - c * c);
}

// ==========================================
// MODULE 1 — CALCULATORS (3 Pha)
// ==========================================
export interface Module1Results {
  avgCurrent: number; // A
  activePowerKw: number; // kW
  apparentPowerKva: number; // kVA
  reactivePowerKvar: number; // kVAr
  powerFactor: number;
  neutralCurrentA: number; // A (120 degree vector assumption)
  transformerLoadPercent: number; // %
  estimatedIscKa: number; // kA short circuit current at LV
  loadAlertColor: "emerald" | "amber" | "rose";
  loadText: string;
}

export function calculateModule1(inputs?: Module1State, profile?: ProjectProfileState): Module1Results {
  const safeInputs = inputs || INITIAL_STATE.module1;
  const safeProfile = profile || INITIAL_STATE.projectProfile;

  const voltage = safeInputs.useSystemLink ? safeProfile.voltage : (safeInputs.voltage ?? 380);
  const transformerKva = safeInputs.useSystemLink ? safeProfile.transformerKva : (safeInputs.transformerKva ?? 1000);
  const ukPercent = safeProfile.transformerUkPercent ?? 4.0;
  const is3P3W = safeProfile.systemType === "3P3W";

  let avgCurrent = 0;
  let activePowerKw = 0;
  let apparentPowerKva = 0;
  let reactivePowerKvar = 0;
  let cosphi = safeInputs.cosphi ?? 0.85;

  if (safeInputs.inputMode === "power") {
    activePowerKw = safeInputs.activePowerKw ?? 58.7;
    apparentPowerKva = cosphi > 0 ? activePowerKw / cosphi : activePowerKw;
    avgCurrent = (apparentPowerKva * 1000) / (Math.sqrt(3) * voltage);
  } else if (safeInputs.inputMode === "apparent") {
    apparentPowerKva = safeInputs.apparentPowerKva ?? 69.1;
    activePowerKw = apparentPowerKva * cosphi;
    avgCurrent = (apparentPowerKva * 1000) / (Math.sqrt(3) * voltage);
  } else {
    // currents mode (IR, IS, IT)
    const currentR = safeInputs.currentR ?? 100;
    const currentS = safeInputs.currentS ?? 110;
    const currentT = safeInputs.currentT ?? 105;
    avgCurrent = (currentR + currentS + currentT) / 3;

    activePowerKw = (Math.sqrt(3) * voltage * avgCurrent * cosphi) / 1000;
    apparentPowerKva = (Math.sqrt(3) * voltage * avgCurrent) / 1000;
  }

  const sinphi = cosToSin(cosphi);
  reactivePowerKvar = apparentPowerKva * sinphi;

  // Neutral current 120 degree vector sum formula (0 for 3P3W delta system)
  let neutralCurrentA = 0;
  if (!is3P3W) {
    const ir = safeInputs.currentR ?? 100;
    const is = safeInputs.currentS ?? 110;
    const it = safeInputs.currentT ?? 105;
    neutralCurrentA = Math.sqrt(Math.max(0, ir * ir + is * is + it * it - ir * is - is * it - it * ir));
  }

  const transformerLoadPercent = transformerKva > 0 ? (apparentPowerKva / transformerKva) * 100 : 0;

  // Estimated short circuit current: Isc = S_mba * 1000 / (sqrt(3) * U * uk%)
  const estimatedIscKa = transformerKva > 0 && ukPercent > 0 
    ? (transformerKva * 1000) / (Math.sqrt(3) * voltage * (ukPercent / 100)) / 1000 
    : 15.0;

  let loadAlertColor: "emerald" | "amber" | "rose" = "emerald";
  let loadText = "An toàn ổn định";
  if (transformerLoadPercent > 90) {
    loadAlertColor = "rose";
    loadText = "Quá tải nghiêm trọng (Overload!)";
  } else if (transformerLoadPercent > 75) {
    loadAlertColor = "amber";
    loadText = "Cận tải cao (High Load Warning)";
  }

  return {
    avgCurrent,
    activePowerKw,
    apparentPowerKva,
    reactivePowerKvar,
    powerFactor: cosphi,
    neutralCurrentA,
    transformerLoadPercent,
    estimatedIscKa,
    loadAlertColor,
    loadText
  };
}

// ==========================================
// MODULE 2 — TỤ BÙ COSPHI & C/K RELAY
// ==========================================
export interface Module2Results {
  requiredKvar: number;
  theoreticalKvar: number;
  recommendedStepCount: number;
  actualCompKvar: number;
  ckRatio: number;
  underCompensatedPf: number;
  compensatedPf: number;
  status: "thiếu" | "đủ" | "dư";
  stepsText: string;
  hasOvercompensationRisk: boolean;
  needsDetunedReactor: boolean;
  // Đề xuất tủ tụ theo trạm biến áp
  transformerKva: number;
  loadKva: number;
  transformerLoadingPercent: number;
  recommendedCabinetKvar: number; // định mức tủ đề xuất (gồm dự phòng, làm tròn cấp)
  recommendedStepSizeKvar: number;
  recommendedSteps: number;
  cabinetRatioPercent: number; // Q tủ / S_mba
  voltageRisePercent: number; // tăng áp khi đóng toàn bộ tủ
  resonanceOrder: number; // bậc cộng hưởng song song ước tính
  capacitorCurrentA: number; // dòng định mức toàn tủ tại U vận hành
  recommendedMccbA: number; // MCCB tủ tụ (≥1,35 × I_tụ)
  recommendedCtPrimary: number;
  existingCapKvar: number;
  existingEffectiveKvar: number; // Q hiện hữu quy về U vận hành
  existingPf: number; // cosφ nếu đóng toàn bộ tủ hiện hữu
  additionalKvar: number; // cần bổ sung thêm (định mức), 0 nếu đủ
  existingVerdict: "chưa nhập" | "thiếu" | "đủ" | "dư";
}

export function calculateModule2(inputs?: Module2State, m1Result?: Module1Results, profile?: ProjectProfileState): Module2Results {
  const safeInputs = inputs || INITIAL_STATE.module2;
  const safeProfile = profile || INITIAL_STATE.projectProfile;

  const loadKw = safeInputs.useSystemLink && m1Result ? m1Result.activePowerKw : (safeInputs.loadKw ?? 250);
  const currentPf = safeInputs.useSystemLink && m1Result ? m1Result.powerFactor : (safeInputs.currentPf ?? 0.78);
  const targetPf = safeInputs.useSystemLink ? safeProfile.targetCosphi : (safeInputs.targetPf ?? 0.95);
  const voltage = safeInputs.useSystemLink ? safeProfile.voltage : (safeInputs.voltage ?? 380);

  // Default capacitor voltage rating: 220V for Japanese 200V system if not explicitly set
  const defaultCapRating = voltage === 200 || voltage === 210 ? 220 : 400;
  const capVoltageRating = safeInputs.capacitorVoltageRating || defaultCapRating;

  const selectedStepSize = safeInputs.selectedStepSize ?? 25;
  const ctPrimary = safeInputs.ctRatioPrimary ?? 600;
  const ctSecondary = safeInputs.ctRatioSecondary ?? 5;

  const tanphi1 = cosToTan(currentPf);
  const tanphi2 = cosToTan(targetPf);

  const rawRequiredKvar = Math.max(0, loadKw * (tanphi1 - tanphi2));

  // Voltage correction factor for capacitor: Q_actual = Q_rated * (U / U_rated)^2
  const voltageCorrectionFactor = Math.pow(voltage / capVoltageRating, 2);
  const requiredKvar = rawRequiredKvar / voltageCorrectionFactor;

  let recommendedStepCount = 0;
  if (requiredKvar > 0 && selectedStepSize > 0) {
    recommendedStepCount = Math.ceil(requiredKvar / selectedStepSize);
  }
  
  const actualCompKvar = recommendedStepCount * selectedStepSize;
  
  const ctRatio = ctSecondary > 0 ? ctPrimary / ctSecondary : 1;
  const ic1 = (selectedStepSize * 1000) / (Math.sqrt(3) * voltage);
  const ckRatio = ic1 / ctRatio;
  
  const tanComp = tanphi1 - ((actualCompKvar * voltageCorrectionFactor) / (loadKw || 1));
  const activeTanComp = Math.max(0, tanComp);
  const compensatedPf = 1 / Math.sqrt(1 + activeTanComp * activeTanComp);
  
  let status: "thiếu" | "đủ" | "dư" = "đủ";
  if (compensatedPf < targetPf) {
    status = "thiếu";
  } else if (compensatedPf > 0.985 && actualCompKvar > loadKw * 0.8) {
    status = "dư";
  }

  const stepsText = `${recommendedStepCount} cấp × ${selectedStepSize} kVAr (${capVoltageRating}V)`;
  const hasOvercompensationRisk = targetPf > 0.97 || (safeInputs.minLoadKw > 0 && actualCompKvar > safeInputs.minLoadKw * 1.2);
  const needsDetunedReactor = safeInputs.thdPercent > 8.0 || safeInputs.hasDetunedReactor;

  // ===== Đề xuất tủ tụ theo công suất trạm biến áp S_mba =====
  const transformerKva = safeProfile.transformerKva || 1000;
  const ukPercent = safeProfile.transformerUkPercent || 4;
  const loadKva = currentPf > 0 ? loadKw / currentPf : loadKw;
  const transformerLoadingPercent = (loadKva / transformerKva) * 100;
  // Tủ đề xuất = Q định mức cần × 1,15 dự phòng (lão hóa tụ, tăng tải),
  // làm tròn theo cấp chuẩn, tối đa 12 cấp APFC, ưu tiên cấp không quá lớn
  // so với tải tối thiểu để tránh quá bù.
  const stepCandidates = [10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100];
  const targetCabinetKvar = requiredKvar * 1.15;
  let recommendedStepSizeKvar = selectedStepSize;
  let recommendedSteps = 0;
  let recommendedCabinetKvar = 0;
  if (targetCabinetKvar > 0) {
    let bestScore = Infinity;
    for (const step of stepCandidates) {
      const steps = Math.ceil(targetCabinetKvar / step);
      if (steps > 12) continue;
      const total = steps * step;
      const excess = (total - targetCabinetKvar) / targetCabinetKvar;
      const stepPenalty = safeInputs.minLoadKw > 0 && step > safeInputs.minLoadKw * 0.5 ? 0.5 : 0;
      const score = excess + stepPenalty + (steps < 4 ? 0.2 : 0);
      if (score < bestScore) {
        bestScore = score;
        recommendedStepSizeKvar = step;
        recommendedSteps = steps;
        recommendedCabinetKvar = total;
      }
    }
    if (recommendedCabinetKvar === 0) {
      recommendedStepSizeKvar = 100;
      recommendedSteps = Math.ceil(targetCabinetKvar / 100);
      recommendedCabinetKvar = recommendedSteps * 100;
    }
  }
  const cabinetRatioPercent = (recommendedCabinetKvar / transformerKva) * 100;
  const shortCircuitKva = transformerKva / (ukPercent / 100);
  const effectiveCabinetKvar = recommendedCabinetKvar * voltageCorrectionFactor;
  const voltageRisePercent = shortCircuitKva > 0 ? (effectiveCabinetKvar / shortCircuitKva) * 100 : 0;
  const resonanceOrder = effectiveCabinetKvar > 0 ? Math.sqrt(shortCircuitKva / effectiveCabinetKvar) : 0;
  const capacitorCurrentA = (effectiveCabinetKvar * 1000) / (Math.sqrt(3) * voltage);
  const mccbSizes = [32,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600];
  const recommendedMccbA = mccbSizes.find(a => a >= capacitorCurrentA * 1.35) ?? 1600;
  const loadCurrentA = (loadKva * 1000) / (Math.sqrt(3) * voltage);
  const ctSizes = [100,150,200,250,300,400,500,600,800,1000,1200,1500,1600,2000,2500,3000,4000];
  const recommendedCtPrimary = ctSizes.find(a => a >= loadCurrentA * 1.2) ?? 4000;

  // ===== Đánh giá tủ tụ hiện hữu của nhà máy =====
  const existingCapKvar = Math.max(0, safeInputs.existingCapKvar ?? 0);
  const existingEffectiveKvar = existingCapKvar * voltageCorrectionFactor;
  const existingTan = tanphi1 - existingEffectiveKvar / (loadKw || 1);
  const existingPf = 1 / Math.sqrt(1 + existingTan * existingTan);
  const additionalKvar = Math.max(0, recommendedCabinetKvar - existingCapKvar);
  const existingVerdict: Module2Results["existingVerdict"] = existingCapKvar <= 0
    ? "chưa nhập"
    : existingEffectiveKvar < rawRequiredKvar * 0.95 ? "thiếu"
    : existingCapKvar > recommendedCabinetKvar * 1.3 ? "dư" : "đủ";

  return {
    requiredKvar,
    theoreticalKvar: rawRequiredKvar,
    recommendedStepCount,
    actualCompKvar,
    ckRatio,
    underCompensatedPf: currentPf,
    compensatedPf,
    status,
    stepsText,
    hasOvercompensationRisk,
    needsDetunedReactor,
    transformerKva,
    loadKva,
    transformerLoadingPercent,
    recommendedCabinetKvar,
    recommendedStepSizeKvar,
    recommendedSteps,
    cabinetRatioPercent,
    voltageRisePercent,
    resonanceOrder,
    capacitorCurrentA,
    recommendedMccbA,
    recommendedCtPrimary,
    existingCapKvar,
    existingEffectiveKvar,
    existingPf,
    additionalKvar,
    existingVerdict
  };
}

// ==========================================
// MODULE 3 — SOLAR ROOFTOP BÁM TẢI & KINH TẾ
// ==========================================
export interface SolarOption {
  key: "min_load" | "economic" | "roof_max";
  label: string;
  dcKwp: number;
  panelCount: number;
  inverterKw: number;
  generationYearlyKwh: number;
  selfConsumedKwh: number;
  surplusKwh: number;
  curtailedKwh: number;
  selfConsumptionRatio: number;
  coverageRatio: number;
  annualBenefitVnd: number;
  capitalCostVnd: number;
  paybackYears: number;
  npvVnd: number;
}

export interface Module3Results {
  recSolarPowerKwp: number;
  inverterPowerKw: number;
  dcKwp: number;
  dcToAcRatio: number;
  panelCount: number;
  generationDailyKwh: number;
  generationYearlyKwh: number;
  selfConsumedKwh: number;
  surplusKwh: number;
  curtailedKwh: number;
  selfConsumptionRatio: number;
  coverageRatio: number;
  specificYield: number;
  roofLimitKwp: number;
  transformerLimitKwp: number;
  loadAvgKw: number;
  loadMinKw: number;
  loadMinClamped: boolean;
  operatingDays: number;
  options: SolarOption[];
  annualElectricitySavedVnd: number;
  annualSurplusRevenueVnd: number;
  capitalCostVnd: number;
  paybackPeriodYears: number;
  discountedPaybackYears: number;
  npvVnd: number;
  irrPercent: number;
  isTransformerOverloaded: boolean;
  hasEvnFeedinRisk: boolean;
  lowPfRiskAfterSolar: boolean;
  selectedPanel: any;
}

const INVERTER_SIZES_KW = [5,8,10,12,15,20,25,30,36,40,50,60,75,80,100,110,125,150,175,200,225,250,300,330,350,400,500,600,750,800,1000,1250,1500];
function standardInverterKw(dcKwp: number, dcAcRatio: number): number {
  const need = dcKwp / Math.max(1, dcAcRatio);
  return INVERTER_SIZES_KW.find(s => s >= need) ?? Math.ceil(need / 250) * 250;
}

// Hồ sơ giờ điển hình (6h–18h). Tải: hệ số quanh tải trung bình ban ngày,
// sàn = tải tối thiểu. Solar: hệ số công suất AC đỉnh ~0,82×kWp (nhiệt độ,
// inverter), chuẩn hóa để năng lượng ngày = PSH × PR (kWh/kWp/ngày).
const LOAD_SHAPE = [0.72,0.82,0.95,1.05,1.12,1.08,0.92,1.02,1.12,1.10,1.02,0.90,0.78];
const SOLAR_SHAPE = [0.04,0.16,0.38,0.62,0.80,0.90,0.94,0.90,0.80,0.62,0.40,0.18,0.05];

export function calculateModule3(inputs?: Module3State, module1ActiveKw?: number, profile?: ProjectProfileState): Module3Results {
  const safeInputs = inputs || INITIAL_STATE.module3;
  const loadAvgKw = Math.max(1, (safeInputs.useSystemLink && module1ActiveKw) ? module1ActiveKw : (safeInputs.daytimeAvgLoadKw ?? 350));
  const rawMinKw = Math.max(0, safeInputs.daytimeMinLoadKw ?? 150);
  const loadMinClamped = rawMinKw > loadAvgKw;
  const loadMinKw = Math.min(rawMinKw, loadAvgKw);
  const roofAreaSqM = safeInputs.roofAreaSqM ?? 2500;
  const usableRatio = Math.min(0.95, Math.max(0.1, safeInputs.usableRoofRatio ?? 0.75));
  const operationMode = safeInputs.operationMode ?? "zero_export";
  const electricityRateVnd = safeInputs.electricityRateVnd ?? 2200;
  const surplusRateVnd = safeInputs.surplusFeedinRateVnd ?? 844.8;
  const installationCostPerKwpVnd = safeInputs.installationCostPerKwpVnd ?? 13500000;
  const psh = Math.min(8, Math.max(1, safeInputs.peakSunHours ?? 5.0));
  const pr = Math.min(0.95, Math.max(0.5, safeInputs.performanceRatio ?? 0.80));
  const dcAcRatio = Math.min(1.6, Math.max(1.0, safeInputs.dcAcRatio || 1.15));
  const panel = SOLAR_PANELS.find(p => p.id === safeInputs.selectedPanelId) || SOLAR_PANELS[0];
  const panelKwp = (panel.powerWp || 630) / 1000;

  const roofLimitKwp = Math.floor((roofAreaSqM * usableRatio) / (panel.area || 2.7)) * panelKwp;
  const transformerKva = profile?.transformerKva || 1000;
  // TT 05/2025/TT-BCT: tổng solar hạ áp không vượt công suất trạm; quy về DC qua DC/AC
  const transformerLimitKwp = transformerKva * dcAcRatio;
  const hardLimitKwp = Math.max(panelKwp, Math.min(roofLimitKwp, transformerLimitKwp));

  const specificYield = psh * 365 * pr; // kWh/kWp/năm
  const shapeSum = SOLAR_SHAPE.reduce((a, b) => a + b, 0);
  const loadShapeAvg = LOAD_SHAPE.reduce((a, b) => a + b, 0) / LOAD_SHAPE.length;
  const hourlyLoadKw = LOAD_SHAPE.map(f => Math.max(loadMinKw, (loadAvgKw * f) / loadShapeAvg));
  const operatingDays = Math.min(365, Math.max(0, safeInputs.operatingDaysPerYear ?? 300));
  const offDays = 365 - operatingDays;
  const annualDaytimeLoadKwh = hourlyLoadKw.reduce((a, b) => a + b, 0) * operatingDays
    + loadMinKw * LOAD_SHAPE.length * offDays;

  // 10 loại ngày (mây → nắng gắt) cùng trọng số, chuẩn hóa năng lượng trung
  // bình = PSH × PR; ngày nắng đỉnh AC ~0,8×kWp nên cắt giảm Zero Export
  // được tính đúng thay vì dùng một ngày trung bình phẳng.
  const clearDayYield = (0.80 / 0.94) * shapeSum;
  const avgScale = Math.min(0.95, Math.max(0.1, (psh * pr) / clearDayYield));
  const dayFactors = [0.15,0.35,0.55,0.75,0.90,1.05,1.20,1.35,1.50,1.65];
  const dayFactorMean = dayFactors.reduce((a, b) => a + b, 0) / dayFactors.length;
  const simulate = (dcKwp: number) => {
    const inverterKw = standardInverterKw(dcKwp, dcAcRatio);
    let genDay = 0, selfDay = 0, surplusDay = 0, curtailedDay = 0;
    let selfOffDay = 0, surplusOffDay = 0, curtailedOffDay = 0;
    for (const f of dayFactors) {
      const scale = avgScale * (f / dayFactorMean);
      for (let h = 0; h < LOAD_SHAPE.length; h++) {
        const acKw = Math.min(inverterKw, dcKwp * 0.80 * (SOLAR_SHAPE[h] / 0.94) * scale);
        genDay += acKw / dayFactors.length;
        const self = Math.min(acKw, hourlyLoadKw[h]);
        selfDay += self / dayFactors.length;
        const excess = acKw - self;
        if (operationMode === "zero_export") curtailedDay += excess / dayFactors.length;
        else surplusDay += excess / dayFactors.length;
        // Ngày nghỉ: tải phẳng bằng tải tối thiểu
        const selfOff = Math.min(acKw, loadMinKw);
        selfOffDay += selfOff / dayFactors.length;
        const excessOff = acKw - selfOff;
        if (operationMode === "zero_export") curtailedOffDay += excessOff / dayFactors.length;
        else surplusOffDay += excessOff / dayFactors.length;
      }
    }
    return {
      inverterKw,
      generationYearlyKwh: genDay * 365,
      selfConsumedKwh: selfDay * operatingDays + selfOffDay * offDays,
      surplusKwh: surplusDay * operatingDays + surplusOffDay * offDays,
      curtailedKwh: curtailedDay * operatingDays + curtailedOffDay * offDays,
    };
  };

  const economics = (dcKwp: number) => {
    const sim = simulate(dcKwp);
    const capitalCostVnd = dcKwp * installationCostPerKwpVnd;
    const annualBenefitVnd = sim.selfConsumedKwh * electricityRateVnd + sim.surplusKwh * surplusRateVnd;
    let npvVnd = -capitalCostVnd;
    let cumulative = -capitalCostVnd;
    let discountedPaybackYears = 0;
    for (let yr = 1; yr <= 20; yr++) {
      const degrade = Math.pow(1 - 0.005, yr - 1);
      const benefit = (sim.selfConsumedKwh * electricityRateVnd * Math.pow(1.02, yr - 1)
        + sim.surplusKwh * surplusRateVnd) * degrade;
      const net = benefit - capitalCostVnd * 0.01;
      const discounted = net / Math.pow(1.08, yr);
      npvVnd += discounted;
      if (discountedPaybackYears === 0 && cumulative + discounted >= 0 && discounted > 0) {
        discountedPaybackYears = (yr - 1) + Math.abs(cumulative) / discounted;
      }
      cumulative += discounted;
    }
    // IRR bằng chia đôi trên dòng tiền 20 năm
    const cashflows = [-capitalCostVnd];
    for (let yr = 1; yr <= 20; yr++) {
      const degrade = Math.pow(1 - 0.005, yr - 1);
      cashflows.push((sim.selfConsumedKwh * electricityRateVnd * Math.pow(1.02, yr - 1)
        + sim.surplusKwh * surplusRateVnd) * degrade - capitalCostVnd * 0.01);
    }
    const npvAt = (r: number) => cashflows.reduce((s, cf, i) => s + cf / Math.pow(1 + r, i), 0);
    let lo = -0.9, hi = 3;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (npvAt(mid) > 0) lo = mid; else hi = mid; }
    const irrPercent = ((lo + hi) / 2) * 100;
    return { ...sim, capitalCostVnd, annualBenefitVnd, npvVnd, discountedPaybackYears, irrPercent,
      paybackYears: annualBenefitVnd > 0 ? capitalCostVnd / annualBenefitVnd : 0 };
  };

  const makeOption = (key: SolarOption["key"], label: string, dcKwpRaw: number): SolarOption => {
    const panelCount = Math.max(1, Math.min(Math.floor(hardLimitKwp / panelKwp), Math.round(dcKwpRaw / panelKwp)));
    const dcKwp = panelCount * panelKwp;
    const e = economics(dcKwp);
    return {
      key, label, dcKwp, panelCount, inverterKw: e.inverterKw,
      generationYearlyKwh: e.generationYearlyKwh,
      selfConsumedKwh: e.selfConsumedKwh, surplusKwh: e.surplusKwh, curtailedKwh: e.curtailedKwh,
      selfConsumptionRatio: e.generationYearlyKwh > 0 ? e.selfConsumedKwh / e.generationYearlyKwh : 0,
      coverageRatio: annualDaytimeLoadKwh > 0 ? e.selfConsumedKwh / annualDaytimeLoadKwh : 0,
      annualBenefitVnd: e.annualBenefitVnd, capitalCostVnd: e.capitalCostVnd,
      paybackYears: e.paybackYears, npvVnd: e.npvVnd,
    };
  };

  // Quét công suất theo bước tấm để tìm điểm NPV cao nhất (tối ưu kinh tế)
  let bestKwp = panelKwp, bestNpv = -Infinity;
  const stepKwp = Math.max(panelKwp, hardLimitKwp / 400);
  for (let kwp = stepKwp; kwp <= hardLimitKwp + 1e-9; kwp += stepKwp) {
    const { npvVnd } = economics(kwp);
    if (npvVnd > bestNpv) { bestNpv = npvVnd; bestKwp = kwp; }
  }

  const options: SolarOption[] = [
    makeOption("min_load", "Bám tải tối thiểu (không cắt giảm)", loadMinKw / 0.82),
    makeOption("economic", "Tối ưu kinh tế (NPV cao nhất)", bestKwp),
    makeOption("roof_max", "Tối đa mái / máy biến áp", hardLimitKwp),
  ];
  const rec = options[1];
  const recEco = economics(rec.dcKwp);

  return {
    recSolarPowerKwp: rec.dcKwp,
    inverterPowerKw: rec.inverterKw,
    dcKwp: rec.dcKwp,
    dcToAcRatio: rec.inverterKw > 0 ? rec.dcKwp / rec.inverterKw : dcAcRatio,
    panelCount: rec.panelCount,
    generationDailyKwh: rec.generationYearlyKwh / 365,
    generationYearlyKwh: rec.generationYearlyKwh,
    selfConsumedKwh: rec.selfConsumedKwh,
    surplusKwh: rec.surplusKwh,
    curtailedKwh: rec.curtailedKwh,
    selfConsumptionRatio: rec.selfConsumptionRatio,
    coverageRatio: rec.coverageRatio,
    specificYield,
    roofLimitKwp,
    transformerLimitKwp,
    loadAvgKw,
    loadMinKw,
    loadMinClamped,
    operatingDays,
    options,
    annualElectricitySavedVnd: rec.selfConsumedKwh * electricityRateVnd,
    annualSurplusRevenueVnd: rec.surplusKwh * surplusRateVnd,
    capitalCostVnd: rec.capitalCostVnd,
    paybackPeriodYears: rec.paybackYears,
    discountedPaybackYears: recEco.discountedPaybackYears,
    npvVnd: rec.npvVnd,
    irrPercent: recEco.irrPercent,
    isTransformerOverloaded: module1ActiveKw ? module1ActiveKw > transformerKva : false,
    hasEvnFeedinRisk: operationMode !== "zero_export" && rec.surplusKwh > 0,
    lowPfRiskAfterSolar: rec.dcKwp > loadAvgKw * 0.3,
    selectedPanel: panel
  };
}

export function generateLoadSolarCurves(inputs?: Module3State) {
  const safeInputs = inputs || INITIAL_STATE.module3;
  const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);
  
  const baseLoadProfile = [
    0.3, 0.3, 0.28, 0.28, 0.3, 0.4, 0.6, 0.8,
    1.0, 1.0, 0.95, 0.9, 0.6, 0.95, 1.0, 0.98,
    0.9, 0.85, 0.7, 0.5, 0.4, 0.35, 0.32, 0.3
  ];

  const solarGenProfile = [
    0, 0, 0, 0, 0, 0, 0.05, 0.2,
    0.45, 0.75, 0.92, 0.98, 1.0, 0.96, 0.85, 0.6,
    0.3, 0.1, 0, 0, 0, 0, 0, 0
  ];

  const peakDaytimeAvg = safeInputs.daytimeAvgLoadKw ?? 350;
  const solarScale = (safeInputs.daytimeMinLoadKw ?? 150) * 0.9;
  
  const records = hours.map((hour, idx) => {
    const loadKw = baseLoadProfile[idx] * peakDaytimeAvg;
    const rawSolar = solarGenProfile[idx] * solarScale;
    
    let solarGeneratedKw = rawSolar;
    let clippedKw = 0;
    if (safeInputs.operationMode === "zero_export" && rawSolar > loadKw) {
      solarGeneratedKw = loadKw;
      clippedKw = rawSolar - loadKw;
    }

    const gridImportKw = Math.max(0, loadKw - solarGeneratedKw);

    return {
      hour,
      loadKw: Number(loadKw.toFixed(1)),
      solarGenKw: Number(rawSolar.toFixed(1)),
      actualSolarUsedKw: Number(solarGeneratedKw.toFixed(1)),
      clippedKw: Number(clippedKw.toFixed(1)),
      gridImportKw: Number(gridImportKw.toFixed(1))
    };
  });

  return records;
}

// ==========================================
// MODULE 4 — CÁP & MCCB (IEC 60364-5-52 / JEAC 8001)
// ==========================================
export interface CableResult {
  sizeMm2: number;
  ampacityMatched: number;
  resistanceOhmKm: number;
  reactance50: number;
  reactanceAdjusted: number;
  voltageDropVolts: number;
  voltageDropPercent: number;
  isPassed: boolean;
  powerLossKw: number;
  recommendedMccbIn: number;
  isMccbCoordinated: boolean;
  isIcuPassed: boolean;
  isThermalPassed: boolean;
  recommendationText: string;
}

export function calculateCable(inputs?: Module4State, m1Result?: Module1Results, m2Result?: Module2Results, profile?: ProjectProfileState): CableResult {
  const safeInputs = inputs || INITIAL_STATE.module4;
  const safeProfile = profile || INITIAL_STATE.projectProfile;

  const loadKw = safeInputs.useSystemLink && m1Result ? m1Result.activePowerKw : (safeInputs.loadKw ?? 150);
  const voltage = safeInputs.useSystemLink ? safeProfile.voltage : (safeInputs.voltage ?? 380);
  const cosphi = safeInputs.useSystemLink && m2Result && m2Result.compensatedPf > 0 
    ? m2Result.compensatedPf 
    : (safeInputs.useSystemLink && m1Result ? m1Result.powerFactor : (safeInputs.cosphi ?? 0.85));

  const currentA = safeInputs.useSystemLink ? 0 : (safeInputs.currentA ?? 0);
  const cableLength = safeInputs.cableLength ?? 120;
  const cableMaterial = safeInputs.cableMaterial ?? "copper";
  const ambientTemp = safeInputs.ambientTemp ?? 35;
  const allowableDropPercent = safeInputs.allowableDropPercent ?? 3.0;
  const groupCount = safeInputs.groupCircuitsCount ?? 1;
  const shortCircuitTime = safeInputs.shortCircuitDurationSec ?? 1.0;
  const estimatedIscKa = m1Result ? m1Result.estimatedIscKa : 15.0;
  const frequency = Number((safeProfile as any).frequency ?? (safeProfile as any).frequencyHz ?? 50);

  let designCurrent = currentA;
  if (!designCurrent || designCurrent <= 0) {
    designCurrent = (loadKw * 1000) / (Math.sqrt(3) * voltage * cosphi);
  }

  // Temperature correction factor (IEC 60364-5-52)
  let kTemp = 1.0;
  if (ambientTemp > 30) {
    if (ambientTemp <= 35) kTemp = 0.94;
    else if (ambientTemp <= 40) kTemp = 0.87;
    else if (ambientTemp <= 45) kTemp = 0.79;
    else if (ambientTemp <= 50) kTemp = 0.71;
    else kTemp = 0.58;
  }

  let kGroup = 1.0;
  if (groupCount === 2) kGroup = 0.80;
  else if (groupCount === 3) kGroup = 0.70;
  else if (groupCount >= 4) kGroup = 0.65;

  const kTotal = kTemp * kGroup;

  const standardMccbRatings = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600];

  let matchedCable: CableData | null = null;
  let finalDropPct = 0;
  let finalDropV = 0;
  let isPassed = false;
  let ampacityMatched = 0;
  let resistanceOhmKm = 0;
  let reactance50 = 0.08;
  let reactanceAdjusted = 0.08;
  let powerLossKw = 0;
  let recommendedMccbIn = 100;

  for (let i = 0; i < CABLE_TABLE.length; i++) {
    const cable = CABLE_TABLE[i];
    const baseAmp = cableMaterial === "copper" ? cable.ampacityCu : cable.ampacityAl;
    if (baseAmp === 0) continue;

    const correctedAmp = baseAmp * kTotal;

    if (correctedAmp >= designCurrent) {
      let validIn = standardMccbRatings.find(inVal => inVal >= designCurrent && inVal <= correctedAmp);
      if (!validIn && correctedAmp >= designCurrent) {
        validIn = standardMccbRatings.find(inVal => inVal >= designCurrent) || standardMccbRatings[standardMccbRatings.length - 1];
      }

      if (validIn && validIn <= correctedAmp) {
        const R = cableMaterial === "copper" ? cable.rCu : cable.rAl;
        const x50 = cable.x;
        // Frequency adjustment for reactance: X(f) = X50 * f / 50
        const X = Number(frequency) === 60 ? x50 * (60 / 50) : x50;
        const sin = cosToSin(cosphi);

        const deltaU = (Math.sqrt(3) * designCurrent * cableLength * (R * cosphi + X * sin)) / 1000;
        const dropPct = (deltaU / voltage) * 100;

        if (dropPct <= allowableDropPercent) {
          matchedCable = cable;
          ampacityMatched = correctedAmp;
          finalDropV = deltaU;
          finalDropPct = dropPct;
          resistanceOhmKm = R;
          reactance50 = x50;
          reactanceAdjusted = X;
          recommendedMccbIn = validIn;
          isPassed = true;
          powerLossKw = (3 * Math.pow(designCurrent, 2) * R * (cableLength / 1000)) / 1000;
          break;
        }
      }
    }
  }

  if (!matchedCable) {
    const cable = CABLE_TABLE[CABLE_TABLE.length - 1];
    const R = cableMaterial === "copper" ? cable.rCu : cable.rAl;
    const x50 = cable.x;
    const X = Number(frequency) === 60 ? x50 * (60 / 50) : x50;
    const deltaU = (Math.sqrt(3) * designCurrent * cableLength * (R * cosphi + X * cosToSin(cosphi))) / 1000;
    
    return {
      sizeMm2: cable.size,
      ampacityMatched: (cableMaterial === "copper" ? cable.ampacityCu : cable.ampacityAl) * kTotal,
      resistanceOhmKm: R,
      reactance50: x50,
      reactanceAdjusted: X,
      voltageDropVolts: deltaU,
      voltageDropPercent: (deltaU / voltage) * 100,
      isPassed: false,
      powerLossKw: (3 * Math.pow(designCurrent, 2) * R * (cableLength / 1000)) / 1000,
      recommendedMccbIn: 630,
      isMccbCoordinated: false,
      isIcuPassed: false,
      isThermalPassed: false,
      recommendationText: `Cáp lớn nhất (${cable.size} mm²) không đạt sụt áp ${allowableDropPercent}% hoặc quá tải dòng. Hãy chạy cáp song song hoặc tăng điện áp.`
    };
  }

  let kFactor = 143;
  if (cableMaterial === "copper") {
    kFactor = safeInputs.insulationType === "pvc" ? 115 : 143;
  } else {
    kFactor = safeInputs.insulationType === "pvc" ? 76 : 94;
  }

  const minThermalArea = (estimatedIscKa * 1000 * Math.sqrt(shortCircuitDuration(shortCircuitTime))) / kFactor;
  const isThermalPassed = matchedCable.size >= minThermalArea;
  const isIcuPassed = estimatedIscKa <= 50;

  const recText = `Sợi cáp ${cableMaterial === "copper" ? "Đồng" : "Nhôm"} ${safeInputs.insulationType?.toUpperCase() || "XLPE"} cỡ **${matchedCable.size} mm²** đáp ứng hoàn hảo: Ib (${designCurrent.toFixed(1)}A) ≤ In (${recommendedMccbIn}A) ≤ Iz (${ampacityMatched.toFixed(1)}A) và sụt áp ${finalDropPct.toFixed(2)}% (≤ ${allowableDropPercent}%).`;

  return {
    sizeMm2: matchedCable.size,
    ampacityMatched,
    resistanceOhmKm,
    reactance50,
    reactanceAdjusted,
    voltageDropVolts: finalDropV,
    voltageDropPercent: finalDropPct,
    isPassed: true,
    powerLossKw,
    recommendedMccbIn,
    isMccbCoordinated: true,
    isIcuPassed,
    isThermalPassed,
    recommendationText: recText
  };
}

function shortCircuitDuration(t: number) {
  return t > 0 ? t : 1.0;
}

// ==========================================
// MODULE 5 — BẢO VỆ, NỐI ĐẤT & AN TOÀN (Class D / JIS / TCVN)
// ==========================================
export interface Module5Results {
  singleElectrodeResistance: number;
  totalEarthResistance: number;
  isEarthResistancePassed: boolean;
  safetyChecklistPassedCount: number;
  totalChecklistCount: number;
  recommendationText: string;
}

export function calculateModule5(inputs?: Module5State): Module5Results {
  const safeInputs = inputs || INITIAL_STATE.module5;
  const soilResistivity = safeInputs.soilResistivity ?? 100;
  const electrodeLength = safeInputs.electrodeLength ?? 2.5;
  const electrodeDiameter = safeInputs.electrodeDiameter ?? 0.016;
  const electrodeCount = safeInputs.electrodeCount ?? 6;
  
  // Determine target resistance based on earthingClass or targetEarthResistance
  let targetEarthResistance = safeInputs.targetEarthResistance ?? 4.0;
  if (safeInputs.earthingClass === "class_d_100") {
    targetEarthResistance = 100; // JIS Class D standard 100 Ohm
  } else if (safeInputs.earthingClass === "class_d_500") {
    targetEarthResistance = 500; // JIS Class D with ELB cutting within 0.5s -> 500 Ohm
  }
  
  const L = Math.max(0.5, electrodeLength);
  const d = Math.max(0.005, electrodeDiameter);
  const rho = Math.max(1, soilResistivity);
  
  const singleElectrodeResistance = (rho / (2 * Math.PI * L)) * (Math.log((4 * L) / d) - 1);
  
  const n = Math.max(1, electrodeCount);
  const eta = 0.82;
  const totalEarthResistance = Math.max(0.05, singleElectrodeResistance / (n * eta));
  
  const isEarthResistancePassed = totalEarthResistance <= targetEarthResistance;
  
  const checklist = safeInputs.safetyChecklist || INITIAL_STATE.module5.safetyChecklist;
  const checklistValues = Object.values(checklist);
  const safetyChecklistPassedCount = checklistValues.filter(Boolean).length;
  const totalChecklistCount = checklistValues.length;

  let recommendationText = `Điện trở hệ thống nối đất ước tính ${totalEarthResistance.toFixed(2)} Ω đạt mục tiêu ≤ ${targetEarthResistance} Ω theo tiêu chuẩn quy chuẩn.`;
  if (!isEarthResistancePassed) {
    recommendationText = `CẢNH BÁO: Điện trở nối đất (${totalEarthResistance.toFixed(2)} Ω) vượt ngưỡng mục tiêu (${targetEarthResistance} Ω). Cần tăng số lượng cọc hoặc xử lý giảm điện trở suất đất.`;
  }

  return {
    singleElectrodeResistance,
    totalEarthResistance,
    isEarthResistancePassed,
    safetyChecklistPassedCount,
    totalChecklistCount,
    recommendationText
  };
}

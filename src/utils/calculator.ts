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
// MODULE 2 — TỤ BÙ COSPHI & C/K RELAY & ĐỀ XUẤT TỦ TỤ BÙ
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
  // Proposed cabinet & transformer analysis
  effectiveLoadKw: number;
  effectiveCurrentPf: number;
  effectiveTargetPf: number;
  effectiveVoltage: number;
  capVoltageRating: number;
  loadKva: number;
  transformerLoadPercent: number;
  proposedRequiredWithReserveKvar: number;
  proposedStepSizeKvar: number;
  proposedStepCount: number;
  proposedTotalKvar: number;
  proposedCapToMbaPercent: number;
  proposedCapCurrentA: number;
  recommendedMccbIn: number;
  shortCircuitMva: number;
  voltageRisePercent: number;
  harmonicResonanceOrder: number;
  recommendedApfcCtPrimary: number;
  // Existing bank evaluation
  existingCapKvar: number;
  existingCapSteps: number;
  existingEffectiveKvar: number;
  existingResultingPf: number;
  existingStatus: "thiếu" | "đủ" | "dư";
  existingShortageVsTargetKvar: number;
  existingShortageVsProposedKvar: number;
}

export function calculateModule2(inputs?: Module2State, m1Result?: Module1Results, profile?: ProjectProfileState): Module2Results {
  const safeInputs = { ...INITIAL_STATE.module2, ...(inputs || {}) };
  const safeProfile = { ...INITIAL_STATE.projectProfile, ...(profile || {}) };

  const loadKw = safeInputs.useSystemLink && m1Result ? m1Result.activePowerKw : (safeInputs.loadKw ?? 250);
  const currentPf = Math.max(0.1, Math.min(0.9999, safeInputs.useSystemLink && m1Result ? m1Result.powerFactor : (safeInputs.currentPf ?? 0.78)));
  const targetPf = Math.max(0.5, Math.min(0.9999, safeInputs.useSystemLink ? safeProfile.targetCosphi : (safeInputs.targetPf ?? 0.95)));
  const voltage = safeInputs.useSystemLink ? safeProfile.voltage : (safeInputs.voltage ?? 380);
  const transformerKva = Math.max(10, safeProfile.transformerKva || 1000);
  const ukPercent = Math.max(1, safeProfile.transformerUkPercent || 4.0);

  // Default capacitor voltage rating: 220V for Japanese 200V system if not explicitly set
  const defaultCapRating = voltage === 200 || voltage === 210 ? 220 : 400;
  const capVoltageRating = safeInputs.capacitorVoltageRating || defaultCapRating;

  const selectedStepSize = Math.max(5, safeInputs.selectedStepSize ?? 25);
  const ctPrimary = safeInputs.ctRatioPrimary ?? 600;
  const ctSecondary = safeInputs.ctRatioSecondary ?? 5;
  const voltageCorrectionFactor = Math.pow(voltage / capVoltageRating, 2);

  const loadKva = currentPf > 0 ? loadKw / currentPf : loadKw;
  const transformerLoadPercent = (loadKva / transformerKva) * 100;
  const shortCircuitMva = (transformerKva / (ukPercent / 100)) / 1000; // MVA
  const loadCurrentA = (loadKva * 1000) / (Math.sqrt(3) * voltage);
  const mbaRatedCurrentA = (transformerKva * 1000) / (Math.sqrt(3) * voltage);
  const stdCtPrimaries = [100, 150, 200, 250, 300, 400, 500, 600, 750, 800, 1000, 1200, 1250, 1500, 1600, 2000, 2500, 3000, 4000, 5000];
  const recommendedApfcCtPrimary = stdCtPrimaries.find(c => c >= Math.max(loadCurrentA * 1.15, mbaRatedCurrentA)) || 4000;

  // Evaluate existing capacitor bank
  const existingCapKvar = Math.max(0, safeInputs.existingCapKvar ?? 0);
  const existingCapSteps = Math.max(0, safeInputs.existingCapSteps ?? 0);
  const existingEffectiveKvar = existingCapKvar * voltageCorrectionFactor;
  const tanphi1 = cosToTan(currentPf);
  const tanAfterExisting = Math.max(0, tanphi1 - existingEffectiveKvar / Math.max(1, loadKw));
  const existingResultingPf = 1 / Math.sqrt(1 + tanAfterExisting * tanAfterExisting);

  const tanphi2 = cosToTan(targetPf);
  const rawRequiredKvar = currentPf < targetPf ? loadKw * (tanphi1 - tanphi2) : 0;
  const requiredKvar = rawRequiredKvar / voltageCorrectionFactor;

  // Proposed cabinet with +15% reserve, rounded to standard steps (max 12 steps)
  const proposedRequiredWithReserveKvar = requiredKvar * 1.15;
  const stdStepSizes = [5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100];
  let proposedStepSizeKvar = selectedStepSize;
  let proposedStepCount = proposedRequiredWithReserveKvar > 0
    ? Math.max(1, Math.round(proposedRequiredWithReserveKvar / proposedStepSizeKvar))
    : 0;

  if (proposedStepCount > 12) {
    const biggerStep = stdStepSizes.find(s => s >= selectedStepSize && Math.ceil(proposedRequiredWithReserveKvar / s) <= 12);
    if (biggerStep) {
      proposedStepSizeKvar = biggerStep;
    }
    proposedStepCount = Math.min(12, Math.max(1, Math.ceil(proposedRequiredWithReserveKvar / proposedStepSizeKvar)));
  }
  const proposedTotalKvar = proposedStepCount * proposedStepSizeKvar;
  const proposedCapToMbaPercent = (proposedTotalKvar / transformerKva) * 100;
  const proposedCapCurrentA = proposedTotalKvar > 0 ? (proposedTotalKvar * 1000) / (Math.sqrt(3) * capVoltageRating) : 0;

  const stdMccbRatings = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000];
  const recommendedMccbIn = proposedCapCurrentA > 0
    ? (stdMccbRatings.find(inVal => inVal >= proposedCapCurrentA * 1.35) || 2000)
    : 16;

  const voltageRisePercent = shortCircuitMva > 0 ? (proposedTotalKvar / (shortCircuitMva * 1000)) * 100 : 0;
  const harmonicResonanceOrder = proposedTotalKvar > 0 ? Math.sqrt((shortCircuitMva * 1000) / proposedTotalKvar) : 0;

  // Existing bank status & shortage/surplus
  let existingStatus: "thiếu" | "đủ" | "dư" = "đủ";
  if (existingCapKvar <= 0 && requiredKvar > 0) {
    existingStatus = "thiếu";
  } else if (existingResultingPf + 0.001 < targetPf || existingCapKvar < requiredKvar * 0.98) {
    existingStatus = "thiếu";
  } else if (existingCapKvar > proposedTotalKvar * 1.15 && existingResultingPf > 0.985) {
    existingStatus = "dư";
  }
  const existingShortageVsTargetKvar = requiredKvar - existingCapKvar;
  const existingShortageVsProposedKvar = proposedTotalKvar - existingCapKvar;

  if (currentPf >= targetPf) {
    return {
      requiredKvar: 0,
      theoreticalKvar: 0,
      recommendedStepCount: 0,
      actualCompKvar: 0,
      ckRatio: 0,
      underCompensatedPf: currentPf,
      compensatedPf: currentPf,
      status: "đủ",
      stepsText: "Không cần bù thêm (PF hiện tại đạt mục tiêu)",
      hasOvercompensationRisk: false,
      needsDetunedReactor: safeInputs.thdPercent > 8.0,
      effectiveLoadKw: loadKw,
      effectiveCurrentPf: currentPf,
      effectiveTargetPf: targetPf,
      effectiveVoltage: voltage,
      capVoltageRating,
      loadKva,
      transformerLoadPercent,
      proposedRequiredWithReserveKvar: 0,
      proposedStepSizeKvar,
      proposedStepCount: 0,
      proposedTotalKvar: 0,
      proposedCapToMbaPercent: 0,
      proposedCapCurrentA: 0,
      recommendedMccbIn: 16,
      shortCircuitMva,
      voltageRisePercent: 0,
      harmonicResonanceOrder: 0,
      recommendedApfcCtPrimary,
      existingCapKvar,
      existingCapSteps,
      existingEffectiveKvar,
      existingResultingPf: currentPf,
      existingStatus: existingCapKvar > 25 ? "dư" : "đủ",
      existingShortageVsTargetKvar: -existingCapKvar,
      existingShortageVsProposedKvar: -existingCapKvar
    };
  }

  let recommendedStepCount = 1;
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
  const needsDetunedReactor = safeInputs.thdPercent > 8.0 || safeInputs.hasDetunedReactor || (harmonicResonanceOrder >= 4.5 && harmonicResonanceOrder <= 7.5);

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
    effectiveLoadKw: loadKw,
    effectiveCurrentPf: currentPf,
    effectiveTargetPf: targetPf,
    effectiveVoltage: voltage,
    capVoltageRating,
    loadKva,
    transformerLoadPercent,
    proposedRequiredWithReserveKvar,
    proposedStepSizeKvar,
    proposedStepCount,
    proposedTotalKvar,
    proposedCapToMbaPercent,
    proposedCapCurrentA,
    recommendedMccbIn,
    shortCircuitMva,
    voltageRisePercent,
    harmonicResonanceOrder,
    recommendedApfcCtPrimary,
    existingCapKvar,
    existingCapSteps,
    existingEffectiveKvar,
    existingResultingPf,
    existingStatus,
    existingShortageVsTargetKvar,
    existingShortageVsProposedKvar
  };
}

// ==========================================
// MODULE 3 — SOLAR ROOFTOP MÔ PHỎNG GIỜ & TỐI ƯU NPV
// ==========================================
export interface SolarScenarioOption {
  key: "min_load" | "optimal_npv" | "max_limit";
  label: string;
  panelCount: number;
  dcKwp: number;
  inverterKw: number;
  yearlyMwh: number;
  selfConsumptionPercent: number;
  curtailedOrSurplusMwh: number;
  paybackYears: number;
  npvVnd: number;
}

export interface Module3Results {
  recSolarPowerKwp: number;
  panelCount: number;
  inverterPowerKw: number;
  dcKwp: number;
  dcToAcRatio: number;
  generationDailyKwh: number;
  generationYearlyKwh: number;
  selfConsumptionPercent: number;
  annualSelfConsumedKwh: number;
  annualClippedOrSurplusKwh: number;
  annualElectricitySavedVnd: number;
  annualSurplusRevenueVnd: number;
  capitalCostVnd: number;
  paybackPeriodYears: number;
  discountedPaybackYears: number;
  npvVnd: number;
  irrPercent: number;
  areaLimitKwp: number;
  mbaLimitDcKwp: number;
  maxAllowedDcKwp: number;
  isTransformerOverloaded: boolean;
  hasEvnFeedinRisk: boolean;
  lowPfRiskAfterSolar: boolean;
  hasMinExceedsAvgWarning: boolean;
  selectedPanel: any;
  scenarios: SolarScenarioOption[];
}

const STANDARD_INVERTER_KW = [
  5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 110, 125, 150, 200, 250, 300,
  350, 400, 500, 600, 750, 800, 1000, 1250, 1500, 1750, 2000, 2500, 3000, 4000, 5000
];

// Normalized daylight solar shape (06h..18h, sum = 1.000)
const DAYLIGHT_SOLAR_WEIGHTS = [0.01, 0.03, 0.07, 0.11, 0.14, 0.16, 0.17, 0.15, 0.10, 0.04, 0.015, 0.005, 0.0];
// Normalized daytime factory load shape around mean 1.0 (06h..18h)
const DAYLIGHT_LOAD_SHAPE = [0.76, 0.86, 0.96, 1.04, 1.08, 1.10, 0.96, 1.06, 1.10, 1.08, 1.04, 0.98, 0.98];

function pickStandardInverterKw(targetAcKw: number, maxAcCapKw: number): number {
  const cappedTarget = Math.min(targetAcKw, maxAcCapKw);
  let best = STANDARD_INVERTER_KW[0];
  let bestDiff = Infinity;
  for (const size of STANDARD_INVERTER_KW) {
    if (size > maxAcCapKw && size > STANDARD_INVERTER_KW[0]) continue;
    const diff = Math.abs(size - cappedTarget);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = size;
    }
  }
  return Math.min(best, maxAcCapKw);
}

interface EvaluatedSolarCandidate {
  panelCount: number;
  dcKwp: number;
  inverterKw: number;
  generationDailyKwh: number;
  generationYearlyKwh: number;
  selfConsumptionRatio: number;
  annualSelfConsumedKwh: number;
  annualClippedOrSurplusKwh: number;
  annualElectricitySavedVnd: number;
  annualSurplusRevenueVnd: number;
  capitalCostVnd: number;
  paybackPeriodYears: number;
  discountedPaybackYears: number;
  npvVnd: number;
  irrPercent: number;
}

function evaluateSolarSystem(
  panelCount: number,
  panelKw: number,
  dcAcRatio: number,
  maxAcCapKw: number,
  psh: number,
  pr: number,
  workingDays: number,
  daytimeAvgLoadKw: number,
  daytimeMinLoadKw: number,
  operationMode: "zero_export" | "self_consumption" | "unlimited",
  electricityRateVnd: number,
  surplusRateVnd: number,
  installationCostPerKwpVnd: number
): EvaluatedSolarCandidate {
  const dcKwp = panelCount * panelKw;
  const inverterKw = pickStandardInverterKw(dcKwp / dcAcRatio, maxAcCapKw);
  const generationDailyKwh = dcKwp * psh;
  const effectiveDailyAcKwh = generationDailyKwh * pr;
  const generationYearlyKwh = effectiveDailyAcKwh * 365;

  const restDays = Math.max(0, 365 - workingDays);
  let workDaySelfKwh = 0;
  let restDaySelfKwh = 0;

  for (let h = 0; h < DAYLIGHT_SOLAR_WEIGHTS.length; h++) {
    const rawHourSolarAc = Math.min(inverterKw, effectiveDailyAcKwh * DAYLIGHT_SOLAR_WEIGHTS[h]);
    const workLoadH = daytimeAvgLoadKw * DAYLIGHT_LOAD_SHAPE[h];
    const restLoadH = daytimeMinLoadKw;
    workDaySelfKwh += Math.min(rawHourSolarAc, workLoadH);
    restDaySelfKwh += Math.min(rawHourSolarAc, restLoadH);
  }

  const annualPotentialAcKwh =
    DAYLIGHT_SOLAR_WEIGHTS.reduce((acc, w) => acc + Math.min(inverterKw, effectiveDailyAcKwh * w), 0) * 365;
  const annualSelfConsumedRaw = workDaySelfKwh * workingDays + restDaySelfKwh * restDays;
  const selfConsumptionRatio = annualPotentialAcKwh > 0
    ? Math.min(1, Math.max(0, annualSelfConsumedRaw / annualPotentialAcKwh))
    : 0;

  const annualSelfConsumedKwh = generationYearlyKwh * selfConsumptionRatio;
  const annualExcessKwh = Math.max(0, generationYearlyKwh - annualSelfConsumedKwh);

  // Per NĐ 58/2025: self_consumption allows selling surplus up to 50% of annual output; zero_export = 0
  const maxFeedinShare = operationMode === "unlimited" ? 1.0 : operationMode === "self_consumption" ? 0.50 : 0;
  const annualSoldSurplusKwh = operationMode === "zero_export" ? 0 : Math.min(annualExcessKwh, generationYearlyKwh * maxFeedinShare);

  const annualElectricitySavedVnd = annualSelfConsumedKwh * electricityRateVnd;
  const annualSurplusRevenueVnd = annualSoldSurplusKwh * surplusRateVnd;
  const totalAnnualBenefitVnd = annualElectricitySavedVnd + annualSurplusRevenueVnd;

  const capitalCostVnd = dcKwp * installationCostPerKwpVnd;
  const paybackPeriodYears = totalAnnualBenefitVnd > 0 ? capitalCostVnd / totalAnnualBenefitVnd : 99;

  let npvVnd = -capitalCostVnd;
  let cumulativeCash = -capitalCostVnd;
  let discountedPaybackYears = paybackPeriodYears;
  const discountRate = 0.08;
  const tariffInflation = 0.02;
  const degradation = 0.005;

  for (let yr = 1; yr <= 20; yr++) {
    const yrScale = Math.pow(1 - degradation, yr - 1);
    const yrTariff = electricityRateVnd * Math.pow(1 + tariffInflation, yr - 1);
    const yrSaved = annualSelfConsumedKwh * yrScale * yrTariff;
    const yrSurplusRev = annualSoldSurplusKwh * yrScale * surplusRateVnd;
    const yrOmCost = capitalCostVnd * 0.01;
    const yrNet = yrSaved + yrSurplusRev - yrOmCost;
    const discounted = yrNet / Math.pow(1 + discountRate, yr);
    npvVnd += discounted;
    cumulativeCash += yrNet;
    if (cumulativeCash >= 0 && discountedPaybackYears === paybackPeriodYears) {
      discountedPaybackYears = yr;
    }
  }

  const irrPercent = capitalCostVnd > 0 ? (totalAnnualBenefitVnd / capitalCostVnd) * 100 * 0.85 : 0;

  return {
    panelCount,
    dcKwp,
    inverterKw,
    generationDailyKwh,
    generationYearlyKwh,
    selfConsumptionRatio,
    annualSelfConsumedKwh,
    annualClippedOrSurplusKwh: annualExcessKwh,
    annualElectricitySavedVnd,
    annualSurplusRevenueVnd,
    capitalCostVnd,
    paybackPeriodYears,
    discountedPaybackYears,
    npvVnd,
    irrPercent
  };
}

export function calculateModule3(inputs?: Module3State, module1AvgKw?: number, profile?: ProjectProfileState): Module3Results {
  const safeInputs = { ...INITIAL_STATE.module3, ...(inputs || {}) };
  const safeProfile = { ...INITIAL_STATE.projectProfile, ...(profile || {}) };

  const daytimeAvgLoadKw = Math.max(1, (safeInputs.useSystemLink && module1AvgKw) ? module1AvgKw : (safeInputs.daytimeAvgLoadKw ?? 350));
  const daytimeMinLoadKw = Math.max(0, safeInputs.daytimeMinLoadKw ?? 150);
  const operatingDaysPerYear = Math.max(1, Math.min(365, safeInputs.operatingDaysPerYear ?? 300));
  const roofAreaSqM = Math.max(10, safeInputs.roofAreaSqM ?? 2500);
  const usableRatio = Math.max(0.1, Math.min(1.0, safeInputs.usableRoofRatio ?? 0.75));
  const operationMode = safeInputs.operationMode ?? "zero_export";
  const electricityRateVnd = safeInputs.electricityRateVnd ?? 2200;
  const surplusRateVnd = safeInputs.surplusFeedinRateVnd ?? 844.8;
  const installationCostPerKwpVnd = safeInputs.installationCostPerKwpVnd ?? 13500000;
  const selectedPanelId = safeInputs.selectedPanelId ?? "ja-630-bifacial";
  const psh = Math.max(1.0, safeInputs.peakSunHours ?? 5.0);
  const pr = Math.max(0.4, Math.min(0.95, safeInputs.performanceRatio ?? 0.80));
  const dcAcRatio = Math.max(0.8, Math.min(1.5, safeInputs.dcAcRatio || 1.15));

  const panel = SOLAR_PANELS.find(p => p.id === selectedPanelId) || SOLAR_PANELS[0];
  const panelKw = (panel.powerWp || 630) / 1000;
  const panelArea = panel.area || 2.79;

  const effectiveArea = roofAreaSqM * usableRatio;
  const maxPanelsByArea = Math.max(1, Math.floor(effectiveArea / panelArea));
  const areaLimitKwp = maxPanelsByArea * panelKw;

  // TT 05/2025/TT-BCT: total LV solar AC power cannot exceed transformer capacity S_mba
  const transformerKva = Math.max(10, safeProfile.transformerKva || 1000);
  const mbaLimitDcKwp = transformerKva * dcAcRatio;
  const maxPanelsByMba = Math.max(1, Math.floor(mbaLimitDcKwp / panelKw));
  const maxAllowedPanels = Math.max(1, Math.min(maxPanelsByArea, maxPanelsByMba));
  const maxAllowedDcKwp = maxAllowedPanels * panelKw;

  // 1) Scenario A: Bám tải tối thiểu (Peak noon solar <= daytimeMinLoadKw * 0.95)
  const peakSolarCoeff = DAYLIGHT_SOLAR_WEIGHTS[6] * psh * pr; // kW noon AC per 1 kWp DC
  const minLoadTargetKwp = peakSolarCoeff > 0 ? (daytimeMinLoadKw * 0.95) / peakSolarCoeff : daytimeMinLoadKw * 0.95;
  const minLoadPanels = Math.max(1, Math.min(maxAllowedPanels, Math.round(minLoadTargetKwp / panelKw)));

  // 2) Scan candidate panel counts across [1 .. maxAllowedPanels] to find maximum 20-year NPV
  const scanStep = Math.max(1, Math.floor(maxAllowedPanels / 120));
  let bestCandidate: EvaluatedSolarCandidate | null = null;
  const candidatePanelCounts = new Set<number>();
  for (let n = 1; n <= maxAllowedPanels; n += scanStep) {
    candidatePanelCounts.add(n);
  }
  candidatePanelCounts.add(minLoadPanels);
  candidatePanelCounts.add(maxAllowedPanels);

  for (const n of candidatePanelCounts) {
    const cand = evaluateSolarSystem(
      n, panelKw, dcAcRatio, transformerKva, psh, pr, operatingDaysPerYear,
      daytimeAvgLoadKw, daytimeMinLoadKw, operationMode, electricityRateVnd,
      surplusRateVnd, installationCostPerKwpVnd
    );
    if (!bestCandidate || cand.npvVnd > bestCandidate.npvVnd) {
      bestCandidate = cand;
    }
  }

  // Refine search around bestCandidate
  if (bestCandidate && scanStep > 1) {
    const startN = Math.max(1, bestCandidate.panelCount - scanStep);
    const endN = Math.min(maxAllowedPanels, bestCandidate.panelCount + scanStep);
    for (let n = startN; n <= endN; n++) {
      const cand = evaluateSolarSystem(
        n, panelKw, dcAcRatio, transformerKva, psh, pr, operatingDaysPerYear,
        daytimeAvgLoadKw, daytimeMinLoadKw, operationMode, electricityRateVnd,
        surplusRateVnd, installationCostPerKwpVnd
      );
      if (cand.npvVnd > bestCandidate.npvVnd) {
        bestCandidate = cand;
      }
    }
  }

  const optimal = bestCandidate!;
  const minScenario = evaluateSolarSystem(
    minLoadPanels, panelKw, dcAcRatio, transformerKva, psh, pr, operatingDaysPerYear,
    daytimeAvgLoadKw, daytimeMinLoadKw, operationMode, electricityRateVnd,
    surplusRateVnd, installationCostPerKwpVnd
  );
  const maxScenario = evaluateSolarSystem(
    maxAllowedPanels, panelKw, dcAcRatio, transformerKva, psh, pr, operatingDaysPerYear,
    daytimeAvgLoadKw, daytimeMinLoadKw, operationMode, electricityRateVnd,
    surplusRateVnd, installationCostPerKwpVnd
  );

  const scenarios: SolarScenarioOption[] = [
    {
      key: "min_load",
      label: "Bám tải tối thiểu",
      panelCount: minScenario.panelCount,
      dcKwp: minScenario.dcKwp,
      inverterKw: minScenario.inverterKw,
      yearlyMwh: minScenario.generationYearlyKwh / 1000,
      selfConsumptionPercent: minScenario.selfConsumptionRatio * 100,
      curtailedOrSurplusMwh: minScenario.annualClippedOrSurplusKwh / 1000,
      paybackYears: minScenario.paybackPeriodYears,
      npvVnd: minScenario.npvVnd
    },
    {
      key: "optimal_npv",
      label: "Tối ưu kinh tế (Khuyến nghị)",
      panelCount: optimal.panelCount,
      dcKwp: optimal.dcKwp,
      inverterKw: optimal.inverterKw,
      yearlyMwh: optimal.generationYearlyKwh / 1000,
      selfConsumptionPercent: optimal.selfConsumptionRatio * 100,
      curtailedOrSurplusMwh: optimal.annualClippedOrSurplusKwh / 1000,
      paybackYears: optimal.paybackPeriodYears,
      npvVnd: optimal.npvVnd
    },
    {
      key: "max_limit",
      label: "Tối đa mái – MBA",
      panelCount: maxScenario.panelCount,
      dcKwp: maxScenario.dcKwp,
      inverterKw: maxScenario.inverterKw,
      yearlyMwh: maxScenario.generationYearlyKwh / 1000,
      selfConsumptionPercent: maxScenario.selfConsumptionRatio * 100,
      curtailedOrSurplusMwh: maxScenario.annualClippedOrSurplusKwh / 1000,
      paybackYears: maxScenario.paybackPeriodYears,
      npvVnd: maxScenario.npvVnd
    }
  ];

  const isTransformerOverloaded = module1AvgKw ? module1AvgKw > transformerKva : false;
  const hasEvnFeedinRisk = operationMode === "unlimited" && optimal.dcKwp > daytimeMinLoadKw;
  const lowPfRiskAfterSolar = optimal.dcKwp > daytimeAvgLoadKw * 0.3;
  const hasMinExceedsAvgWarning = daytimeMinLoadKw > daytimeAvgLoadKw;

  return {
    recSolarPowerKwp: optimal.dcKwp,
    panelCount: optimal.panelCount,
    inverterPowerKw: optimal.inverterKw,
    dcKwp: optimal.dcKwp,
    dcToAcRatio: optimal.inverterKw > 0 ? optimal.dcKwp / optimal.inverterKw : dcAcRatio,
    generationDailyKwh: optimal.generationDailyKwh,
    generationYearlyKwh: optimal.generationYearlyKwh,
    selfConsumptionPercent: optimal.selfConsumptionRatio * 100,
    annualSelfConsumedKwh: optimal.annualSelfConsumedKwh,
    annualClippedOrSurplusKwh: optimal.annualClippedOrSurplusKwh,
    annualElectricitySavedVnd: optimal.annualElectricitySavedVnd,
    annualSurplusRevenueVnd: optimal.annualSurplusRevenueVnd,
    capitalCostVnd: optimal.capitalCostVnd,
    paybackPeriodYears: optimal.paybackPeriodYears,
    discountedPaybackYears: optimal.discountedPaybackYears,
    npvVnd: optimal.npvVnd,
    irrPercent: optimal.irrPercent,
    areaLimitKwp,
    mbaLimitDcKwp,
    maxAllowedDcKwp,
    isTransformerOverloaded,
    hasEvnFeedinRisk,
    lowPfRiskAfterSolar,
    hasMinExceedsAvgWarning,
    selectedPanel: panel,
    scenarios
  };
}

export function generateLoadSolarCurves(inputs?: Module3State, recSolarKwp?: number, avgLoadKw?: number) {
  const safeInputs = { ...INITIAL_STATE.module3, ...(inputs || {}) };
  const hours = ["06h","07h","08h","09h","10h","11h","12h","13h","14h","15h","16h","17h","18h"];
  const peakDaytimeAvg = avgLoadKw ?? safeInputs.daytimeAvgLoadKw ?? 350;
  const solarKwp = recSolarKwp ?? (safeInputs.daytimeMinLoadKw ?? 150) * 0.9;
  const dailyAcKwh = solarKwp * (safeInputs.peakSunHours ?? 5.0) * (safeInputs.performanceRatio ?? 0.80);

  return hours.map((hour, idx) => {
    const loadKw = peakDaytimeAvg * DAYLIGHT_LOAD_SHAPE[idx];
    const rawSolar = dailyAcKwh * DAYLIGHT_SOLAR_WEIGHTS[idx];
    const actualSolarUsedKw = safeInputs.operationMode === "zero_export" ? Math.min(rawSolar, loadKw) : rawSolar;
    const clippedKw = Math.max(0, rawSolar - actualSolarUsedKw);
    return {
      hour,
      loadKw: Number(loadKw.toFixed(1)),
      solarGenKw: Number(rawSolar.toFixed(1)),
      actualSolarUsedKw: Number(actualSolarUsedKw.toFixed(1)),
      clippedKw: Number(clippedKw.toFixed(1)),
      gridImportKw: Number(Math.max(0, loadKw - actualSolarUsedKw).toFixed(1))
    };
  });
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

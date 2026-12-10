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
import {
  DAYS_IN_MONTH_2026,
  getProvincePvoutById,
  ProvincePvoutData
} from "../data/vnPvout2026";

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
export interface RoofLayoutOption {
  orientation: "portrait" | "landscape";
  orientationLabel: string;
  cols: number;
  rows: number;
  panelCount: number;
  dcKwp: number;
  occupiedAreaSqM: number;
  rowPitchM: number;
  walkwayCountL: number;
  walkwayCountW: number;
}

export interface RoofLayoutAnalysis {
  sizingMode: "dimensions" | "area";
  roofType: "metal" | "concrete" | "deck";
  grossAreaSqM: number;
  netLengthM: number;
  netWidthM: number;
  setbackM: number;
  gapMm: number;
  walkwayWidthM: number;
  concreteTiltDeg: number;
  chosenOrientation: "portrait" | "landscape";
  chosenOrientationLabel: string;
  cols: number;
  rows: number;
  maxPanels: number;
  maxDcKwp: number;
  occupiedPanelAreaSqM: number;
  effectiveUsableRatio: number;
  portraitOption: RoofLayoutOption;
  landscapeOption: RoofLayoutOption;
}

export interface MonthlySolarBreakdown {
  month: number; // 1..12
  label: string; // "T1".."T12"
  pvoutKwhPerKwp: number;
  generationKwh: number; // Ai = PVout tháng × kWp
  surplusCap50Kwh: number; // Trần bán dư 50% Ai theo tháng
  selfConsumedKwh: number;
  excessKwh: number;
  soldSurplusKwh: number;
}

export interface SolarScenarioOption {
  key: "min_load" | "optimal_npv" | "max_limit";
  label: string;
  panelCount: number;
  dcKwp: number;
  inverterKw: number;
  yearlyMwh: number;
  selfConsumptionPercent: number;
  curtailedOrSurplusMwh: number;
  capitalCostVnd: number;
  annualBenefitVnd: number;
  paybackYears: number;
  discountedPaybackYears: number;
  isPaybackWithin20Years: boolean;
  irrPercent: number;
  npvVnd: number;
}

export interface Module3Results {
  radiationMode: "pvout_province" | "psh_manual";
  provinceId: string;
  provinceName: string;
  provinceAnnualPvout: number;
  monthlyBreakdown: MonthlySolarBreakdown[];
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
  annualTotalBenefitVnd: number;
  capitalCostVnd: number;
  paybackPeriodYears: number;
  discountedPaybackYears: number;
  isPaybackWithin20Years: boolean;
  npvVnd: number;
  irrPercent: number;
  loadBasisKw: number;
  areaLimitKwp: number;
  mbaLimitDcKwp: number;
  maxAllowedDcKwp: number;
  controllingFactor: "roof" | "transformer" | "load_economy";
  controllingFactorLabel: string;
  controllingFactorDetail: string;
  roofLayout: RoofLayoutAnalysis;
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

export function calculateRoofLayout(inputs: Module3State, panel: any): RoofLayoutAnalysis {
  const sizingMode = inputs.roofSizingMode ?? "dimensions";
  const roofType = inputs.roofType ?? "metal";
  const lengthM = Math.max(4, inputs.roofLengthM ?? 50);
  const widthM = Math.max(4, inputs.roofWidthM ?? 50);
  const grossAreaSqM = sizingMode === "dimensions"
    ? lengthM * widthM
    : Math.max(10, inputs.roofAreaSqM ?? 2500);
  const setbackM = Math.max(0, Math.min(3, inputs.roofSetbackM ?? 0.6));
  const gapMm = Math.max(0, Math.min(100, inputs.panelGapMm ?? 20));
  const gapM = gapMm / 1000;
  const walkwayWidthM = Math.max(0, Math.min(2, inputs.walkwayWidthM ?? 0.6));
  const concreteTiltDeg = Math.max(0, Math.min(35, inputs.concreteTiltDeg ?? 12));

  const modLenM = (panel.lengthMm || 2382) / 1000;
  const modWidM = (panel.widthMm || 1134) / 1000;
  const panelKw = (panel.powerWp || 650) / 1000;
  const panelArea = panel.area || (modLenM * modWidM);

  const usableSpanL = Math.max(0, lengthM - 2 * setbackM);
  const usableSpanW = Math.max(0, widthM - 2 * setbackM);
  // 1 maintenance walkway per every 25 m span beyond 25 m
  const walkwayCountL = walkwayWidthM > 0 ? Math.floor(usableSpanL / 25) : 0;
  const walkwayCountW = walkwayWidthM > 0 ? Math.floor(usableSpanW / 25) : 0;
  const netLengthM = Math.max(0, usableSpanL - walkwayCountL * walkwayWidthM);
  const netWidthM = Math.max(0, usableSpanW - walkwayCountW * walkwayWidthM);

  // Winter solstice 09:00/15:00 solar altitude for non-shading inter-row pitch on flat concrete roof
  const effectiveRegion =
    (inputs.radiationMode ?? "pvout_province") === "pvout_province"
      ? getProvincePvoutById(inputs.provinceId).region
      : inputs.region;
  const sunAltDeg = effectiveRegion === "north" ? 42 : effectiveRegion === "central" ? 46 : 51;
  const tiltRad = (concreteTiltDeg * Math.PI) / 180;
  const sunAltRad = (sunAltDeg * Math.PI) / 180;

  const computeOption = (orientation: "portrait" | "landscape"): RoofLayoutOption => {
    const colModM = orientation === "portrait" ? modWidM : modLenM;
    const rowModM = orientation === "portrait" ? modLenM : modWidM;

    const cols = netLengthM >= colModM ? Math.floor((netLengthM - colModM) / (colModM + gapM)) + 1 : 0;

    let rows = 0;
    let rowPitchM = rowModM + gapM;
    let actualRowWalkways = walkwayCountW;

    if (roofType === "concrete" && concreteTiltDeg > 0) {
      // For tilted concrete roof racks, shading clearance between rows also serves as O&M aisle
      const projectedSpan = rowModM * Math.cos(tiltRad);
      const shadowLength = (rowModM * Math.sin(tiltRad)) / Math.tan(sunAltRad);
      rowPitchM = Math.max(rowModM + gapM, projectedSpan + shadowLength);
      actualRowWalkways = 0;
      rows = usableSpanW >= projectedSpan ? Math.floor((usableSpanW - projectedSpan) / rowPitchM) + 1 : 0;
    } else {
      rows = netWidthM >= rowModM ? Math.floor((netWidthM - rowModM) / rowPitchM) + 1 : 0;
    }

    const panelCount = cols * rows;
    const occupiedAreaSqM = panelCount * panelArea;
    return {
      orientation,
      orientationLabel: orientation === "portrait" ? "Đặt dọc (Portrait)" : "Đặt ngang (Landscape)",
      cols,
      rows,
      panelCount,
      dcKwp: panelCount * panelKw,
      occupiedAreaSqM,
      rowPitchM,
      walkwayCountL,
      walkwayCountW: actualRowWalkways
    };
  };

  const portraitOption = computeOption("portrait");
  const landscapeOption = computeOption("landscape");
  const bestOption = landscapeOption.panelCount > portraitOption.panelCount ? landscapeOption : portraitOption;

  if (sizingMode === "area") {
    const manualRatio = Math.max(0.1, Math.min(1.0, inputs.usableRoofRatio ?? 0.75));
    const maxPanelsByArea = Math.max(1, Math.floor((grossAreaSqM * manualRatio) / panelArea));
    return {
      sizingMode: "area",
      roofType,
      grossAreaSqM,
      netLengthM,
      netWidthM,
      setbackM,
      gapMm,
      walkwayWidthM,
      concreteTiltDeg,
      chosenOrientation: bestOption.orientation,
      chosenOrientationLabel: "Theo tỷ lệ diện tích",
      cols: bestOption.cols,
      rows: bestOption.rows,
      maxPanels: maxPanelsByArea,
      maxDcKwp: maxPanelsByArea * panelKw,
      occupiedPanelAreaSqM: maxPanelsByArea * panelArea,
      effectiveUsableRatio: manualRatio,
      portraitOption,
      landscapeOption
    };
  }

  const maxPanels = Math.max(1, bestOption.panelCount);
  const occupiedPanelAreaSqM = maxPanels * panelArea;
  const effectiveUsableRatio = grossAreaSqM > 0 ? Math.min(1, occupiedPanelAreaSqM / grossAreaSqM) : 0;

  return {
    sizingMode: "dimensions",
    roofType,
    grossAreaSqM,
    netLengthM,
    netWidthM,
    setbackM,
    gapMm,
    walkwayWidthM,
    concreteTiltDeg,
    chosenOrientation: bestOption.orientation,
    chosenOrientationLabel: bestOption.orientationLabel,
    cols: bestOption.cols,
    rows: bestOption.rows,
    maxPanels,
    maxDcKwp: maxPanels * panelKw,
    occupiedPanelAreaSqM,
    effectiveUsableRatio,
    portraitOption,
    landscapeOption
  };
}

function solveIrrBisection(cashFlows: number[]): number {
  if (cashFlows.length < 2) return 0;
  const npvAt = (r: number) => {
    let total = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      total += cashFlows[t] / Math.pow(1 + r, t);
    }
    return total;
  };

  let low = -0.9;
  let high = 3.0;
  const npvLow = npvAt(low);
  const npvHigh = npvAt(high);

  if (npvLow < 0 && npvHigh < 0) return -50;
  if (npvLow > 0 && npvHigh > 0) return 300;

  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    const val = npvAt(mid);
    if (Math.abs(val) < 1) {
      return mid * 100;
    }
    if (val > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return ((low + high) / 2) * 100;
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
  annualTotalBenefitVnd: number;
  capitalCostVnd: number;
  paybackPeriodYears: number;
  discountedPaybackYears: number;
  isPaybackWithin20Years: boolean;
  npvVnd: number;
  irrPercent: number;
  monthlyBreakdown: MonthlySolarBreakdown[];
}

function evaluateSolarSystem(
  panelCount: number,
  panelKw: number,
  dcAcRatio: number,
  maxAcCapKw: number,
  radiationMode: "pvout_province" | "psh_manual",
  province: ProvincePvoutData,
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
  const restDaysRatio = Math.max(0, 365 - workingDays) / 365;
  const workDaysRatio = 1 - restDaysRatio;

  const monthlyBreakdown: MonthlySolarBreakdown[] = [];
  let generationYearlyKwh = 0;
  let annualSelfConsumedKwh = 0;
  let annualExcessKwh = 0;
  let annualSoldSurplusKwh = 0;

  for (let m = 0; m < 12; m++) {
    const monthDays = DAYS_IN_MONTH_2026[m];
    const pvoutM =
      radiationMode === "pvout_province"
        ? province.monthlyPvout[m]
        : psh * pr * monthDays;

    // Sản lượng tháng Ai = công suất kWp × PVout tháng (theo EVN 364/EVN-KDMBĐ)
    const genMonthKwh = dcKwp * pvoutM;
    const surplusCap50 = 0.50 * genMonthKwh;
    const dailyAcM = genMonthKwh / monthDays;

    let workDaySelfKwh = 0;
    let restDaySelfKwh = 0;
    for (let h = 0; h < DAYLIGHT_SOLAR_WEIGHTS.length; h++) {
      const rawHourSolarAc = Math.min(inverterKw, dailyAcM * DAYLIGHT_SOLAR_WEIGHTS[h]);
      const workLoadH = daytimeAvgLoadKw * DAYLIGHT_LOAD_SHAPE[h];
      const restLoadH = daytimeMinLoadKw;
      workDaySelfKwh += Math.min(rawHourSolarAc, workLoadH);
      restDaySelfKwh += Math.min(rawHourSolarAc, restLoadH);
    }

    const workDaysM = monthDays * workDaysRatio;
    const restDaysM = monthDays * restDaysRatio;
    const selfMonthKwh = Math.min(genMonthKwh, workDaySelfKwh * workDaysM + restDaySelfKwh * restDaysM);
    const excessMonthKwh = Math.max(0, genMonthKwh - selfMonthKwh);

    const soldMonthKwh =
      operationMode === "zero_export"
        ? 0
        : operationMode === "self_consumption"
          ? Math.min(excessMonthKwh, surplusCap50)
          : excessMonthKwh;

    generationYearlyKwh += genMonthKwh;
    annualSelfConsumedKwh += selfMonthKwh;
    annualExcessKwh += excessMonthKwh;
    annualSoldSurplusKwh += soldMonthKwh;

    monthlyBreakdown.push({
      month: m + 1,
      label: `T${m + 1}`,
      pvoutKwhPerKwp: pvoutM,
      generationKwh: genMonthKwh,
      surplusCap50Kwh: surplusCap50,
      selfConsumedKwh: selfMonthKwh,
      excessKwh: excessMonthKwh,
      soldSurplusKwh: soldMonthKwh
    });
  }

  const generationDailyKwh = generationYearlyKwh / 365;
  const selfConsumptionRatio = generationYearlyKwh > 0
    ? Math.min(1, Math.max(0, annualSelfConsumedKwh / generationYearlyKwh))
    : 0;

  const annualElectricitySavedVnd = annualSelfConsumedKwh * electricityRateVnd;
  const annualSurplusRevenueVnd = annualSoldSurplusKwh * surplusRateVnd;
  const annualTotalBenefitVnd = annualElectricitySavedVnd + annualSurplusRevenueVnd;
  const yr1OmCost = dcKwp * installationCostPerKwpVnd * 0.01;
  const yr1NetBenefit = annualTotalBenefitVnd - yr1OmCost;

  const capitalCostVnd = dcKwp * installationCostPerKwpVnd;
  const paybackPeriodYears = yr1NetBenefit > 0 ? capitalCostVnd / yr1NetBenefit : 99;

  const discountRate = 0.08;
  const tariffInflation = 0.02;
  const degradation = 0.005;

  let cumDiscounted = -capitalCostVnd;
  let discountedPaybackYears = 20;
  let isPaybackWithin20Years = false;
  const cashFlows: number[] = [-capitalCostVnd];

  for (let yr = 1; yr <= 20; yr++) {
    const yrScale = Math.pow(1 - degradation, yr - 1);
    const yrTariff = electricityRateVnd * Math.pow(1 + tariffInflation, yr - 1);
    const yrSaved = annualSelfConsumedKwh * yrScale * yrTariff;
    const yrSurplusRev = annualSoldSurplusKwh * yrScale * surplusRateVnd;
    const yrOmCost = capitalCostVnd * 0.01;
    const yrNet = yrSaved + yrSurplusRev - yrOmCost;
    cashFlows.push(yrNet);

    const discounted = yrNet / Math.pow(1 + discountRate, yr);
    const prevCum = cumDiscounted;
    cumDiscounted += discounted;

    if (!isPaybackWithin20Years && cumDiscounted >= 0 && discounted > 0) {
      discountedPaybackYears = (yr - 1) + (-prevCum) / discounted;
      isPaybackWithin20Years = true;
    }
  }

  const npvVnd = cumDiscounted;
  const irrPercent = solveIrrBisection(cashFlows);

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
    annualTotalBenefitVnd,
    capitalCostVnd,
    paybackPeriodYears,
    discountedPaybackYears: isPaybackWithin20Years ? discountedPaybackYears : 20,
    isPaybackWithin20Years,
    npvVnd,
    irrPercent,
    monthlyBreakdown
  };
}

export function calculateModule3(inputs?: Module3State, module1AvgKw?: number, profile?: ProjectProfileState): Module3Results {
  const safeInputs = { ...INITIAL_STATE.module3, ...(inputs || {}) };
  const safeProfile = { ...INITIAL_STATE.projectProfile, ...(profile || {}) };

  const radiationMode: "pvout_province" | "psh_manual" = safeInputs.radiationMode === "psh_manual" ? "psh_manual" : "pvout_province";
  const province = getProvincePvoutById(safeInputs.provinceId);

  const daytimeAvgLoadKw = Math.max(1, (safeInputs.useSystemLink && module1AvgKw) ? module1AvgKw : (safeInputs.daytimeAvgLoadKw ?? 350));
  const daytimeMinLoadKw = Math.max(0, safeInputs.daytimeMinLoadKw ?? 150);
  const operatingDaysPerYear = Math.max(1, Math.min(365, safeInputs.operatingDaysPerYear ?? 300));
  const operationMode = safeInputs.operationMode ?? "zero_export";
  const electricityRateVnd = safeInputs.electricityRateVnd ?? 2200;
  const surplusRateVnd = safeInputs.surplusFeedinRateVnd ?? 844.8;
  const installationCostPerKwpVnd = safeInputs.installationCostPerKwpVnd ?? 13500000;
  const selectedPanelId = safeInputs.selectedPanelId ?? "longi-650-x10";
  const psh = Math.max(1.0, safeInputs.peakSunHours ?? 5.0);
  const pr = Math.max(0.4, Math.min(0.95, safeInputs.performanceRatio ?? 0.80));
  const dcAcRatio = Math.max(0.8, Math.min(1.5, safeInputs.dcAcRatio || 1.15));

  const panel = SOLAR_PANELS.find(p => p.id === selectedPanelId) || SOLAR_PANELS[0];
  const panelKw = (panel.powerWp || 650) / 1000;

  const roofLayout = calculateRoofLayout(safeInputs, panel);
  const maxPanelsByArea = roofLayout.maxPanels;
  const areaLimitKwp = roofLayout.maxDcKwp;

  // TT 05/2025/TT-BCT: total LV solar AC power cannot exceed transformer capacity S_mba
  const transformerKva = Math.max(10, safeProfile.transformerKva || 1000);
  const mbaLimitDcKwp = transformerKva * dcAcRatio;
  const maxPanelsByMba = Math.max(1, Math.floor(mbaLimitDcKwp / panelKw));
  const maxAllowedPanels = Math.max(1, Math.min(maxPanelsByArea, maxPanelsByMba));
  const maxAllowedDcKwp = maxAllowedPanels * panelKw;

  // 1) Reference Scenario A: Bám tải tối thiểu (Peak noon solar <= daytimeMinLoadKw * 0.95)
  // NOTE: daytimeMinLoadKw is NEVER used to cap optimal recommendation — only used for holiday load & reference scenario.
  const effectiveDailySpecificYield =
    radiationMode === "pvout_province" ? (province.annualPvout / 365) : (psh * pr);
  const peakSolarCoeff = DAYLIGHT_SOLAR_WEIGHTS[6] * effectiveDailySpecificYield;
  const minLoadTargetKwp = peakSolarCoeff > 0 ? (daytimeMinLoadKw * 0.95) / peakSolarCoeff : daytimeMinLoadKw * 0.95;
  const minLoadPanels = Math.max(1, Math.min(maxAllowedPanels, Math.round(minLoadTargetKwp / panelKw)));

  // 2) Scan candidate panel counts across [1 .. maxAllowedPanels] driven by daytimeAvgLoadKw & 20-year NPV
  const scanStep = Math.max(1, Math.floor(maxAllowedPanels / 150));
  let bestCandidate: EvaluatedSolarCandidate | null = null;
  const candidatePanelCounts = new Set<number>();
  for (let n = 1; n <= maxAllowedPanels; n += scanStep) {
    candidatePanelCounts.add(n);
  }
  candidatePanelCounts.add(minLoadPanels);
  candidatePanelCounts.add(maxAllowedPanels);

  for (const n of candidatePanelCounts) {
    const cand = evaluateSolarSystem(
      n, panelKw, dcAcRatio, transformerKva, radiationMode, province, psh, pr, operatingDaysPerYear,
      daytimeAvgLoadKw, daytimeMinLoadKw, operationMode, electricityRateVnd,
      surplusRateVnd, installationCostPerKwpVnd
    );
    if (!bestCandidate || cand.npvVnd > bestCandidate.npvVnd) {
      bestCandidate = cand;
    }
  }

  // Refine local search around bestCandidate
  if (bestCandidate && scanStep > 1) {
    const startN = Math.max(1, bestCandidate.panelCount - scanStep);
    const endN = Math.min(maxAllowedPanels, bestCandidate.panelCount + scanStep);
    for (let n = startN; n <= endN; n++) {
      const cand = evaluateSolarSystem(
        n, panelKw, dcAcRatio, transformerKva, radiationMode, province, psh, pr, operatingDaysPerYear,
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
    minLoadPanels, panelKw, dcAcRatio, transformerKva, radiationMode, province, psh, pr, operatingDaysPerYear,
    daytimeAvgLoadKw, daytimeMinLoadKw, operationMode, electricityRateVnd,
    surplusRateVnd, installationCostPerKwpVnd
  );
  const maxScenario = evaluateSolarSystem(
    maxAllowedPanels, panelKw, dcAcRatio, transformerKva, radiationMode, province, psh, pr, operatingDaysPerYear,
    daytimeAvgLoadKw, daytimeMinLoadKw, operationMode, electricityRateVnd,
    surplusRateVnd, installationCostPerKwpVnd
  );

  // Determine the true controlling factor for the recommendation
  let controllingFactor: "roof" | "transformer" | "load_economy" = "load_economy";
  let controllingFactorLabel = "Kinh tế theo tải trung bình";
  let controllingFactorDetail = `Tối ưu NPV 20 năm đạt đỉnh theo tải trung bình ban ngày ${daytimeAvgLoadKw.toFixed(1).replace(".", ",")} kW — không cần lắp kín toàn bộ mái/MBA.`;

  if (optimal.panelCount >= maxAllowedPanels) {
    if (maxPanelsByArea < maxPanelsByMba) {
      controllingFactor = "roof";
      controllingFactorLabel = "Giới hạn Mái thực tế";
      controllingFactorDetail = `Bị khống chế bởi mặt bằng mái (${roofLayout.cols}×${roofLayout.rows} = ${maxPanelsByArea.toLocaleString("vi-VN")} tấm = ${areaLimitKwp.toFixed(1).replace(".", ",")} kWp), thấp hơn trần MBA (${mbaLimitDcKwp.toFixed(1).replace(".", ",")} kWp).`;
    } else if (maxPanelsByMba < maxPanelsByArea) {
      controllingFactor = "transformer";
      controllingFactorLabel = "Giới hạn Máy biến áp (S_mba)";
      controllingFactorDetail = `Bị khống chế bởi S_mba = ${transformerKva.toLocaleString("vi-VN")} kVA theo TT 05/2025/TT-BCT (trần DC ${mbaLimitDcKwp.toFixed(1).replace(".", ",")} kWp), dù mái lắp được tới ${areaLimitKwp.toFixed(1).replace(".", ",")} kWp.`;
    } else {
      controllingFactor = "roof";
      controllingFactorLabel = "Giới hạn Mái & MBA";
      controllingFactorDetail = `Giới hạn mái (${areaLimitKwp.toFixed(1).replace(".", ",")} kWp) trùng với giới hạn MBA (${mbaLimitDcKwp.toFixed(1).replace(".", ",")} kWp).`;
    }
  }

  const scenarios: SolarScenarioOption[] = [
    {
      key: "min_load",
      label: "Bám tải tối thiểu (Tham khảo)",
      panelCount: minScenario.panelCount,
      dcKwp: minScenario.dcKwp,
      inverterKw: minScenario.inverterKw,
      yearlyMwh: minScenario.generationYearlyKwh / 1000,
      selfConsumptionPercent: minScenario.selfConsumptionRatio * 100,
      curtailedOrSurplusMwh: minScenario.annualClippedOrSurplusKwh / 1000,
      capitalCostVnd: minScenario.capitalCostVnd,
      annualBenefitVnd: minScenario.annualTotalBenefitVnd,
      paybackYears: minScenario.paybackPeriodYears,
      discountedPaybackYears: minScenario.discountedPaybackYears,
      isPaybackWithin20Years: minScenario.isPaybackWithin20Years,
      irrPercent: minScenario.irrPercent,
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
      capitalCostVnd: optimal.capitalCostVnd,
      annualBenefitVnd: optimal.annualTotalBenefitVnd,
      paybackYears: optimal.paybackPeriodYears,
      discountedPaybackYears: optimal.discountedPaybackYears,
      isPaybackWithin20Years: optimal.isPaybackWithin20Years,
      irrPercent: optimal.irrPercent,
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
      capitalCostVnd: maxScenario.capitalCostVnd,
      annualBenefitVnd: maxScenario.annualTotalBenefitVnd,
      paybackYears: maxScenario.paybackPeriodYears,
      discountedPaybackYears: maxScenario.discountedPaybackYears,
      isPaybackWithin20Years: maxScenario.isPaybackWithin20Years,
      irrPercent: maxScenario.irrPercent,
      npvVnd: maxScenario.npvVnd
    }
  ];

  const isTransformerOverloaded = module1AvgKw ? module1AvgKw > transformerKva : false;
  const hasEvnFeedinRisk = operationMode === "unlimited" && optimal.dcKwp > daytimeMinLoadKw;
  const lowPfRiskAfterSolar = optimal.dcKwp > daytimeAvgLoadKw * 0.3;
  const hasMinExceedsAvgWarning = daytimeMinLoadKw > daytimeAvgLoadKw;

  return {
    radiationMode,
    provinceId: province.id,
    provinceName: province.name,
    provinceAnnualPvout: province.annualPvout,
    monthlyBreakdown: optimal.monthlyBreakdown,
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
    annualTotalBenefitVnd: optimal.annualTotalBenefitVnd,
    capitalCostVnd: optimal.capitalCostVnd,
    paybackPeriodYears: optimal.paybackPeriodYears,
    discountedPaybackYears: optimal.discountedPaybackYears,
    isPaybackWithin20Years: optimal.isPaybackWithin20Years,
    npvVnd: optimal.npvVnd,
    irrPercent: optimal.irrPercent,
    loadBasisKw: daytimeAvgLoadKw,
    areaLimitKwp,
    mbaLimitDcKwp,
    maxAllowedDcKwp,
    controllingFactor,
    controllingFactorLabel,
    controllingFactorDetail,
    roofLayout,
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
  const radiationMode = safeInputs.radiationMode === "psh_manual" ? "psh_manual" : "pvout_province";
  const province = getProvincePvoutById(safeInputs.provinceId);
  const dailyAcKwh =
    radiationMode === "pvout_province"
      ? solarKwp * (province.annualPvout / 365)
      : solarKwp * (safeInputs.peakSunHours ?? 5.0) * (safeInputs.performanceRatio ?? 0.80);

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
// MODULE 5 — BẢO VỆ, NỐI ĐẤT & AN TOÀN (Tách riêng Solar PV & Nhà Máy)
// ==========================================
export interface Module5Results {
  // (a) Hệ thống Điện Mặt Trời (Solar PV — TCVN 7447-7-712, QCVN 25:2025/BCT, yêu cầu Inverter ≤ 4Ω)
  solarSingleElectrodeResistance: number;
  solarTotalEarthResistance: number;
  solarTargetEarthResistance: number;
  isSolarEarthResistancePassed: boolean;
  isSolarPhysicalBondingPassed: boolean;
  isSolarSystemPassed: boolean;
  solarRecommendationText: string;

  // (b) Hệ thống Điện Nhà Máy (Trạm biến áp, tủ điện, PE/PEN)
  factorySingleElectrodeResistance: number;
  factoryTotalEarthResistance: number;
  factoryTargetEarthResistance: number;
  factoryStandardLabel: string;
  isFactoryEarthResistancePassed: boolean;
  factoryRecommendationText: string;

  // Tổng hợp / tương thích ngược
  singleElectrodeResistance: number;
  totalEarthResistance: number;
  isEarthResistancePassed: boolean;
  safetyChecklistPassedCount: number;
  totalChecklistCount: number;
  recommendationText: string;
}

function calcDwightEarthResistance(rhoRaw: number, lengthRaw: number, diameterRaw: number, countRaw: number) {
  const L = Math.max(0.5, lengthRaw);
  const d = Math.max(0.005, diameterRaw);
  const rho = Math.max(1, rhoRaw);
  const single = (rho / (2 * Math.PI * L)) * (Math.log((4 * L) / d) - 1);
  const n = Math.max(1, countRaw);
  const eta = 0.82;
  const total = Math.max(0.05, single / (n * eta));
  return { single, total };
}

export function calculateModule5(inputs?: Module5State): Module5Results {
  const safeInputs = { ...INITIAL_STATE.module5, ...(inputs || {}) };

  // (a) Hệ thống Điện Mặt Trời (Solar PV — mục tiêu ≤ 4 Ω)
  const solarDwight = calcDwightEarthResistance(
    safeInputs.solarSoilResistivity ?? safeInputs.soilResistivity ?? 100,
    safeInputs.solarElectrodeLength ?? safeInputs.electrodeLength ?? 2.5,
    safeInputs.solarElectrodeDiameter ?? safeInputs.electrodeDiameter ?? 0.016,
    safeInputs.solarElectrodeCount ?? safeInputs.electrodeCount ?? 6
  );
  const solarTargetEarthResistance = Math.min(4.0, Math.max(0.5, safeInputs.solarTargetResistance ?? 4.0));
  const isSolarEarthResistancePassed = solarDwight.total <= solarTargetEarthResistance;
  const solarFrameGrounded = safeInputs.solarFrameGrounded ?? true;
  const solarInverterGrounded = safeInputs.solarInverterGrounded ?? true;
  const solarSpdGrounded = safeInputs.solarSpdGrounded ?? true;
  const isSolarPhysicalBondingPassed = solarFrameGrounded && solarInverterGrounded && solarSpdGrounded;
  const isSolarSystemPassed = isSolarEarthResistancePassed && isSolarPhysicalBondingPassed;

  const solarRecommendationText = isSolarSystemPassed
    ? `Hệ thống Solar PV ĐẠT chuẩn nối đất: R_n = ${solarDwight.total.toFixed(2).replace(".", ",")} Ω (≤ ${solarTargetEarthResistance.toFixed(1).replace(".", ",")} Ω theo TCVN 7447-7-712, QCVN 25:2025/BCT & yêu cầu NSX Inverter).`
    : !isSolarEarthResistancePassed
      ? `KHÔNG ĐẠT nối đất Solar PV: R_n = ${solarDwight.total.toFixed(2).replace(".", ",")} Ω vượt mục tiêu ≤ ${solarTargetEarthResistance.toFixed(1).replace(".", ",")} Ω. Cần bổ sung cọc tiếp địa hoặc hóa chất giảm điện trở đất.`
      : `CHƯA ĐẠT hạng mục liên kết đẳng thế Solar PV: Cần đảm bảo nối đất đầy đủ khung giàn pin, vỏ Inverter và chống sét lan truyền SPD DC/AC.`;

  // (b) Hệ thống Điện Nhà Máy (Trạm biến áp, tủ điện, PE/PEN)
  const factoryDwight = calcDwightEarthResistance(
    safeInputs.soilResistivity ?? 100,
    safeInputs.electrodeLength ?? 2.5,
    safeInputs.electrodeDiameter ?? 0.016,
    safeInputs.electrodeCount ?? 6
  );

  let factoryTargetEarthResistance = safeInputs.targetEarthResistance ?? 4.0;
  let factoryStandardLabel = "Quy chuẩn VN (≤ 4 Ω — QCVN 25:2025/BCT & TCVN 4756)";
  if (safeInputs.earthingClass === "vn_4") {
    factoryTargetEarthResistance = 4.0;
    factoryStandardLabel = "TBA & Tủ điện hạ áp VN (≤ 4 Ω — QCVN 25:2025/BCT)";
  } else if (safeInputs.earthingClass === "vn_1") {
    factoryTargetEarthResistance = 1.0;
    factoryStandardLabel = "Trạm biến áp công suất lớn VN (≤ 1 Ω — QCVN QTĐ)";
  } else if (safeInputs.earthingClass === "vn_10") {
    factoryTargetEarthResistance = 10.0;
    factoryStandardLabel = "Nối đất lặp lại dây PEN lưới hạ áp VN (≤ 10 Ω)";
  } else if (safeInputs.earthingClass === "class_d_100") {
    factoryTargetEarthResistance = 100;
    factoryStandardLabel = "Tùy chọn Nhật Bản Class D (≤ 100 Ω — JIS / JEAC)";
  } else if (safeInputs.earthingClass === "class_d_500") {
    factoryTargetEarthResistance = 500;
    factoryStandardLabel = "Tùy chọn Nhật Bản Class D + ELB ≤ 0,5s (≤ 500 Ω)";
  } else {
    factoryStandardLabel = `Tùy chỉnh mục tiêu (≤ ${factoryTargetEarthResistance} Ω)`;
  }

  const isFactoryEarthResistancePassed = factoryDwight.total <= factoryTargetEarthResistance;
  const factoryRecommendationText = isFactoryEarthResistancePassed
    ? `Hệ thống điện Nhà máy ĐẠT chuẩn: R_n = ${factoryDwight.total.toFixed(2).replace(".", ",")} Ω (≤ ${factoryTargetEarthResistance} Ω theo ${factoryStandardLabel}).`
    : `KHÔNG ĐẠT nối đất Nhà máy: R_n = ${factoryDwight.total.toFixed(2).replace(".", ",")} Ω > ${factoryTargetEarthResistance} Ω. Cần tăng số cọc hoặc giảm điện trở suất đất.`;

  const checklist = safeInputs.safetyChecklist || INITIAL_STATE.module5.safetyChecklist;
  const checklistValues = Object.values(checklist);
  const safetyChecklistPassedCount = checklistValues.filter(Boolean).length;
  const totalChecklistCount = checklistValues.length;

  const isEarthResistancePassed = isSolarSystemPassed && isFactoryEarthResistancePassed;
  const recommendationText = isEarthResistancePassed
    ? `Cả 2 hệ thống nối đất Solar PV (${solarDwight.total.toFixed(2)} Ω) và Nhà máy (${factoryDwight.total.toFixed(2)} Ω) đều ĐẠT chuẩn.`
    : `${!isSolarSystemPassed ? solarRecommendationText : ""} ${!isFactoryEarthResistancePassed ? factoryRecommendationText : ""}`.trim();

  return {
    solarSingleElectrodeResistance: solarDwight.single,
    solarTotalEarthResistance: solarDwight.total,
    solarTargetEarthResistance,
    isSolarEarthResistancePassed,
    isSolarPhysicalBondingPassed,
    isSolarSystemPassed,
    solarRecommendationText,
    factorySingleElectrodeResistance: factoryDwight.single,
    factoryTotalEarthResistance: factoryDwight.total,
    factoryTargetEarthResistance,
    factoryStandardLabel,
    isFactoryEarthResistancePassed,
    factoryRecommendationText,
    singleElectrodeResistance: factoryDwight.single,
    totalEarthResistance: factoryDwight.total,
    isEarthResistancePassed,
    safetyChecklistPassedCount,
    totalChecklistCount,
    recommendationText
  };
}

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
      needsDetunedReactor: safeInputs.thdPercent > 8.0
    };
  }

  const tanphi1 = cosToTan(currentPf);
  const tanphi2 = cosToTan(targetPf);
  
  const rawRequiredKvar = loadKw * (tanphi1 - tanphi2);

  // Voltage correction factor for capacitor: Q_actual = Q_rated * (U / U_rated)^2
  const voltageCorrectionFactor = Math.pow(voltage / capVoltageRating, 2);
  const requiredKvar = rawRequiredKvar / voltageCorrectionFactor;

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
  const needsDetunedReactor = safeInputs.thdPercent > 8.0 || safeInputs.hasDetunedReactor;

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
    needsDetunedReactor
  };
}

// ==========================================
// MODULE 3 — SOLAR ROOFTOP BÁM TẢI & KINH TẾ
// ==========================================
export interface Module3Results {
  recSolarPowerKwp: number;
  inverterPowerKw: number;
  dcKwp: number;
  dcToAcRatio: number;
  generationDailyKwh: number;
  generationYearlyKwh: number;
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

export function calculateModule3(inputs?: Module3State, module1AvgKva?: number, profile?: ProjectProfileState): Module3Results {
  const safeInputs = inputs || INITIAL_STATE.module3;
  const daytimeAvgLoadKw = (safeInputs.useSystemLink && module1AvgKva) ? module1AvgKva : (safeInputs.daytimeAvgLoadKw ?? 350);
  const daytimeMinLoadKw = safeInputs.daytimeMinLoadKw ?? 150;
  const roofAreaSqM = safeInputs.roofAreaSqM ?? 2500;
  const usableRatio = safeInputs.usableRoofRatio ?? 0.75;
  const operationMode = safeInputs.operationMode ?? "zero_export";
  const electricityRateVnd = safeInputs.electricityRateVnd ?? 2200;
  const surplusRateVnd = safeInputs.surplusFeedinRateVnd ?? 844.8;
  const installationCostPerKwpVnd = safeInputs.installationCostPerKwpVnd ?? 13500000;
  const selectedPanelId = safeInputs.selectedPanelId ?? "ja-630-bifacial";
  const psh = safeInputs.peakSunHours ?? 5.0; // hours/day
  const pr = safeInputs.performanceRatio ?? 0.80;

  const panel = SOLAR_PANELS.find(p => p.id === selectedPanelId) || SOLAR_PANELS[0];

  const effectiveArea = roofAreaSqM * usableRatio;
  const areaLimitKwp = (effectiveArea / (panel.area || 2.7)) * ((panel.powerWp || 630) / 1000);

  let loadLimitKwp = daytimeAvgLoadKw * 1.2;
  if (operationMode === "zero_export") {
    loadLimitKwp = daytimeMinLoadKw * 0.95;
  }

  const recSolarPowerKwp = Math.max(5, Math.min(areaLimitKwp, loadLimitKwp));
  const inverterPowerKw = recSolarPowerKwp / (safeInputs.dcAcRatio || 1.15);
  const dcKwp = recSolarPowerKwp;
  const dcToAcRatio = safeInputs.dcAcRatio || 1.15;

  const generationDailyKwh = recSolarPowerKwp * psh;
  const generationYearlyKwh = generationDailyKwh * 365 * pr;

  let selfConsumptionRatio = 0.85;
  if (operationMode === "self_consumption") selfConsumptionRatio = 0.70;
  if (operationMode === "unlimited") selfConsumptionRatio = 0.50;

  const annualSelfConsumedKwh = generationYearlyKwh * selfConsumptionRatio;
  const annualSurplusKwh = generationYearlyKwh * (1 - selfConsumptionRatio);

  const annualElectricitySavedVnd = annualSelfConsumedKwh * electricityRateVnd;
  const annualSurplusRevenueVnd = operationMode !== "zero_export" ? annualSurplusKwh * surplusRateVnd : 0;
  const totalAnnualBenefitVnd = annualElectricitySavedVnd + annualSurplusRevenueVnd;

  const capitalCostVnd = recSolarPowerKwp * installationCostPerKwpVnd;
  const paybackPeriodYears = totalAnnualBenefitVnd > 0 ? (capitalCostVnd / totalAnnualBenefitVnd) : 0;

  let npvVnd = -capitalCostVnd;
  let cumulativeCash = -capitalCostVnd;
  let discountedPaybackYears = paybackPeriodYears;
  let discountRate = 0.08;
  let tariffInflation = 0.02;
  let degradation = 0.005;

  for (let yr = 1; yr <= 20; yr++) {
    const yrGen = generationYearlyKwh * Math.pow(1 - degradation, yr - 1);
    const yrTariff = electricityRateVnd * Math.pow(1 + tariffInflation, yr - 1);
    const yrBenefit = (yrGen * selfConsumptionRatio * yrTariff) + (operationMode !== "zero_export" ? yrGen * (1 - selfConsumptionRatio) * surplusRateVnd : 0);
    const yrNet = yrBenefit - (capitalCostVnd * 0.01);
    const discounted = yrNet / Math.pow(1 + discountRate, yr);
    npvVnd += discounted;
    cumulativeCash += yrNet;
    if (cumulativeCash >= 0 && discountedPaybackYears === paybackPeriodYears) {
      discountedPaybackYears = yr;
    }
  }

  let irrPercent = totalAnnualBenefitVnd > 0 ? (totalAnnualBenefitVnd / capitalCostVnd) * 100 * 0.85 : 12.5;

  const isTransformerOverloaded = module1AvgKva ? module1AvgKva > (profile?.transformerKva || 1000) : false;
  const hasEvnFeedinRisk = operationMode === "unlimited" && recSolarPowerKwp > daytimeMinLoadKw;
  const lowPfRiskAfterSolar = recSolarPowerKwp > daytimeAvgLoadKw * 0.3;

  return {
    recSolarPowerKwp,
    inverterPowerKw,
    dcKwp,
    dcToAcRatio,
    generationDailyKwh,
    generationYearlyKwh,
    annualElectricitySavedVnd,
    annualSurplusRevenueVnd,
    capitalCostVnd,
    paybackPeriodYears,
    discountedPaybackYears,
    npvVnd,
    irrPercent,
    isTransformerOverloaded,
    hasEvnFeedinRisk,
    lowPfRiskAfterSolar,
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

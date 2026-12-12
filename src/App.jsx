import React, { useState, useMemo } from 'react';
import {
  Settings, BarChart2, Activity, FileText, Download,
  Cpu, Battery, CheckCircle2, Zap, PlayCircle, DollarSign, IndianRupee,
  Layers, Sliders, Check, RotateCcw, Sun, Moon, HelpCircle, Share2, Minus, Plus, Wrench
} from 'lucide-react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, ScatterChart, Scatter, ZAxis, ReferenceLine, ReferenceDot
} from 'recharts';

// ============================================================================
// 1. RECONCILED DATASHEET LIBRARY WITH PROVENANCE (Fixes D9, D12, C5)
// ============================================================================
const USD_TO_INR = 93; // update to the current exchange rate
// Formats a USD amount in the chosen currency. usdDigits = decimals for $, inrDigits = decimals for ₹.
const fmtMoney = (usd, currency = 'INR', usdDigits = 0, inrDigits = usdDigits) =>
  currency === 'INR'
    ? '₹' + (usd * USD_TO_INR).toLocaleString('en-IN', { minimumFractionDigits: inrDigits, maximumFractionDigits: inrDigits })
    : '$' + usd.toLocaleString('en-US', { minimumFractionDigits: usdDigits, maximumFractionDigits: usdDigits });

const CELL_LIBRARY = {
  'Samsung 35E': {
    id: 'Samsung 35E',
    fullName: 'Samsung INR18650-35E',
    family: 'NMC',
    format: '18650 Cylindrical',
    capacity: 3.5,          // Ah nominal (3.35 Ah min @ 0.2C)
    voltage: 3.6,           // V nominal
    vMax: 4.2,              // V charge cutoff
    vMin: 2.65,             // V discharge cutoff
    irAcMohm: 35.0,         // <=35 mOhm AC @ 1kHz (Datasheet initial)
    irDcMohm: 48.0,         // mOhm 10s pulse DCIR (used for I^2*R heating in Physics-Corrected mode)
    maxContDischargeA: 8.0, // A continuous (13A peak non-continuous)
    maxChargeA: 2.0,        // A max charge (1.7A standard, ~0.57C max)
    mass: 0.050,            // kg (50.0g max per datasheet)
    diameterMm: 18.55,
    heightMm: 65.25,
    costRetail: 4.50,       // USD single-unit distributor price
    costVolume: 1.55,       // USD OEM volume pack-aligned price (~$123/kWh cell level)
    cycles: 500,            // cycles to 80% SOH @ 1A chg / 3.4A dchg (conservative datasheet basis)
    cyclesLegacy: 800,
    cpJkgK: 910,            // J/(kg*K) specific heat capacity
    provenance: 'Samsung SDI Spec INR18650-35E Rev 1.2 (AC IR <=35mΩ @ 1kHz; Cont. 8A; Max Chg 2.0A; 50g max)'
  },
  'Molicel P42A': {
    id: 'Molicel P42A',
    fullName: 'Molicel INR-21700-P42A',
    family: 'NMC',
    format: '21700 Cylindrical',
    capacity: 4.2,          // Ah typical (4.0 Ah min)
    voltage: 3.6,
    vMax: 4.2,
    vMin: 2.5,
    irAcMohm: 10.0,         // mOhm AC @ 1kHz typical
    irDcMohm: 16.0,         // mOhm DC @ 10A/1s pulse (Datasheet Rev 4.0)
    maxContDischargeA: 45.0,// A continuous
    maxChargeA: 8.4,        // A fast charge (2.0C max)
    mass: 0.070,            // kg (70g max per datasheet)
    diameterMm: 21.55,
    heightMm: 70.15,
    costRetail: 6.00,
    costVolume: 2.15,       // USD OEM volume (~$142/kWh cell level)
    cycles: 500,            // cycles to 80% @ 4.2A chg / 10A dchg
    cyclesLegacy: 600,
    cpJkgK: 920,
    provenance: 'E-One Moli INR-21700-P42A Datasheet Rev 4.0 (AC 10mΩ / DC 16mΩ; Cont. 45A; 70g max; 500 cyc @ 10A)'
  },
  'A123 26650 LFP': {
    id: 'A123 26650 LFP',
    fullName: 'A123 ANR26650M1-B',
    family: 'LFP',
    format: '26650 Cylindrical',
    capacity: 2.5,          // Ah nominal
    voltage: 3.3,
    vMax: 3.6,
    vMin: 2.0,
    irAcMohm: 6.0,          // mOhm AC @ 1kHz typical
    irDcMohm: 10.0,         // mOhm 10s pulse DCIR @ 50% SOC
    maxContDischargeA: 50.0,// A continuous (120A 10s pulse)
    maxChargeA: 10.0,       // A fast charge (4.0C max)
    mass: 0.076,            // kg (76g nominal)
    diameterMm: 25.96,
    heightMm: 65.15,
    costRetail: 7.50,
    costVolume: 1.35,       // USD OEM volume
    cycles: 2500,           // >1000 cycles @ 10C 100% DOD; ~2500+ @ 1C/1C 80% DOD (Sandia Battery Archive ref)
    cyclesLegacy: 3000,
    cpJkgK: 960,
    provenance: 'A123 ANR26650M1-B Datasheet & Sandia Battery Archive LFP dataset (6mΩ AC / 10mΩ DC; Cont. 50A; 76g)'
  },
  'EVE LF50K': {
    id: 'EVE LF50K',
    fullName: 'EVE LF50K Prismatic LFP',
    family: 'LFP',
    format: 'Prismatic Al-Shell',
    capacity: 50.0,         // Ah nominal
    voltage: 3.2,
    vMax: 3.65,
    vMin: 2.5,
    irAcMohm: 0.7,          // <=0.7 mOhm AC @ 1kHz (Datasheet)
    irDcMohm: 1.45,         // mOhm DC pulse resistance
    maxContDischargeA: 100.0,// A continuous (2.0C)
    maxChargeA: 50.0,       // A continuous charge (1.0C)
    mass: 1.395,            // kg (1.395 kg +- 50g per datasheet)
    diameterMm: 36.7,       // thickness mm (Width 148.5mm, Height 128.5mm)
    widthMm: 148.5,
    heightMm: 128.5,
    costRetail: 18.50,      // USD reconciled retail (~€16.99 incl. VAT)
    costVolume: 12.80,      // USD OEM volume (~$80/kWh cell level per BNEF LFP headline)
    cycles: 3500,           // cycles @ 25°C 1C/1C 80% DOD
    cyclesLegacy: 4000,
    cpJkgK: 980,
    provenance: 'EVE Energy LF50K Product Specification Version E (<=0.7mΩ AC; 1395g ±50g; 3500 cycles @ 1C/1C)'
  }
};

// ============================================================================
// 2. SUBSYSTEM COMPONENT MODELS (Fixes D7, D11: Every dropdown changes numbers)
// ============================================================================
const BUSBAR_SPECS = {
  'Nickel Strips (0.15mm)': {
    resMohmPerStage: 2.4,
    ampLimitPerBranch: 8.5,
    massKgPerCell: 0.0025,
    costPerCell: 0.14,
    note: 'Pure Ni 0.15×8mm spot-welded strip (high Joule loss above 8A/branch)'
  },
  'Copper-Nickel Sandwich (0.2mm)': {
    resMohmPerStage: 0.65,
    ampLimitPerBranch: 24.0,
    massKgPerCell: 0.0042,
    costPerCell: 0.38,
    note: 'Clad Cu 0.15mm + Ni 0.05mm (low resistance, AIS-156 fuse-link compatible)'
  },
  'Laser-welded Aluminum': {
    resMohmPerStage: 0.35,
    ampLimitPerBranch: 38.0,
    massKgPerCell: 0.0031,
    costPerCell: 0.55,
    note: '1060-O Al 0.8mm collector sheet with wire-bonded cell fuses'
  },
  'Heavy Copper Busbars (Prismatic)': {
    resMohmPerStage: 0.12,
    ampLimitPerBranch: 120.0,
    massKgPerCell: 0.018,
    costPerCell: 1.15,
    note: 'T2 Tin-plated 2.0mm Cu bar for high-current modules'
  }
};

const COOLING_SPECS = {
  'Passive (Natural Convection)': {
    legacyRth: 3.5,
    hCoeff: 6.5,            // W/(m^2*K) textbook natural convection in enclosed battery bay
    massOverheadKg: 0.35,
    volumeMultiplier: 1.12,
    costUsd: 14.0,
    parasiticW: 0,
    isPcm: false,
    note: 'h = 6.5 W/m²K (textbook natural convection assumption; no moving parts)'
  },
  'Active Air (Forced Fans)': {
    legacyRth: 1.2,
    hCoeff: 32.0,           // W/(m^2*K) forced air ducting across cell holders
    massOverheadKg: 0.85,
    volumeMultiplier: 1.22,
    costUsd: 38.0,
    parasiticW: 9.0,
    isPcm: false,
    note: 'h = 32 W/m²K forced convection duct with brushless IP65 blower (9W parasitic)'
  },
  'Liquid Cooling Plate (Bottom)': {
    legacyRth: 0.4,
    hCoeff: 145.0,          // W/(m^2*K) bottom cold-plate + gap pad interface
    massOverheadKg: 1.65,
    volumeMultiplier: 1.26,
    costUsd: 95.0,
    parasiticW: 18.0,
    isPcm: false,
    note: 'h_eff = 145 W/m²K Al micro-channel cold plate with TIM pad (18W pump/chiller)'
  },
  'Phase Change Material (PCM)': {
    legacyRth: 0.15,
    hCoeff: 18.0,           // W/(m^2*K) sensible conduction + latent heat clamping at 44°C
    pcmMeltTempC: 44.0,
    pcmLatentJPerCell: 1950,// J latent heat buffer per cell interstitial paraffin matrix
    massOverheadKg: 1.15,
    volumeMultiplier: 1.18,
    costUsd: 54.0,
    parasiticW: 0,
    isPcm: true,
    note: 'Paraffin/expanded-graphite matrix (T_melt = 44°C, L_f = 180 kJ/kg latent clamping)'
  }
};

const SPACING_SPECS = {
  '1.5mm Compact Holders': { gapMm: 1.5, areaFactor: 0.82, massPerCellKg: 0.004, costPerCell: 0.08, ais156Pass: false },
  '2mm Cylindrical Holders': { gapMm: 2.0, areaFactor: 1.00, massPerCellKg: 0.006, costPerCell: 0.12, ais156Pass: true },
  '3.5mm AIS-156 Thermal Gap': { gapMm: 3.5, areaFactor: 1.24, massPerCellKg: 0.009, costPerCell: 0.18, ais156Pass: true },
  '5mm High-Airflow Matrix': { gapMm: 5.0, areaFactor: 1.45, massPerCellKg: 0.013, costPerCell: 0.25, ais156Pass: true }
};

const BMS_SPECS = {
  'Standard (Passive Balancing)': {
    ntcCount: 2,
    balanceMa: 50,
    costUsd: 26.0,
    massKg: 0.24,
    dodWindow: 0.85,
    asilRating: 'QM (Basic Hardware OVP/UVP/OTP)',
    hasCanTelemetry: false,
    ais156Compliant: false
  },
  'Advanced (Active Balancing, CAN bus)': {
    ntcCount: 4,
    balanceMa: 250,
    costUsd: 58.0,
    massKg: 0.42,
    dodWindow: 0.88,
    asilRating: 'SIL-2 / AIS-156 Rev 3 Compliant (4 NTC + Hall + CAN)',
    hasCanTelemetry: true,
    ais156Compliant: true
  },
  'Automotive-Grade (ASIL-C, Dual MCU)': {
    ntcCount: 8,
    balanceMa: 1000,
    costUsd: 115.0,
    massKg: 0.78,
    dodWindow: 0.90,
    asilRating: 'ISO 26262 ASIL-C Dual Contactor + Pyro-Fuse (8 NTC)',
    hasCanTelemetry: true,
    ais156Compliant: true
  }
};

// ============================================================================
// 3. APPLICATION REQUIREMENTS & PRESET DESIGNS (Fixes D1, D5, D6, C1, C4)
// ============================================================================
const APPLICATION_PROFILES = {
  'Swappable 48V E-Scooter Module': {
    id: 'Swappable 48V E-Scooter Module',
    roleBadge: 'Primary Deep-Dive Scope (AIS-156 + NITI Aayog Swap Policy)',
    safetyStandard: 'AIS-156 Rev 3',
    specSource: 'AIS-156 Amendment 3 · NITI Aayog Battery Swapping Policy',
    vMinReq: 44.0,
    vMaxReq: 54.0,
    usableEnergyMinWh: 1200,
    maxTemp1CCelsius: 55.0,
    maxMassKg: 13.5,
    maxChargeTimeMin: 95,
    bnefPackCostBandMin: 115,
    bnefPackCostBandMax: 185,
    presets: {
      'Baseline Starting Design': {
        cellChemistry: 'Samsung 35E',
        series: 14,
        parallel: 8,
        busbars: 'Nickel Strips (0.15mm)',
        cooling: 'Passive (Natural Convection)',
        spacing: '2mm Cylindrical Holders',
        bmsTier: 'Standard (Passive Balancing)'
      },
      'Option A (High Energy, Active Cooling)': {
        cellChemistry: 'Molicel P42A',
        series: 14,
        parallel: 9,
        busbars: 'Copper-Nickel Sandwich (0.2mm)',
        cooling: 'Active Air (Forced Fans)',
        spacing: '3.5mm AIS-156 Thermal Gap',
        bmsTier: 'Advanced (Active Balancing, CAN bus)'
      },
      'Option B (High Power, LFP Chemistry)': {
        cellChemistry: 'A123 26650 LFP',
        series: 15,
        parallel: 12,
        busbars: 'Laser-welded Aluminum',
        cooling: 'Phase Change Material (PCM)',
        spacing: '2mm Cylindrical Holders',
        bmsTier: 'Advanced (Active Balancing, CAN bus)'
      }
    }
  },
  '24V ICU Medical Cart Backup': {
    id: '24V ICU Medical Cart Backup',
    roleBadge: 'Platform Reuse Proof #1 (Hospital Indoor Backup)',
    safetyStandard: 'IEC 62133-2',
    specSource: 'IEC 62133-2 · IEC 60601-1 (medical electrical equipment)',
    vMinReq: 22.0,
    vMaxReq: 28.0,
    usableEnergyMinWh: 550,
    maxTemp1CCelsius: 45.0,
    maxMassKg: 7.5,
    maxChargeTimeMin: 75,
    bnefPackCostBandMin: 130,
    bnefPackCostBandMax: 220,
    presets: {
      'Baseline Starting Design': {
        cellChemistry: 'Samsung 35E',
        series: 7,
        parallel: 8,
        busbars: 'Nickel Strips (0.15mm)',
        cooling: 'Passive (Natural Convection)',
        spacing: '2mm Cylindrical Holders',
        bmsTier: 'Standard (Passive Balancing)'
      },
      'Option A (High Energy, Active Cooling)': {
        cellChemistry: 'Molicel P42A',
        series: 7,
        parallel: 7,
        busbars: 'Copper-Nickel Sandwich (0.2mm)',
        cooling: 'Phase Change Material (PCM)',
        spacing: '3.5mm AIS-156 Thermal Gap',
        bmsTier: 'Advanced (Active Balancing, CAN bus)'
      },
      'Option B (High Power, LFP Chemistry)': {
        cellChemistry: 'A123 26650 LFP',
        series: 8,
        parallel: 10,
        busbars: 'Copper-Nickel Sandwich (0.2mm)',
        cooling: 'Passive (Natural Convection)',
        spacing: '3.5mm AIS-156 Thermal Gap',
        bmsTier: 'Automotive-Grade (ASIL-C, Dual MCU)'
      }
    }
  },
  '22.2V Agricultural Drone Pack': {
    id: '22.2V Agricultural Drone Pack',
    roleBadge: 'Platform Reuse Proof #2 (High C-Rate Flight)',
    safetyStandard: 'IEC 62133-2',
    specSource: 'IEC 62133-2 · UN 38.3 (transport testing)',
    vMinReq: 20.0,
    vMaxReq: 25.2,
    usableEnergyMinWh: 350,
    maxTemp1CCelsius: 58.0,
    maxMassKg: 5.0,
    maxChargeTimeMin: 35,
    bnefPackCostBandMin: 140,
    bnefPackCostBandMax: 240,
    presets: {
      'Baseline Starting Design': {
        cellChemistry: 'Samsung 35E',
        series: 6,
        parallel: 7,
        busbars: 'Nickel Strips (0.15mm)',
        cooling: 'Passive (Natural Convection)',
        spacing: '1.5mm Compact Holders',
        bmsTier: 'Standard (Passive Balancing)'
      },
      'Option A (High Energy, Active Cooling)': {
        cellChemistry: 'Molicel P42A',
        series: 6,
        parallel: 6,
        busbars: 'Laser-welded Aluminum',
        cooling: 'Active Air (Forced Fans)',
        spacing: '3.5mm AIS-156 Thermal Gap',
        bmsTier: 'Advanced (Active Balancing, CAN bus)'
      },
      'Option B (High Power, LFP Chemistry)': {
        cellChemistry: 'A123 26650 LFP',
        series: 7,
        parallel: 9,
        busbars: 'Laser-welded Aluminum',
        cooling: 'Active Air (Forced Fans)',
        spacing: '2mm Cylindrical Holders',
        bmsTier: 'Advanced (Active Balancing, CAN bus)'
      }
    }
  },
  '48V Microgrid Rack': {
    id: '48V Microgrid Rack',
    roleBadge: 'Platform Reuse Proof #3 (Stationary Prismatic LFP)',
    safetyStandard: 'IEC 62619',
    specSource: 'IEC 62619 · UL 9540 (stationary energy storage)',
    vMinReq: 46.0,
    vMaxReq: 54.0,
    usableEnergyMinWh: 4000,
    maxTemp1CCelsius: 48.0,
    maxMassKg: 52.0,
    maxChargeTimeMin: 110,
    bnefPackCostBandMin: 85,
    bnefPackCostBandMax: 155,
    presets: {
      'Baseline Starting Design': {
        cellChemistry: 'Samsung 35E',
        series: 14,
        parallel: 26,
        busbars: 'Copper-Nickel Sandwich (0.2mm)',
        cooling: 'Passive (Natural Convection)',
        spacing: '2mm Cylindrical Holders',
        bmsTier: 'Standard (Passive Balancing)'
      },
      'Option A (High Energy, Active Cooling)': {
        cellChemistry: 'EVE LF50K',
        series: 15,
        parallel: 2,
        busbars: 'Heavy Copper Busbars (Prismatic)',
        cooling: 'Active Air (Forced Fans)',
        spacing: '3.5mm AIS-156 Thermal Gap',
        bmsTier: 'Advanced (Active Balancing, CAN bus)'
      },
      'Option B (High Power, LFP Chemistry)': {
        cellChemistry: 'EVE LF50K',
        series: 16,
        parallel: 2,
        busbars: 'Heavy Copper Busbars (Prismatic)',
        cooling: 'Liquid Cooling Plate (Bottom)',
        spacing: '3.5mm AIS-156 Thermal Gap',
        bmsTier: 'Automotive-Grade (ASIL-C, Dual MCU)'
      }
    }
  }
};

// ============================================================================
// 4. PIECEWISE OCV LOOKUP TABLES (Fixes D4: Real NMC vs Flat-Plateau LFP OCV)
// ============================================================================
const OCV_TABLES = {
  NMC: [
    { soc: 0, v: 2.75 }, { soc: 5, v: 3.22 }, { soc: 10, v: 3.42 },
    { soc: 20, v: 3.54 }, { soc: 30, v: 3.61 }, { soc: 40, v: 3.66 },
    { soc: 50, v: 3.72 }, { soc: 60, v: 3.80 }, { soc: 70, v: 3.89 },
    { soc: 80, v: 3.98 }, { soc: 90, v: 4.09 }, { soc: 100, v: 4.20 }
  ],
  LFP: [
    { soc: 0, v: 2.50 }, { soc: 5, v: 2.98 }, { soc: 10, v: 3.18 },
    { soc: 20, v: 3.24 }, { soc: 30, v: 3.27 }, { soc: 40, v: 3.29 },
    { soc: 50, v: 3.30 }, { soc: 60, v: 3.31 }, { soc: 70, v: 3.32 },
    { soc: 80, v: 3.33 }, { soc: 90, v: 3.36 }, { soc: 100, v: 3.60 }
  ]
};

function interpolateCellOcv(family, socPct) {
  const table = OCV_TABLES[family] || OCV_TABLES.NMC;
  const clamped = Math.max(0, Math.min(100, socPct));
  for (let i = 0; i < table.length - 1; i++) {
    const p0 = table[i];
    const p1 = table[i + 1];
    if (clamped >= p0.soc && clamped <= p1.soc) {
      const ratio = (clamped - p0.soc) / (p1.soc - p0.soc || 1);
      return p0.v + ratio * (p1.v - p0.v);
    }
  }
  return table[table.length - 1].v;
}

// ============================================================================
// 5. PURE UNIFIED PHYSICS EVALUATION ENGINE (Fixes D1–D12, C1–C7, H1)
// ============================================================================
function evaluatePack(design, conditions, options = {}) {
  const {
    modelMode = 'physics', // 'physics' | 'legacy'
    costBasis = 'volume',  // 'volume' | 'retail'
    currency = 'INR'       // 'INR' | 'USD' (display only)
  } = options;

  const appProfile = APPLICATION_PROFILES[design.application] || APPLICATION_PROFILES['Swappable 48V E-Scooter Module'];
  const cell = CELL_LIBRARY[design.cellChemistry] || CELL_LIBRARY['Samsung 35E'];
  const busbar = BUSBAR_SPECS[design.busbars] || BUSBAR_SPECS['Nickel Strips (0.15mm)'];
  const cooling = COOLING_SPECS[design.cooling] || COOLING_SPECS['Passive (Natural Convection)'];
  const spacing = SPACING_SPECS[design.spacing] || SPACING_SPECS['2mm Cylindrical Holders'];
  const bms = BMS_SPECS[design.bmsTier] || BMS_SPECS['Standard (Passive Balancing)'];

  const seriesCount = Math.max(1, Number(design.series) || 1);
  const parallelCount = Math.max(1, Number(design.parallel) || 1);
  const totalCells = seriesCount * parallelCount;

  const packVoltage = seriesCount * cell.voltage;
  const packMaxVoltage = seriesCount * cell.vMax;
  const packMinVoltage = seriesCount * Math.max(cell.vMin, conditions.bmsVoltCutoff);
  const packCapacity = parallelCount * cell.capacity;
  const packEnergyWh = packVoltage * packCapacity; // Nominal V * Ah
  const packEnergyKWh = packEnergyWh / 1000;

  // Geometry, Footprint & Surface Area (Fixes D2: Size-scaled thermal area)
  const pitchLengthMm = cell.diameterMm + spacing.gapMm;
  const pitchWidthMm = (cell.widthMm || cell.diameterMm) + spacing.gapMm;
  const lengthMm = Math.round(seriesCount * pitchLengthMm + 30);
  const widthMm = Math.round(parallelCount * pitchWidthMm + 26);
  const heightMm = Math.round(cell.heightMm + 34);
  const packVolumeLiters = ((lengthMm * widthMm * heightMm) / 1e6) * cooling.volumeMultiplier;

  // Effective heat transfer area A<sub>eff</sub> (m^2): external casing + internal ventilated cell surfaces
  const casingAreaM2 = 2 * ((lengthMm * widthMm) + (lengthMm * heightMm) + (widthMm * heightMm)) / 1e6;
  const singleCellLateralAreaM2 = Math.PI * (cell.diameterMm / 1000) * (cell.heightMm / 1000);
  const internalFinFactor = design.cooling === 'Passive (Natural Convection)' ? 0.22 : 0.58;
  const aEffM2 = Math.max(0.06, (casingAreaM2 + totalCells * singleCellLateralAreaM2 * internalFinFactor) * spacing.areaFactor);

  // Mass & Cost Calculations (Fixes D11, D12)
  const cellMassTotal = totalCells * cell.mass;
  const busbarMassKg = totalCells * busbar.massKgPerCell;
  const holderMassKg = totalCells * spacing.massPerCellKg;
  const enclosureShellMassKg = 0.45 + casingAreaM2 * 2.4;

  const totalMassEst = modelMode === 'legacy'
    ? cellMassTotal * 1.35
    : cellMassTotal + busbarMassKg + holderMassKg + enclosureShellMassKg + cooling.massOverheadKg + bms.massKg;

  const unitCellCost = costBasis === 'volume' ? cell.costVolume : cell.costRetail;
  const cellsCostUsd = totalCells * unitCellCost;
  const subsystemCostUsd = (totalCells * (busbar.costPerCell + spacing.costPerCell)) + cooling.costUsd + bms.costUsd + 28.0;

  const totalCostEst = modelMode === 'legacy'
    ? (totalCells * cell.costRetail) + 150
    : cellsCostUsd + subsystemCostUsd;

  const packCostPerKWh = totalCostEst / Math.max(0.05, packEnergyKWh);

  // Electrical Resistance & Load Current (Fixes D7)
  const cellIrMohm = modelMode === 'legacy' ? cell.irAcMohm : cell.irDcMohm;
  const interconnectMohm = modelMode === 'legacy'
    ? conditions.busbarResistance
    : (seriesCount * busbar.resMohmPerStage / Math.max(1, Math.pow(parallelCount, 0.75))) + conditions.busbarResistance;

  const totalResistance = (cellIrMohm / parallelCount) * seriesCount + interconnectMohm; // mOhm
  const I_load = conditions.cRate * packCapacity;
  const cellCurrentA = I_load / parallelCount;
  const qGen = Math.pow(I_load, 2) * (totalResistance / 1000);

  // Reference 1C thermal calculation for REQ-002 (Fixes D6: Requirement evaluated at stated 1C condition)
  const I_1C = 1.0 * packCapacity;
  const qGen1C = Math.pow(I_1C, 2) * (totalResistance / 1000);

  // Thermal Resistance R<sub>th</sub> & Time Constant tau (Fixes D2, D3)
  const rTh = modelMode === 'legacy'
    ? cooling.legacyRth
    : 1.0 / Math.max(0.4, cooling.hCoeff * aEffM2);

  const cThJK = totalMassEst * cell.cpJkgK; // J/K thermal capacitance
  const tauSec = modelMode === 'legacy'
    ? (design.cooling.includes('Liquid') ? 300 : 900)
    : rTh * cThJK;

  // 1-Hour / 1C Discharge Thermal Rise vs Steady-State Infinite Horizon
  const dischargeDuration1CSec = 3600 * bms.dodWindow;
  const rawTransientEndTempActive = conditions.ambientTemp + (qGen * rTh) * (1 - Math.exp(-(3600 / Math.max(0.2, conditions.cRate)) / tauSec));
  const rawSteadyTempActive = conditions.ambientTemp + (qGen * rTh);

  // PCM latent heat clamping around 44°C (Fixes D3)
  const applyPcmClamp = (tempUnclamped, heatW, durationSec) => {
    if (modelMode === 'legacy' || !cooling.isPcm || tempUnclamped <= cooling.pcmMeltTempC) {
      return tempUnclamped;
    }
    const totalLatentPoolJ = totalCells * cooling.pcmLatentJPerCell;
    const excessHeatJ = Math.max(0, (tempUnclamped - cooling.pcmMeltTempC) / rTh) * durationSec;
    const meltFraction = Math.min(1.0, excessHeatJ / Math.max(1, totalLatentPoolJ));
    if (meltFraction < 1.0) {
      return cooling.pcmMeltTempC + meltFraction * 2.2; // Clamped in mushy phase transition zone (44.0 - 46.2°C)
    }
    return cooling.pcmMeltTempC + 2.2 + (tempUnclamped - cooling.pcmMeltTempC) * (1 - totalLatentPoolJ / excessHeatJ);
  };

  const steadyPeakTemp = modelMode === 'legacy'
    ? rawSteadyTempActive
    : applyPcmClamp(rawTransientEndTempActive, qGen, 3600 / Math.max(0.2, conditions.cRate));

  const ambientRef = conditions?.ambientTemp ?? 25;
  const duration1CSec = typeof dischargeDuration1CSec === 'number' ? dischargeDuration1CSec : 3600;
  const tempAtStated1C = modelMode === 'legacy'
    ? ambientRef + (qGen1C * rTh)
    : applyPcmClamp(
        ambientRef + (qGen1C * rTh) * (1 - Math.exp(-duration1CSec / tauSec)),
        qGen1C,
        duration1CSec
      );

  // Usable Energy Calculation (Fixes D4, D5: Rate capability, DoD, cutoff, efficiency)
  const voltageDropAtLoad = I_load * (totalResistance / 1000);
  const dischargeEff = Math.max(0.72, Math.min(0.99, (packVoltage - voltageDropAtLoad) / packVoltage));
  const peukertAt = (c) => Math.max(0.74, Math.min(1.0, 1.0 - Math.max(0, c - 0.5) * (cell.family === 'LFP' ? 0.035 : 0.055)));
  const peukertFactor = peukertAt(conditions.cRate);
  const peukertFactor1C = peukertAt(1.0);
  const effectiveVMin = cell.family === 'LFP' ? Math.max(cell.vMin, 2.65) : cell.vMin;
  const cutoffPenalty = Math.max(0.65, Math.min(1.0, 1.0 - Math.max(0, conditions.bmsVoltCutoff - effectiveVMin) * 0.32));

  const usableEnergyWh = modelMode === 'legacy'
    ? packEnergyWh
    : Math.max(0, (packEnergyWh * bms.dodWindow * dischargeEff * peukertFactor * cutoffPenalty) - (cooling.parasiticW * 0.8));

  const usableEnergyAt1CWh = modelMode === 'legacy'
    ? packEnergyWh
    : Math.max(0, (packEnergyWh * bms.dodWindow * ((packVoltage - I_1C * (totalResistance / 1000)) / packVoltage) * peukertFactor1C * cutoffPenalty) - (cooling.parasiticW * 0.8));

  // Simplified CC-CV Charge Time Metric (Fixes C7)
  // Respects cell datasheet max charge current; 10%->90% (80% ΔSOC) with CC + CV taper factor (1.18x)
  const maxSafeChargeC = cell.maxChargeA / cell.capacity;
  const chargeTimeMinutes = Math.round((0.80 / Math.max(0.15, maxSafeChargeC)) * 60 * 1.18);

  // Cycle Life & Throughput Cost / LCOS (Fixes D8)
  const baseCycles = modelMode === 'legacy' ? cell.cyclesLegacy : cell.cycles;
  const tempAgeingPenalty = Math.max(1.0, 1.0 + Math.max(0, (steadyPeakTemp - 30) / 10) * 0.28);
  const effectiveCycles = modelMode === 'legacy' ? baseCycles : Math.round(baseCycles / tempAgeingPenalty);

  const lifetimeThroughputKWh = Math.max(1, (usableEnergyAt1CWh / 1000) * effectiveCycles * 0.95);
  const capexPerKWhThroughput = totalCostEst / lifetimeThroughputKWh;
  // Full LCOS adds grid charging electricity ($0.09/kWh India commercial tariff / round-trip eff) + 8% maintenance reserve
  const fullLcosPerKWh = (totalCostEst * 1.08) / lifetimeThroughputKWh + (0.09 / 0.90);
  const lcos = modelMode === 'legacy'
    ? totalCostEst / (packEnergyKWh * 0.8 * cell.cyclesLegacy * 0.95)
    : capexPerKWhThroughput;

  // Deterministic Cell Variation & Weakest Cell Analysis (Concept D / I1)
  const cellVariationStats = computeCellVariation(seriesCount, parallelCount, cell, cellCurrentA, steadyPeakTemp, bms);

  // Concept A: Design Contract Engine (Fixes D9, H1)
  const contracts = evaluateDesignContracts({
    design, conditions, appProfile, cell, busbar, cooling, spacing, bms,
    seriesCount, parallelCount, totalCells, packVoltage, usableEnergyAt1CWh,
    cellCurrentA, steadyPeakTemp, tempAtStated1C, packCostPerKWh, chargeTimeMinutes, totalMassEst, currency
  });

  // Transparent, Mathematically Defined 0-100 Normalized Scores for Radar
  const specificEnergyWhKg = usableEnergyAt1CWh / Math.max(0.5, totalMassEst);
  const scores = {
    specificEnergy: Math.round(Math.max(10, Math.min(100, (specificEnergyWhKg / 180) * 100))),
    thermalStability: Math.round(Math.max(10, Math.min(100, 100 - Math.max(0, tempAtStated1C - 25) * 2.2))),
    cRateCapability: Math.round(Math.max(10, Math.min(100, ((cell.maxContDischargeA / cell.capacity) / 12) * 100))),
    lightness: Math.round(Math.max(10, Math.min(100, 100 - ((totalMassEst / (appProfile.maxMassKg * 1.6)) * 80)))),
    costEfficiency: Math.round(Math.max(10, Math.min(100, 100 - ((packCostPerKWh - 70) / 450) * 85))),
    cycleLife: Math.round(Math.max(10, Math.min(100, (effectiveCycles / 3500) * 100)))
  };

  return {
    design, cell, busbar, cooling, spacing, bms, appProfile,
    seriesCount, parallelCount, totalCells,
    packVoltage, packMaxVoltage, packMinVoltage, packCapacity,
    packEnergyWh, packEnergyKWh, usableEnergyWh, usableEnergyAt1CWh,
    lengthMm, widthMm, heightMm, packVolumeLiters, aEffM2,
    cellMassTotal, totalMassEst, cellsCostUsd, subsystemCostUsd, totalCostEst, packCostPerKWh,
    totalResistance, I_load, cellCurrentA, qGen, qGen1C,
    rTh, cThJK, tauSec, steadyPeakTemp, tempAtStated1C,
    chargeTimeMinutes, maxSafeChargeC, effectiveCycles,
    peukertFactor, dischargeEff, cutoffPenalty,
    lcos, capexPerKWhThroughput, fullLcosPerKWh, specificEnergyWhKg,
    cellVariationStats, contracts, scores
  };
}

// ============================================================================
// 6. CELL VARIATION & PARALLEL CURRENT SHARING ENGINE (Concept D / I1)
// ============================================================================
function computeCellVariation(seriesCount, parallelCount, cell, nominalCellCurrentA, steadyPeakTemp, bms) {
  const maxCols = Math.min(seriesCount, 30);
  const maxRows = Math.min(parallelCount, 30);
  const grid = [];
  let maxBranchCurrentA = nominalCellCurrentA;
  let hottestCellTempC = steadyPeakTemp;
  let weakestCellLabel = 'S1-P1';
  let minCapRatio = 1.0;

  for (let c = 0; c < maxCols; c++) {
    const branchR = [];
    for (let r = 0; r < maxRows; r++) {
      const seed = Math.sin((c + 1) * 12.9898 + (r + 1) * 78.233) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const rMultiplier = 1.0 + (frac - 0.5) * 0.08;
      const capMultiplier = 1.0 + ((1 - frac) - 0.5) * 0.05;
      branchR.push({ rMultiplier, capMultiplier });
    }
    const conductanceSum = branchR.reduce((acc, b) => acc + (1 / b.rMultiplier), 0);

    for (let r = 0; r < maxRows; r++) {
      if (!grid[r]) grid[r] = [];
      const b = branchR[r];
      const currentShareRatio = (1 / b.rMultiplier) / (conductanceSum / maxRows);
      const cellAmp = nominalCellCurrentA * currentShareRatio;

      const radialDist = Math.hypot((c - (maxCols - 1) / 2) / Math.max(1, maxCols), (r - (maxRows - 1) / 2) / Math.max(1, maxRows));
      const localDeltaT = (0.5 - radialDist) * 4.2 + (currentShareRatio - 1.0) * 8.5;
      const cellTempC = steadyPeakTemp + localDeltaT;

      if (cellAmp > maxBranchCurrentA) maxBranchCurrentA = cellAmp;
      if (cellTempC > hottestCellTempC) {
        hottestCellTempC = cellTempC;
        weakestCellLabel = `S${c + 1}-P${r + 1}`;
      }
      if (b.capMultiplier < minCapRatio) minCapRatio = b.capMultiplier;

      const gridSlots = maxCols * maxRows;
      const ntcSlots = Math.max(0, Math.min(gridSlots, bms.ntcCount ?? 0));
      const ntcIndices = new Set(
        Array.from({ length: ntcSlots }, (_, k) =>
          Math.min(gridSlots - 1, Math.floor(((k + 0.5) * gridSlots) / ntcSlots))
        )
      );
      const isNtcSensor = ntcIndices.has(c * maxRows + r);
      grid[r][c] = {
        id: `S${c + 1}-P${r + 1}`,
        cellTempC,
        cellAmp,
        irPct: ((b.rMultiplier - 1) * 100).toFixed(1),
        capPct: ((b.capMultiplier - 1) * 100).toFixed(1),
        isNtcSensor
      };
    }
  }

  const balanceRecovery = Math.min(0.02, (bms.balanceMa / 1000) * 0.015);
  const packCapacityDeratePct = Math.max(0.5, (1 - minCapRatio - balanceRecovery) * 100);

  return {
    grid,
    maxBranchCurrentA,
    hottestCellTempC,
    weakestCellLabel,
    packCapacityDeratePct
  };
}

// ============================================================================
// 7. DESIGN CONTRACT ENGINE — DECLARATIVE RULES (Concept A / Fixes D9, H1)
// ============================================================================
function evaluateDesignContracts(ctx) {
  const {
    design, conditions, appProfile, cell, busbar, spacing, bms,
    totalCells, packVoltage, usableEnergyAt1CWh, cellCurrentA,
    steadyPeakTemp, packCostPerKWh, chargeTimeMinutes, totalMassEst, currency
  } = ctx;

  const maxSafeCRate = Math.max(0.2, Math.floor((cell.maxContDischargeA / cell.capacity) * 10) / 10);

  const rules = [
    {
      id: 'CON-CELL-01',
      title: 'Cell Continuous Discharge Current Limit',
      passed: cellCurrentA <= cell.maxContDischargeA,
      severity: 'CRITICAL',
      measured: `${cellCurrentA.toFixed(1)} A/cell`,
      limit: `≤ ${cell.maxContDischargeA.toFixed(1)} A/cell`,
      source: cell.provenance,
      fixHint: `Cell current equals C-rate × cell capacity, so adding parallel cells does not reduce it. Lower the discharge C-rate to ${maxSafeCRate.toFixed(1)}C or less, or choose a higher-rated cell (e.g. Molicel P42A).`,
      fixPatch: { params: { cRate: maxSafeCRate } }
    },
    {
      id: 'CON-BUS-02',
      title: 'Interconnect Busbar Branch Ampacity',
      passed: cellCurrentA <= busbar.ampLimitPerBranch,
      severity: 'WARNING',
      measured: `${cellCurrentA.toFixed(1)} A/branch`,
      limit: `≤ ${busbar.ampLimitPerBranch.toFixed(1)} A (${design.busbars})`,
      source: 'IPC-2152 / Spot-Welded Strip Ampacity Standard',
      fixHint: 'Upgrade Interconnect Busbars from Nickel Strips (0.15mm) to Copper-Nickel Sandwich (0.2mm) or Laser-welded Aluminum.',
      fixPatch: {
        design: {
          busbars: cellCurrentA > 24.0 ? 'Laser-welded Aluminum' : 'Copper-Nickel Sandwich (0.2mm)'
        }
      }
    },
    (() => {
      const app = String(design?.application ?? '');
      const isScooter = /scooter/i.test(app);
      const isMedicalOrDrone = /medical|drone|uav|compact/i.test(app);
      const standard = isScooter
        ? 'AIS-156 Rev 3'
        : isMedicalOrDrone
        ? 'IEC 62133-2'
        : 'IEC 62619';

      return {
        id: 'CON-AIS-03',
        title: isScooter
          ? 'AIS-156 Rev 3 Thermal Propagation & Cell Gap'
          : `${standard} Cell Spacing & Thermal Clearance`,
        passed: isScooter ? (spacing.ais156Pass && bms.ais156Compliant) : true,
        severity: isScooter ? 'CRITICAL' : 'INFO',
        measured: `${spacing.gapMm}mm gap • ${bms.ntcCount} NTC • CAN=${bms.hasCanTelemetry ? 'Yes' : 'No'}`,
        limit: isScooter ? '≥ 2.0mm cell gap + ≥ 4 NTC sensors + CAN BMS' : `${standard} profile baseline`,
        source: isScooter
          ? 'MoRTH / ARAI AIS-156 Amendment 3 (L-Category EV Traction Packs)'
          : appProfile.specSource || standard,
        fixHint: isScooter
          ? 'Select ≥2mm Cylindrical Holders and Advanced (Active Balancing, CAN bus) BMS tier.'
          : 'No AIS-156 traction gap mandate for non-scooter profile.',
        fixPatch: isScooter
          ? {
              design: {
                ...(spacing.ais156Pass ? {} : { spacing: '2mm Cylindrical Holders' }),
                ...(bms.ais156Compliant ? {} : { bmsTier: 'Advanced (Active Balancing, CAN bus)' }),
              },
            }
          : { design: {} },
      };
    })(),
    {
      id: 'CON-THM-04',
      title: 'Active Operating Thermal Ceiling',
      passed: steadyPeakTemp < conditions.bmsTempTrip && steadyPeakTemp <= appProfile.maxTemp1CCelsius + 3,
      severity: 'CRITICAL',
      measured: `${steadyPeakTemp.toFixed(1)} °C (@ ${conditions.cRate}C, ${conditions.ambientTemp}°C amb)`,
      limit: `≤ ${Math.min(conditions.bmsTempTrip, appProfile.maxTemp1CCelsius + 3).toFixed(1)} °C`,
      source: `${cell.fullName} SOA & Application Thermal Spec`,
      fixHint: 'Switch Cooling Arrangement to Active Air, PCM, or Liquid Cooling Plate, or lower discharge C-rate.',
      fixPatch: {
        design: {
          cooling: design.cooling === 'Passive (Natural Convection)' ? 'Active Air (Forced Fans)' : 'Liquid Cooling Plate (Bottom)'
        }
      }
    },
    {
      id: 'CON-CHG-05',
      title: 'Datasheet Fast-Charge Lithium-Plating Guard',
      passed: conditions.ambientTemp >= 0 && conditions.ambientTemp <= 45 && chargeTimeMinutes <= appProfile.maxChargeTimeMin,
      severity: conditions.ambientTemp < 0 ? 'CRITICAL' : 'WARNING',
      measured: `${chargeTimeMinutes} min (Max ${cell.maxChargeA}A/cell @ ${conditions.ambientTemp}°C)`,
      limit: `≤ ${appProfile.maxChargeTimeMin} min & 0–45°C Charge Window`,
      source: `${cell.fullName} Charge Specification`,
      fixHint: conditions.ambientTemp < 0
        ? 'Sub-zero charging causes metallic lithium plating; enable BMS pre-heater or raise ambient ≥ 5°C.'
        : 'Samsung 35E is limited to 0.57C (2A) charge (~100 min); switch to Molicel P42A (2C) or A123 LFP (4C) for fast charging.',
      fixPatch: conditions.ambientTemp < 0
        ? { params: { ambientTemp: 15 } }
        : { design: { cellChemistry: 'Molicel P42A' } }
    },
    {
      id: 'CON-BMS-06',
      title: 'BMS Under-Voltage Cutoff vs Cell Datasheet Floor',
      passed: conditions.bmsVoltCutoff >= cell.vMin,
      severity: 'CRITICAL',
      measured: `${conditions.bmsVoltCutoff.toFixed(2)} V/cell`,
      limit: `≥ ${cell.vMin.toFixed(2)} V/cell (${cell.fullName})`,
      source: cell.provenance,
      fixHint: `Raise BMS Under-Volt slider to at least ${cell.vMin.toFixed(2)}V to prevent copper current-collector dissolution.`,
      fixPatch: { params: { bmsVoltCutoff: cell.vMin } }
    },
    {
      id: 'CON-ECN-07',
      title: 'BNEF 2025 Pack Cost Sanity Band',
      passed: packCostPerKWh >= appProfile.bnefPackCostBandMin * 0.75 && packCostPerKWh <= appProfile.bnefPackCostBandMax * 1.45,
      severity: 'INFO',
      measured: `${fmtMoney(packCostPerKWh, currency)} / kWh`,
      limit: `${fmtMoney(appProfile.bnefPackCostBandMin, currency)}–${fmtMoney(appProfile.bnefPackCostBandMax, currency)}/kWh (BNEF 2W/3W ${fmtMoney(133, currency)}/kWh ref)`,
      source: 'BloombergNEF 2025 Li-Ion Battery Price Survey',
      fixHint: 'Toggle Cost Basis to "Volume OEM" in the top bar to evaluate mass-production pack economics vs single-unit retail.',
      fixPatch: { costBasis: 'volume' }
    }
  ];

  const violations = rules.filter(r => !r.passed);
  const criticalCount = violations.filter(r => r.severity === 'CRITICAL').length;
  const warningCount = violations.filter(r => r.severity === 'WARNING').length;

  return { rules, violations, criticalCount, warningCount, totalCells, packVoltage, usableEnergyAt1CWh, totalMassEst };
}

// ============================================================================
// 8. WMTC MISSION PROFILE DUTY CYCLE GENERATOR (Concept C / I2)
// ============================================================================
function generateWmtcDutyFactor(stepIdx, totalSteps) {
  const phase = (stepIdx / totalSteps) * Math.PI * 6;
  const baseCruise = 0.65;
  const accelBurst = 0.55 * Math.pow(Math.sin(phase), 2) + 0.35 * Math.max(0, Math.sin(phase * 2.3));
  const stopIdling = (stepIdx % 12 === 0) ? 0.12 : 1.0;
  const rawDuty = (baseCruise + accelBurst) * stopIdling;
  const isDecel = Math.cos(phase) < -0.75 && rawDuty < 0.25;
  if (isDecel) return -0.15;
  return Math.max(0.1, rawDuty);
}

const APP_USAGE = {
  'Swappable 48V E-Scooter Module': {
    kind: 'scooter', perDayLabel: 'Daily swap frequency', perDayUnit: 'swaps/day', cycleNoun: 'swap',
    min: 1, max: 4, step: 0.5, def: 2.5,
    hint: '1.0/day = personal commuter · 2.5–4.0/day = commercial delivery fleet',
    whPerKm: 28, petrolInrPerKm: 2.40, stationMarginUsd: 0.28
  },
  '24V ICU Medical Cart Backup': {
    kind: 'icu', perDayLabel: 'Discharge cycles per day', perDayUnit: 'cycles/day', cycleNoun: 'backup cycle',
    min: 0.5, max: 2, step: 0.5, def: 1,
    hint: '0.5/day = occasional outages · 2.0/day = continuous mobile use',
    loadW: 120, stationMarginUsd: 0
  },
  '22.2V Agricultural Drone Pack': {
    kind: 'drone', perDayLabel: 'Flights per day', perDayUnit: 'flights/day', cycleNoun: 'flight',
    min: 2, max: 12, step: 1, def: 6,
    hint: '2–4/day = small farm · 8–12/day = contract spraying',
    avgPowerW: 900, stationMarginUsd: 0
  },
  '48V Microgrid Rack': {
    kind: 'microgrid', perDayLabel: 'Cycles per day', perDayUnit: 'cycles/day', cycleNoun: 'cycle',
    min: 0.5, max: 1.5, step: 0.5, def: 1,
    hint: '1.0/day = daily solar shifting',
    stationMarginUsd: 0
  }
};

function getAppMetrics(application, ev, perDay, money) {
  const u = APP_USAGE[application] || APP_USAGE['Swappable 48V E-Scooter Module'];
  const usableWh = ev.usableEnergyAt1CWh;
  const usableKwh = Math.max(0.1, usableWh / 1000);
  const costPerCycleUsd = usableKwh * ev.fullLcosPerKWh + (u.stationMarginUsd || 0);
  const lifeYears = ev.effectiveCycles / (365 * Math.max(0.5, perDay));
  const common = { u, usableKwh, costPerCycleUsd, lifeYears };

  if (u.kind === 'icu') {
    const hrs = usableWh / u.loadW;
    return { ...common,
      annualUsage: `${Math.round(perDay * 365)} cycles/yr`,
      costPerCycleLabel: 'Cost per backup cycle',
      costPerCycleSub: `${hrs.toFixed(1)} h runtime @ ${u.loadW} W`,
      perf: { label: 'Runtime hrs', value: `${hrs.toFixed(1)} hrs`, sub: `${u.loadW} W avg load` },
      unitCost: { label: 'Energy cost / hour', value: `${money(costPerCycleUsd / Math.max(0.1, hrs), 3, 2)} / hr` },
      card4: { label: 'Backup runtime', value: `${hrs.toFixed(1)} hrs`, tone: 'neutral', sub: `At ${u.loadW} W average cart load` }
    };
  }
  if (u.kind === 'drone') {
    const mins = (usableWh / u.avgPowerW) * 60;
    return { ...common,
      annualUsage: `${Math.round(perDay * 365).toLocaleString()} flights/yr`,
      costPerCycleLabel: 'Cost per flight',
      costPerCycleSub: `${mins.toFixed(0)} min flight @ ${u.avgPowerW} W`,
      perf: { label: 'Flight mins', value: `${mins.toFixed(0)} min`, sub: `${u.avgPowerW} W avg draw` },
      unitCost: { label: 'Energy cost / flight', value: `${money(costPerCycleUsd, 2, 1)} / flight` },
      card4: { label: 'Flight time', value: `${mins.toFixed(0)} min`, tone: 'neutral', sub: `At ${u.avgPowerW} W average draw` }
    };
  }
  if (u.kind === 'microgrid') {
    const dailyKwh = usableKwh * perDay;
    return { ...common,
      annualUsage: `${Math.round(dailyKwh * 365).toLocaleString()} kWh/yr`,
      costPerCycleLabel: 'Cost per cycle',
      costPerCycleSub: `${usableKwh.toFixed(1)} kWh per cycle`,
      perf: { label: 'Daily kWh shifted', value: `${dailyKwh.toFixed(1)} kWh`, sub: `${perDay.toFixed(1)} cycles/day` },
      unitCost: { label: 'LCOE (storage)', value: `${money(ev.fullLcosPerKWh, 3, 2)} / kWh` },
      card4: { label: 'Levelized cost (LCOE)', value: `${money(ev.fullLcosPerKWh, 3, 2)} / kWh`, tone: 'neutral', sub: `${dailyKwh.toFixed(1)} kWh shifted/day` }
    };
  }
  const km = usableWh / u.whPerKm;
  const costPerKmUsd = costPerCycleUsd / Math.max(1, km);
  const petrolUsd = u.petrolInrPerKm / USD_TO_INR;
  const savingsUsd = petrolUsd - costPerKmUsd;
  const annualKm = km * perDay * 365;
  return { ...common,
    annualUsage: `${Math.round(annualKm).toLocaleString()} km/yr`,
    costPerCycleLabel: 'Cost per battery swap',
    costPerCycleSub: `${km.toFixed(0)} km range @ ${u.whPerKm} Wh/km`,
    perf: { label: 'Range / swap', value: `${km.toFixed(0)} km`, sub: `${u.whPerKm} Wh/km` },
    unitCost: { label: 'Energy cost / km', value: `${money(costPerKmUsd, 4, 2)} / km` },
    card4: {
      label: 'Running cost vs petrol', value: `${money(costPerKmUsd, 4, 2)} / km`,
      tone: savingsUsd >= 0 ? 'good' : 'bad',
      sub: savingsUsd >= 0 ? `Saves ${money(savingsUsd * annualKm, 0, 0)}/yr vs ${money(petrolUsd, 3, 2)}/km ICE` : 'Higher than petrol benchmark'
    }
  };
}

// ============================================================================
// MAIN REACT COMPONENT
// ============================================================================
export default function App() {
  const [activeTab, setActiveTab] = useState('workbench');
  const [copySuccess, setCopySuccess] = useState('');
  const [hoveredCell, setHoveredCell] = useState(null);
  const [showWelcomeGuide, setShowWelcomeGuide] = useState(() => {
    try {
      return localStorage.getItem('alchocells_hide_welcome_v1') !== 'true';
    } catch {
      return true;
    }
  });
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const closeWelcomeGuide = () => {
    if (dontShowAgain) {
      try {
        localStorage.setItem('alchocells_hide_welcome_v1', 'true');
      } catch {}
    }
    setShowWelcomeGuide(false);
  };

  // Load shared configuration from URL hash if present (#cfg=...)
  React.useEffect(() => {
    try {
      const hash = window.location.hash;
      if (hash.startsWith('#cfg=')) {
        const decoded = JSON.parse(decodeURIComponent(atob(hash.slice(5))));
        if (decoded.application && APPLICATION_PROFILES[decoded.application]) {
          setApplication(decoded.application);
          if (decoded.designSelection) setDesignSelection(decoded.designSelection);
          if (decoded.slotConfig) {
            setAllAppDesigns(prev => ({
              ...prev,
              [decoded.application]: {
                ...prev[decoded.application],
                [decoded.designSelection || 'Baseline Starting Design']: decoded.slotConfig
              }
            }));
          }
          if (decoded.params) setParams(prev => ({ ...prev, ...decoded.params }));
        }
      }
    } catch (e) {}
  }, []);

  const copyShareLink = () => {
    try {
      const payload = btoa(encodeURIComponent(JSON.stringify({
        application,
        designSelection,
        slotConfig: allAppDesigns[application][designSelection],
        params
      })));
      const shareUrl = `${window.location.origin}${window.location.pathname}#cfg=${payload}`;
      window.history.replaceState(null, '', `#cfg=${payload}`);
      navigator.clipboard?.writeText(shareUrl);
      setCopySuccess('Share link copied');
      setTimeout(() => setCopySuccess(''), 3000);
    } catch (e) {}
  };

  const [showReportModal, setShowReportModal] = useState(false);

  // Light Mode default (Non-AI Warm Drafting Paper palette), Dark Mode supported cleanly
  const [lightMode, setLightMode] = useState(() => {
    try { return localStorage.getItem('theme') !== 'dark'; } catch (e) { return true; }
  });

  React.useEffect(() => {
    document.documentElement.classList.toggle('light', lightMode);
    try { localStorage.setItem('theme', lightMode ? 'light' : 'dark'); } catch (e) {}
  }, [lightMode]);

  // Non-AI instrumentation color palette for Recharts
  const chartPalette = useMemo(() => (
    lightMode
      ? {
          steel: '#2F5D8A',
          copper: '#B8532A',
          pine: '#236B44',
          rust: '#BD3832',
          ochre: '#B37412',
          slate: '#6B7280',
          grid: '#E1DDD3',
          tick: '#5A5E66',
          tooltipBg: '#FFFFFF',
          tooltipBorder: '#C6C0B2',
          tooltipText: '#18191B'
        }
      : {
          steel: '#6B9AC4',
          copper: '#D98245',
          pine: '#5BA37F',
          rust: '#D96B66',
          ochre: '#E5B65E',
          slate: '#8E95A2',
          grid: '#2E323B',
          tick: '#949BA8',
          tooltipBg: '#17191D',
          tooltipBorder: '#404652',
          tooltipText: '#ECECEF'
        }
  ), [lightMode]);

  const [modelMode, setModelMode] = useState('physics'); // 'physics' | 'legacy'
  const [costBasis, setCostBasis] = useState('volume');  // 'volume' | 'retail'
  const [currency, setCurrency] = useState('INR');       // 'INR' | 'USD'
  const [showLegacyInfo, setShowLegacyInfo] = useState(false);
  const [showPassing, setShowPassing] = useState(false);
  const [showWelcome, setShowWelcome] = useState(() => {
    try { return localStorage.getItem('alchocells_welcome_dismissed') !== 'true'; } catch (e) { return true; }
  });
  const dismissWelcome = () => {
    setShowWelcome(false);
    try { localStorage.setItem('alchocells_welcome_dismissed', 'true'); } catch (e) {}
  };
  const contractSectionRef = React.useRef(null);
  const [swapsPerDay, setSwapsPerDay] = useState(2.5);

  const [application, setApplication] = useState('Swappable 48V E-Scooter Module');
  const [designSelection, setDesignSelection] = useState('Baseline Starting Design');
  React.useEffect(() => {
    setSwapsPerDay((APP_USAGE[application] || APP_USAGE['Swappable 48V E-Scooter Module']).def);
    setHoveredCell(null);
  }, [application]);

  const [allAppDesigns, setAllAppDesigns] = useState(() => {
    const initial = {};
    Object.keys(APPLICATION_PROFILES).forEach(appKey => {
      initial[appKey] = JSON.parse(JSON.stringify(APPLICATION_PROFILES[appKey].presets));
    });
    return initial;
  });

  const [params, setParams] = useState({
    cRate: 1.0,
    busbarResistance: 2.5,
    ambientTemp: 30,
    bmsTempTrip: 60,
    bmsVoltCutoff: 2.7,
    simMode: 'constant'
  });

  const [simData, setSimData] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);

  const activeSlotConfig = allAppDesigns[application][designSelection];
  const config = {
    application,
    designSelection,
    ...activeSlotConfig
  };

  const evalOptions = useMemo(() => ({ modelMode, costBasis, currency }), [modelMode, costBasis, currency]);

  const evalBaseline = useMemo(() => evaluatePack(
    { application, designSelection: 'Baseline Starting Design', ...allAppDesigns[application]['Baseline Starting Design'] },
    params,
    evalOptions
  ), [application, allAppDesigns, params, evalOptions]);

  const evalOptionA = useMemo(() => evaluatePack(
    { application, designSelection: 'Option A (High Energy, Active Cooling)', ...allAppDesigns[application]['Option A (High Energy, Active Cooling)'] },
    params,
    evalOptions
  ), [application, allAppDesigns, params, evalOptions]);

  const evalOptionB = useMemo(() => evaluatePack(
    { application, designSelection: 'Option B (High Power, LFP Chemistry)', ...allAppDesigns[application]['Option B (High Power, LFP Chemistry)'] },
    params,
    evalOptions
  ), [application, allAppDesigns, params, evalOptions]);

  const currentEval = useMemo(() => {
    if (designSelection.startsWith('Option A')) return evalOptionA;
    if (designSelection.startsWith('Option B')) return evalOptionB;
    return evalBaseline;
  }, [designSelection, evalBaseline, evalOptionA, evalOptionB]);

  const {
    cell, seriesCount, parallelCount, packVoltage, packCapacity,
    packEnergyWh, usableEnergyAt1CWh,
    totalMassEst, totalCostEst, packCostPerKWh, lcos, fullLcosPerKWh,
    totalResistance, I_load, qGen, rTh, tauSec, steadyPeakTemp, tempAtStated1C,
    chargeTimeMinutes, effectiveCycles, lengthMm, widthMm, heightMm, packVolumeLiters,
    cellVariationStats, contracts, appProfile, totalCells
  } = currentEval;

  const money = (usd, usdDigits = 0, inrDigits = usdDigits) => fmtMoney(usd, currency, usdDigits, inrDigits);
  const isScooter = application.includes('Scooter');
  const appMetrics = getAppMetrics(application, currentEval, swapsPerDay, money);
  const currencySymbol = currency === 'INR' ? '₹' : '$';
  const costChart = (usd) => (currency === 'INR' ? Math.round((usd * USD_TO_INR) / 100) / 10 : Math.round(usd));

  const rankRule = (r) => (r.passed ? 3 : r.severity === 'CRITICAL' ? 0 : r.severity === 'WARNING' ? 1 : 2);
  const failingRules = contracts.rules.filter(r => !r.passed).sort((a, b) => rankRule(a) - rankRule(b));
  const passingRules = contracts.rules.filter(r => r.passed);
  const fixableCount = failingRules.filter(r => r.fixPatch).length;

  const applyRuleFix = (rule) => {
    if (!rule.fixPatch) return;
    if (rule.fixPatch.design) {
      setAllAppDesigns(prev => ({
        ...prev,
        [application]: {
          ...prev[application],
          [designSelection]: {
            ...prev[application][designSelection],
            ...rule.fixPatch.design
          }
        }
      }));
    }
    if (rule.fixPatch.params) {
      setParams(prev => ({ ...prev, ...rule.fixPatch.params }));
    }
    if (rule.fixPatch.costBasis) {
      setCostBasis(rule.fixPatch.costBasis);
    }
  };

  const applyAllFixes = () => {
    const mergedDesign = {};
    const mergedParams = {};
    let nextCostBasis = null;

    failingRules.forEach(rule => {
      if (!rule.fixPatch) return;
      if (rule.fixPatch.design) Object.assign(mergedDesign, rule.fixPatch.design);
      if (rule.fixPatch.params) Object.assign(mergedParams, rule.fixPatch.params);
      if (rule.fixPatch.costBasis) nextCostBasis = rule.fixPatch.costBasis;
    });

    if (Object.keys(mergedDesign).length > 0) {
      setAllAppDesigns(prev => ({
        ...prev,
        [application]: {
          ...prev[application],
          [designSelection]: {
            ...prev[application][designSelection],
            ...mergedDesign
          }
        }
      }));
    }
    if (Object.keys(mergedParams).length > 0) {
      setParams(prev => ({ ...prev, ...mergedParams }));
    }
    if (nextCostBasis) setCostBasis(nextCostBasis);
  };

  const resetActiveSlot = () => {
    const preset = APPLICATION_PROFILES[application]?.presets?.[designSelection];
    if (!preset) return;
    setAllAppDesigns(prev => ({
      ...prev,
      [application]: {
        ...prev[application],
        [designSelection]: { ...preset }
      }
    }));
    setSimData([]);
    setHoveredCell(null);
  };

  const renderRuleRow = (rule) => {
    const badgeClass = rule.passed
      ? 'ui-badge-pass'
      : rule.severity === 'CRITICAL'
      ? 'ui-badge-fail'
      : rule.severity === 'WARNING'
      ? 'ui-badge-warn'
      : 'ui-well';
    const labelText = rule.passed
      ? 'Pass'
      : rule.severity === 'CRITICAL'
      ? 'Action needed'
      : rule.severity === 'WARNING'
      ? 'Warning'
      : 'Advisory';

    return (
      <div
        key={rule.id}
        title={rule.source}
        className={`flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4 px-5 py-3.5 border-t ui-divider text-xs ${
          !rule.passed && rule.severity === 'CRITICAL' ? 'ui-status-fail' : ''
        }`}
      >
        <div className="lg:w-28 shrink-0">
          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}`}>
            {labelText}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{rule.title}</p>
          {!rule.passed && (
            <p className="mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <strong>How to fix:</strong> {rule.fixHint}
            </p>
          )}
        </div>
        <div className="font-mono lg:w-52 shrink-0" style={{ color: 'var(--text-primary)' }}>{rule.measured}</div>
        <div className="font-mono lg:w-60 shrink-0 lg:text-right" style={{ color: 'var(--text-muted)' }}>{rule.limit}</div>
        {!rule.passed && rule.fixPatch && (
          <button
            type="button"
            onClick={() => applyRuleFix(rule)}
            className="ui-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs shrink-0"
          >
            <Check className="w-3.5 h-3.5" /> Apply fix
          </button>
        )}
      </div>
    );
  };

  const liveRadarData = useMemo(() => [
    { subject: 'Specific Energy', Baseline: evalBaseline.scores.specificEnergy, OptionA: evalOptionA.scores.specificEnergy, OptionB: evalOptionB.scores.specificEnergy, fullMark: 100 },
    { subject: 'Thermal Margin', Baseline: evalBaseline.scores.thermalStability, OptionA: evalOptionA.scores.thermalStability, OptionB: evalOptionB.scores.thermalStability, fullMark: 100 },
    { subject: 'C-Rate Power', Baseline: evalBaseline.scores.cRateCapability, OptionA: evalOptionA.scores.cRateCapability, OptionB: evalOptionB.scores.cRateCapability, fullMark: 100 },
    { subject: 'Lightness', Baseline: evalBaseline.scores.lightness, OptionA: evalOptionA.scores.lightness, OptionB: evalOptionB.scores.lightness, fullMark: 100 },
    { subject: 'Cost Efficiency', Baseline: evalBaseline.scores.costEfficiency, OptionA: evalOptionA.scores.costEfficiency, OptionB: evalOptionB.scores.costEfficiency, fullMark: 100 },
    { subject: 'Cycle Life', Baseline: evalBaseline.scores.cycleLife, OptionA: evalOptionA.scores.cycleLife, OptionB: evalOptionB.scores.cycleLife, fullMark: 100 }
  ], [evalBaseline, evalOptionA, evalOptionB]);

  const liveBarData = useMemo(() => [
    {
      name: 'Baseline',
      energy: Math.round(evalBaseline.usableEnergyAt1CWh),
      temp: parseFloat(evalBaseline.tempAtStated1C.toFixed(1)),
      time: evalBaseline.chargeTimeMinutes,
      mass: parseFloat(evalBaseline.totalMassEst.toFixed(1)),
      cost: costChart(evalBaseline.totalCostEst)
    },
    {
      name: 'Option A',
      energy: Math.round(evalOptionA.usableEnergyAt1CWh),
      temp: parseFloat(evalOptionA.tempAtStated1C.toFixed(1)),
      time: evalOptionA.chargeTimeMinutes,
      mass: parseFloat(evalOptionA.totalMassEst.toFixed(1)),
      cost: costChart(evalOptionA.totalCostEst)
    },
    {
      name: 'Option B (LFP)',
      energy: Math.round(evalOptionB.usableEnergyAt1CWh),
      temp: parseFloat(evalOptionB.tempAtStated1C.toFixed(1)),
      time: evalOptionB.chargeTimeMinutes,
      mass: parseFloat(evalOptionB.totalMassEst.toFixed(1)),
      cost: costChart(evalOptionB.totalCostEst)
    }
  ], [evalBaseline, evalOptionA, evalOptionB, currency]);

  const liveCostBreakdown = useMemo(() => {
    const buildRow = (label, ev) => {
      const busbarUsd = ev.totalCells * ev.busbar.costPerCell;
      const holderUsd = ev.totalCells * ev.spacing.costPerCell;
      const coolingUsd = ev.cooling.costUsd;
      const bmsUsd = ev.bms.costUsd;
      const overheadUsd = Math.max(0, ev.totalCostEst - (ev.cellsCostUsd + busbarUsd + holderUsd + coolingUsd + bmsUsd));
      const scale = (usd) => (currency === 'INR' ? Math.round(usd * USD_TO_INR) : Math.round(usd));
      return {
        name: label,
        Cells: scale(ev.cellsCostUsd),
        BusbarsHolders: scale(busbarUsd + holderUsd),
        Cooling: scale(coolingUsd),
        BMS: scale(bmsUsd),
        Enclosure: scale(overheadUsd)
      };
    };
    return [
      buildRow('Baseline', evalBaseline),
      buildRow('Option A', evalOptionA),
      buildRow('Option B (LFP)', evalOptionB)
    ];
  }, [evalBaseline, evalOptionA, evalOptionB, currency]);

  const paretoAnalysis = useMemo(() => {
    const candidates = [];
    const sMid = Math.round((appProfile.vMinReq + appProfile.vMaxReq) / (2 * 3.5));
    const chemistries = Object.keys(CELL_LIBRARY);
    const coolings = Object.keys(COOLING_SPECS);
    const isScooterApp = /scooter/i.test(`${application} ${appProfile?.roleBadge ?? ''}`);
    const spacingCandidates = isScooterApp
      ? ['3.5mm AIS-156 Thermal Gap']
      : ['2mm Cylindrical Holders'];
    const selectedBmsTier =
      params?.bmsTier ||
      appProfile?.bmsTier ||
      'Advanced (Active Balancing, CAN bus)';

    const trialOffsets = [
      { dAmb: -5, dIr: -0.04 },
      { dAmb: -5, dIr: 0.04 },
      { dAmb: 0, dIr: -0.04 },
      { dAmb: 0, dIr: 0.04 },
      { dAmb: 5, dIr: -0.04 },
      { dAmb: 5, dIr: 0.04 }
    ];

    chemistries.forEach(chemKey => {
      const cSpec = CELL_LIBRARY[chemKey];
      const sNom = Math.max(4, Math.round(((appProfile.vMinReq + appProfile.vMaxReq) / 2) / cSpec.voltage));
      const pCandidates = cSpec.capacity >= 25
        ? [1, 2, 3]
        : [4, 5, 6, 7, 8, 9, 10, 11, 12, 14];

      pCandidates.forEach(pVal => {
        coolings.forEach(coolKey => {
          spacingCandidates.forEach(spacingVal => {
            const candDesign = {
              application,
              cellChemistry: chemKey,
              series: sNom,
              parallel: pVal,
              busbars: cSpec.capacity >= 25 ? 'Heavy Copper Busbars (Prismatic)' : 'Copper-Nickel Sandwich (0.2mm)',
              cooling: coolKey,
              spacing: spacingVal,
              bmsTier: selectedBmsTier
            };
            const ev = evaluatePack(candDesign, params, evalOptions);
            const checks = [
              ev.usableEnergyAt1CWh >= appProfile.usableEnergyMinWh,
              ev.tempAtStated1C <= appProfile.maxTemp1CCelsius,
              ev.totalMassEst <= appProfile.maxMassKg,
              ev.chargeTimeMinutes <= appProfile.maxChargeTimeMin,
              ev.contracts.criticalCount === 0
            ];
            const isFeasible = checks.every(Boolean);
            const failCount = checks.filter(ok => !ok).length;

            const breaches = trialOffsets.filter(({ dAmb, dIr }) => {
              const trialEv = evaluatePack(
                candDesign,
                {
                  ...params,
                  ambientTemp: (params.ambientTemp ?? 30) + dAmb,
                  busbarResistance: Math.max(0.1, (params.busbarResistance ?? 2.5) * (1 + dIr))
                },
                evalOptions
              );
              return (
                trialEv.tempAtStated1C > appProfile.maxTemp1CCelsius ||
                trialEv.cellCurrentA > cSpec.maxContDischargeA
              );
            }).length;
            const riskPct = Math.round((breaches / trialOffsets.length) * 100);

            candidates.push({
              ...candDesign,
              designObj: candDesign,
              label: `${sNom}S${pVal}P ${chemKey} (${coolKey.split(' (')[0]})`,
              ev,
              usableWh: Math.round(ev.usableEnergyAt1CWh),
              massKg: parseFloat(ev.totalMassEst.toFixed(2)),
              costUsd: Math.round(ev.totalCostEst),
              tempC: parseFloat(ev.tempAtStated1C.toFixed(1)),
              chargeMin: ev.chargeTimeMinutes,
              riskPct,
              isFeasible,
              failCount,
              isPareto: false
            });
          });
        });
      });
    });

    const feasibleList = candidates.filter(c => c.isFeasible);
    feasibleList.forEach(c => {
      c.isPareto = !feasibleList.some(other =>
        other !== c &&
        other.usableWh >= c.usableWh &&
        other.massKg <= c.massKg &&
        other.costUsd <= c.costUsd &&
        (other.usableWh > c.usableWh || other.massKg < c.massKg || other.costUsd < c.costUsd)
      );
    });

    const paretoFront = feasibleList.filter(c => c.isPareto);
    const kneePick = paretoFront.length > 0
      ? paretoFront.reduce((best, cur) => {
          const curScore = (cur.usableWh / appProfile.usableEnergyMinWh) * 40 - (cur.massKg / appProfile.maxMassKg) * 25 - (cur.riskPct * 0.35);
          const bestScore = (best.usableWh / appProfile.usableEnergyMinWh) * 40 - (best.massKg / appProfile.maxMassKg) * 25 - (best.riskPct * 0.35);
          return curScore > bestScore ? cur : best;
        }, paretoFront[0])
      : null;

    const closest = kneePick ? null : candidates.reduce(
      (b, c) => (c.failCount < b.failCount || (c.failCount === b.failCount && c.usableWh > b.usableWh)) ? c : b,
      candidates[0]
    );

    return { candidates, paretoFront, kneePick, closest, sMid };
  }, [application, appProfile, params, evalOptions]);

  const sensitivityTornado = useMemo(() => {
    const baseTemp = currentEval.steadyPeakTemp;
    const evalDelta = (modDesign, modParams) => {
      const ev = evaluatePack({ ...config, ...modDesign }, { ...params, ...modParams }, evalOptions);
      return parseFloat((ev.steadyPeakTemp - baseTemp).toFixed(1));
    };
    return [
      {
        factor: 'Discharge C-Rate (+0.5C vs -0.5C)',
        highSwing: evalDelta({}, { cRate: Math.min(5, params.cRate + 0.5) }),
        lowSwing: evalDelta({}, { cRate: Math.max(0.2, params.cRate - 0.5) })
      },
      {
        factor: 'Cooling Mode (Passive vs Liquid)',
        highSwing: evalDelta({ cooling: 'Passive (Natural Convection)' }, {}),
        lowSwing: evalDelta({ cooling: 'Liquid Cooling Plate (Bottom)' }, {})
      },
      {
        factor: 'Ambient Temp (+10°C vs -10°C)',
        highSwing: evalDelta({}, { ambientTemp: params.ambientTemp + 10 }),
        lowSwing: evalDelta({}, { ambientTemp: params.ambientTemp - 10 })
      },
      {
        factor: 'Parallel Count (-2P vs +2P)',
        highSwing: evalDelta({ parallel: Math.max(1, parallelCount - 2) }, {}),
        lowSwing: evalDelta({ parallel: parallelCount + 2 }, {})
      },
      {
        factor: 'Busbar Grade (Ni Strip vs Cu Sandwich)',
        highSwing: evalDelta({ busbars: 'Nickel Strips (0.15mm)' }, {}),
        lowSwing: evalDelta({ busbars: 'Copper-Nickel Sandwich (0.2mm)' }, {})
      }
    ];
  }, [config, params, currentEval.steadyPeakTemp, parallelCount, evalOptions]);

  const handleConfigChange = (e) => {
    const { name, value } = e.target;
    if (name === 'application') {
      const isScooter = /scooter/i.test(value);
      setApplication(value);
      setAllAppDesigns(prev => {
        const appSlots = prev[value];
        if (!appSlots) return prev;
        const updatedSlots = Object.fromEntries(
          Object.entries(appSlots).map(([slotKey, slotCfg]) => [
            slotKey,
            {
              ...slotCfg,
              spacing: isScooter
                ? '3.5mm AIS-156 Thermal Gap'
                : /ais-156/i.test(slotCfg.spacing)
                ? '2mm Cylindrical Holders'
                : slotCfg.spacing,
            },
          ])
        );
        return { ...prev, [value]: updatedSlots };
      });
      setSimData([]);
      return;
    }
    if (name === 'designSelection') {
      setDesignSelection(value);
      setSimData([]);
      return;
    }
    const parsedVal = (name === 'series' || name === 'parallel')
      ? Math.max(1, Math.min(100, parseInt(value, 10) || 1))
      : value;

    setAllAppDesigns(prev => ({
      ...prev,
      [application]: {
        ...prev[application],
        [designSelection]: {
          ...prev[application][designSelection],
          [name]: parsedVal
        }
      }
    }));
    setSimData([]);
  };

  const stepTopology = (field, delta) => {
    const nextVal = Math.max(1, Math.min(100, (Number(config[field]) || 1) + delta));
    handleConfigChange({ target: { name: field, value: String(nextVal) } });
  };

  const handleParamChange = (e) => {
    const { name, value } = e.target;
    if (name === 'simMode') {
      setParams(prev => ({ ...prev, simMode: value }));
      return;
    }
    const numVal = parseFloat(value);
    const safeVal = Number.isNaN(numVal) ? 0 : numVal;
    setParams(prev => ({ ...prev, [name]: safeVal }));
  };

  const loadKneeIntoOptionA = () => {
    if (!paretoAnalysis.kneePick) return;
    const d = paretoAnalysis.kneePick.designObj;
    setAllAppDesigns(prev => ({
      ...prev,
      [application]: {
        ...prev[application],
        'Option A (High Energy, Active Cooling)': {
          cellChemistry: d.cellChemistry,
          series: d.series,
          parallel: d.parallel,
          busbars: d.busbars,
          cooling: d.cooling,
          spacing: d.spacing,
          bmsTier: d.bmsTier
        }
      }
    }));
    setDesignSelection('Option A (High Energy, Active Cooling)');
  };

  const buildStructuredReportText = () => {
    return `AlchoCells: Simulate First. Build Next.
=====================================================================
1. SCOPE & TARGET APPLICATION
   Application:        ${config.application} (${appProfile.roleBadge})
   Active Design Slot: ${config.designSelection}
   Physics Engine:     ${modelMode === 'physics' ? 'Physics-Corrected (Size-scaled R<sub>th</sub>, tau=R<sub>th</sub>*C<sub>th</sub>, OCV Table, DCIR)' : 'Legacy Simplified'}
   Cost Basis:         ${costBasis === 'volume' ? `OEM Volume Pricing (BNEF ${money(133)}/kWh 2W/3W benchmark aligned)` : 'Single-Unit Distributor Retail'}

2. ACTIVE CONFIGURATION (${seriesCount}S ${parallelCount}P — ${totalCells} Cells)
   Cell Chemistry:     ${cell.fullName} (${cell.provenance})
   Interconnects:      ${config.busbars}
   Cooling System:     ${config.cooling} (${currentEval.cooling.note})
   Cell Spacing:       ${config.spacing} (${currentEval.spacing.gapMm}mm gap)
   BMS Architecture:   ${config.bmsTier} (${currentEval.bms.asilRating})

3. SIMULATED PERFORMANCE INDICATORS
   Nominal Voltage:    ${packVoltage.toFixed(1)} V (Window: ${appProfile.vMinReq}–${appProfile.vMaxReq} V)
   Nominal / Usable:   ${packEnergyWh.toFixed(0)} Wh gross | ${usableEnergyAt1CWh.toFixed(0)} Wh usable @ 1C (${(currentEval.bms.dodWindow * 100).toFixed(0)}% DoD)
   Mass & Volume:      ${totalMassEst.toFixed(2)} kg | ${packVolumeLiters.toFixed(2)} L (${lengthMm}×${widthMm}×${heightMm} mm)
   Thermal @ 1C:       ${tempAtStated1C.toFixed(1)} °C (R<sub>th</sub> = ${rTh.toFixed(3)} K/W, tau = ${Math.round(tauSec)} s, Q_1C = ${currentEval.qGen1C.toFixed(1)} W)
   Fast-Charge Time:   ${chargeTimeMinutes} mins (10–90% CC-CV @ max ${cell.maxChargeA}A/cell)
   Pack BOM Cost:      ${money(totalCostEst)} (${money(packCostPerKWh)}/kWh) | CapEx Throughput: ${money(lcos, 3, 2)}/kWh | Full LCOS: ${money(fullLcosPerKWh, 3, 2)}/kWh

4. SIDE-BY-SIDE COMPARISON SUMMARY (AT STATED 1C REFERENCE)
   - Baseline: ${evalBaseline.seriesCount}S${evalBaseline.parallelCount}P ${evalBaseline.design.cellChemistry} | ${Math.round(evalBaseline.usableEnergyAt1CWh)} Wh | ${evalBaseline.tempAtStated1C.toFixed(1)}°C | ${evalBaseline.chargeTimeMinutes} min | ${evalBaseline.totalMassEst.toFixed(1)} kg | ${money(evalBaseline.totalCostEst)}
   - Option A: ${evalOptionA.seriesCount}S${evalOptionA.parallelCount}P ${evalOptionA.design.cellChemistry} | ${Math.round(evalOptionA.usableEnergyAt1CWh)} Wh | ${evalOptionA.tempAtStated1C.toFixed(1)}°C | ${evalOptionA.chargeTimeMinutes} min | ${evalOptionA.totalMassEst.toFixed(1)} kg | ${money(evalOptionA.totalCostEst)}
   - Option B: ${evalOptionB.seriesCount}S${evalOptionB.parallelCount}P ${evalOptionB.design.cellChemistry} | ${Math.round(evalOptionB.usableEnergyAt1CWh)} Wh | ${evalOptionB.tempAtStated1C.toFixed(1)}°C | ${evalOptionB.chargeTimeMinutes} min | ${evalOptionB.totalMassEst.toFixed(1)} kg | ${money(evalOptionB.totalCostEst)}

5. DESIGN CONTRACT AUDIT & STATED LIMITATIONS
   Contract Status:    ${contracts.criticalCount} Critical Violation(s), ${contracts.warningCount} Warning(s)
   Stated Limitations: Lumped-capacitance thermal model (Bi < 0.1 assumption); convection coefficients h are textbook engineering estimates; does not replace physical AIS-156 thermal propagation nail-penetration testing.
   Recommended Next Step: Construct a safe 4S2P (<16.8V) low-voltage bench sub-module with a 15A blade fuse, 4x NTC thermistors, and fireproof containment to empirically calibrate R<sub>th</sub> and tau.`;
  };

  const exportSummary = () => {
    try {
      const sanitize = (str) =>
        String(str ?? '')
          .replace(/₹/g, 'INR ')
          .replace(/≤/g, '<=')
          .replace(/≥/g, '>=')
          .replace(/×/g, 'x')
          .replace(/—|–/g, '-')
          .replace(/•|·/g, '|')
          .replace(/\\/g, '\\\\')
          .replace(/\(/g, '\\(')
          .replace(/\)/g, '\\)')
          .replace(/°/g, '\\260')
          .replace(/[^\x20-\x7E\\]/g, (ch) => (ch === '\\' ? '\\' : ''));

      const wrapText = (str, maxChars) => {
        const clean = String(str ?? '');
        if (clean.length <= maxChars) return [clean];
        const words = clean.split(' ');
        const out = [];
        let cur = '';
        words.forEach((w) => {
          if ((cur + (cur ? ' ' : '') + w).length <= maxChars) {
            cur += (cur ? ' ' : '') + w;
          } else {
            if (cur) out.push(cur);
            cur = w;
          }
        });
        if (cur) out.push(cur);
        return out;
      };

      const ev = currentEval || {};
      const ops = [];
      const L = 44;
      const R = 551;

      const line = (x1, y1, x2, y2, lw = 0.6, gray = '0.15') => {
        ops.push(`${lw} w ${gray} G ${x1} ${y1} m ${x2} ${y2} l S`);
      };
      const text = (str, x, y, size = 9.5, font = '/F3', rgb = '0.08 0.08 0.10') => {
        ops.push(`${rgb} rg BT ${font} ${size} Tf ${x} ${y} Td (${sanitize(str)}) Tj ET`);
      };

      ops.push('1.4 w 1 J 1 j 0.72 0.32 0.16 RG 44 794 m 50 794 l 54 804 l 59 783 l 63 798 l 69 794 l S');
      text('AlchoCells', 76, 790, 16, '/F2', '0.06 0.08 0.12');
      text('BATTERY PACK ENGINEERING SPECIFICATION & VERIFICATION REPORT', 76, 777, 8, '/F2', '0.35 0.40 0.46');

      const docCode = `DOC ID: AC-${seriesCount}S${parallelCount}P-${new Date().getFullYear()}`;
      const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      text(docCode, 425, 797, 8, '/F5', '0.15 0.18 0.22');
      text(`DATE:   ${dateStr}`, 425, 787, 8, '/F5', '0.25 0.28 0.32');
      text(`SOLVER: ${modelMode === 'physics' ? 'PHYSICS-REV2' : 'LEGACY'}`, 425, 777, 8, '/F5', '0.25 0.28 0.32');

      line(L, 768, R, 768, 1.4, '0.08');
      line(L, 765, R, 765, 0.4, '0.35');

      let y = 747;
      text(
        `Technical Dossier: ${seriesCount}S${parallelCount}P ${cell?.fullName || config.cellChemistry} Pack Architecture`,
        L,
        y,
        12.5,
        '/F4',
        '0.05 0.05 0.08'
      );
      y -= 14;
      text(
        `Target Application: ${config.application}   |   Cost Basis: ${costBasis.toUpperCase()} (${currency})   |   Ambient: ${params.ambientTemp}°C`,
        L,
        y,
        8.8,
        '/F3',
        '0.28 0.32 0.38'
      );

      y -= 24;
      text('I. EXECUTIVE PERFORMANCE & PHYSICAL PARAMETERS', L, y, 9.5, '/F2', '0.06 0.08 0.12');
      y -= 5;
      line(L, y, R, y, 1.0, '0.10');

      const tempLimit = Math.min(params.bmsTempTrip, (appProfile?.maxTemp1CCelsius ?? 55) + 3);
      const perfRows = [
        ['Nominal Bus Voltage', `${Number(packVoltage || 0).toFixed(1)} V`, 'Rated Pack Capacity', `${Number(packCapacity || 0).toFixed(1)} Ah (${totalCells} cells)`],
        ['Usable Energy (1C)', `${Math.round(usableEnergyAt1CWh || 0).toLocaleString()} Wh (Target >= ${appProfile?.usableEnergyMinWh ?? '-'} Wh)`, 'Peak Cell Temp (1C)', `${Number(tempAtStated1C || 0).toFixed(1)}°C (Limit <= ${tempLimit}°C)`],
        ['Total Pack Mass', `${Number(totalMassEst || 0).toFixed(2)} kg (Limit <= ${appProfile?.maxMassKg ?? '-'} kg)`, 'Envelope & Volume', `${lengthMm} x ${widthMm} x ${heightMm} mm (${Number(packVolumeLiters || 0).toFixed(1)} L)`],
        ['CC-CV Charge (10-90%)', `${chargeTimeMinutes} min (Limit <= ${appProfile?.maxChargeTimeMin ?? '-'} min)`, 'Cycle Life (80% SOH)', `${Number(effectiveCycles || 0).toLocaleString()} cycles`],
        ['Estimated BOM Cost', `${money(totalCostEst)} (${money(packCostPerKWh)}/kWh)`, 'Levelized Cost (LCOS)', `${money(fullLcosPerKWh, 2)} / kWh`]
      ];

      perfRows.forEach((row, idx) => {
        y -= 17;
        text(row[0], L + 2, y, 8.8, '/F4', '0.15 0.18 0.22');
        text(row[1], L + 112, y, 8.8, '/F3', '0.08 0.08 0.10');
        text(row[2], L + 275, y, 8.8, '/F4', '0.15 0.18 0.22');
        text(row[3], L + 382, y, 8.8, '/F3', '0.08 0.08 0.10');
        if (idx < perfRows.length - 1) line(L, y - 5, R, y - 5, 0.25, '0.82');
      });
      y -= 6;
      line(L, y, R, y, 1.0, '0.10');

      y -= 22;
      text('II. SUBSYSTEM BILL OF MATERIALS & ARCHITECTURE', L, y, 9.5, '/F2', '0.06 0.08 0.12');
      y -= 5;
      line(L, y, R, y, 1.0, '0.10');

      const rIntVal = cell?.irDcMohm ?? cell?.irAcMohm ?? ev?.cell?.irDcMohm ?? ev?.cell?.irAcMohm ?? '';
      const bomRows = [
        ['Cell Chemistry', `${cell?.fullName || config.cellChemistry}  -  ${cell?.voltage ?? ''} V nominal, ${cell?.capacity ?? ''} Ah${rIntVal ? `, ${rIntVal} mOhm DCIR` : ''}`],
        ['Interconnect Busbars', `${config.busbars}${ev.busbar?.ampLimitPerBranch ? `  (Continuous branch rating: ${ev.busbar.ampLimitPerBranch} A)` : ''}`],
        ['Thermal Management', `${config.cooling}${ev.rTh ? `  (R<sub>th</sub> = ${Number(ev.rTh).toFixed(2)} K/W, thermal time constant tau = ${Math.round(ev.tauSec || 0)} s)` : ''}`],
        ['Cell Spacing & Housing', `${config.spacing}${ev.spacing?.gapMm != null ? `  (${ev.spacing.gapMm} mm inter-cell propagation gap)` : ''}`],
        ['BMS Protection Tier', `${config.bmsTier}  (UV cutoff: ${params.bmsVoltCutoff} V/cell, OT trip: ${params.bmsTempTrip}°C)`]
      ];

      bomRows.forEach((row, idx) => {
        y -= 16;
        text(row[0], L + 2, y, 8.8, '/F4', '0.15 0.18 0.22');
        text(row[1], L + 125, y, 8.8, '/F3', '0.08 0.08 0.10');
        if (idx < bomRows.length - 1) line(L, y - 4.5, R, y - 4.5, 0.25, '0.82');
      });
      y -= 6;
      line(L, y, R, y, 1.0, '0.10');

      y -= 22;
      text('III. COMPARATIVE DESIGN TRADE-OFF MATRIX', L, y, 9.5, '/F2', '0.06 0.08 0.12');
      y -= 5;
      line(L, y, R, y, 1.0, '0.10');

      y -= 14;
      const cols = [
        { label: 'Variant', x: L + 2 },
        { label: 'Topology & Cell', x: L + 64 },
        { label: 'Energy', x: L + 218 },
        { label: 'Temp (1C)', x: L + 272 },
        { label: 'Mass', x: L + 328 },
        { label: 'Charge', x: L + 375 },
        { label: 'Cycles', x: L + 422 },
        { label: 'BOM Cost', x: L + 465 }
      ];
      cols.forEach((c) => text(c.label, c.x, y, 8.3, '/F2', '0.12 0.15 0.20'));
      y -= 5;
      line(L, y, R, y, 0.5, '0.25');

      [
        { tag: 'Baseline', item: evalBaseline },
        { tag: 'Option A', item: evalOptionA },
        { tag: 'Option B', item: evalOptionB }
      ].forEach(({ tag, item }, idx) => {
        if (!item) return;
        y -= 16;
        text(tag, L + 2, y, 8.6, '/F4', '0.10 0.12 0.16');
        text(`${item.seriesCount}S${item.parallelCount}P ${item.design?.cellChemistry || ''}`, L + 64, y, 8.6, '/F3', '0.10 0.12 0.16');
        text(`${Math.round(item.usableEnergyAt1CWh || 0)} Wh`, L + 218, y, 8.6, '/F3', '0.10 0.12 0.16');
        text(`${Number(item.tempAtStated1C || 0).toFixed(1)}°C`, L + 272, y, 8.6, '/F3', '0.10 0.12 0.16');
        text(`${Number(item.totalMassEst || 0).toFixed(2)} kg`, L + 328, y, 8.6, '/F3', '0.10 0.12 0.16');
        text(`${item.chargeTimeMinutes} min`, L + 375, y, 8.6, '/F3', '0.10 0.12 0.16');
        text(`${item.effectiveCycles}`, L + 422, y, 8.6, '/F3', '0.10 0.12 0.16');
        text(`${money(item.totalCostEst)}`, L + 465, y, 8.6, '/F4', '0.08 0.10 0.14');
        if (idx < 2) line(L, y - 4.5, R, y - 4.5, 0.25, '0.85');
      });
      y -= 6;
      line(L, y, R, y, 1.0, '0.10');

      const rules = contracts?.rules || [];
      const violations = contracts?.violations || [];
      const passCount = rules.length - violations.length;
      y -= 22;
      text(`IV. DESIGN CONTRACT & AIS-156 COMPLIANCE VERIFICATION (${passCount}/${rules.length} SATISFIED)`, L, y, 9.5, '/F2', '0.06 0.08 0.12');
      y -= 5;
      line(L, y, R, y, 1.0, '0.10');

      rules.forEach((r, idx) => {
        if (y < 68) return;
        const isPass = !!r.passed;
        const isCrit = !isPass && String(r.severity).toUpperCase() === 'CRITICAL';
        const statusCode = isPass ? '[PASS]' : isCrit ? '[CRIT]' : '[WARN]';
        const statusRgb = isPass ? '0.06 0.42 0.22' : isCrit ? '0.68 0.10 0.10' : '0.65 0.34 0.04';

        const detailText = `${r.title}: ${r.measured}  |  Spec: ${r.limit}`;
        const wrapped = wrapText(detailText, 88);

        wrapped.forEach((lineStr, lIdx) => {
          y -= lIdx === 0 ? 15 : 11;
          if (lIdx === 0) {
            text(statusCode, L + 2, y, 8.0, '/F5', statusRgb);
          }
          text(lineStr, L + 44, y, 8.4, lIdx === 0 && !isPass ? '/F4' : '/F3', '0.10 0.12 0.16');
        });
        if (idx < rules.length - 1) line(L, y - 4, R, y - 4, 0.25, '0.86');
      });
      y -= 5;
      line(L, y, R, y, 1.0, '0.10');

      line(L, 42, R, 42, 0.5, '0.45');
      text('AlchoCells Engineering Workbench  -  Automated Physics & Compliance Verification Sheet', L, 30, 7.8, '/F3', '0.35 0.38 0.42');
      text('Sheet 1 of 1', R - 42, 30, 7.8, '/F4', '0.25 0.28 0.32');

      const stream = ops.join('\n');
      const objects = [
        '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
        '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
        '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R /F4 8 0 R /F5 9 0 R >> >> >> endobj',
        `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
        '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj',
        '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> endobj',
        '7 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >> endobj',
        '8 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >> endobj',
        '9 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >> endobj'
      ];

      let pdf = '%PDF-1.4\n';
      const offsets = [0];
      objects.forEach((obj) => {
        offsets.push(pdf.length);
        pdf += obj + '\n';
      });
      const xrefStart = pdf.length;
      pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
      offsets.slice(1).forEach((off) => {
        pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
      });
      pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AlchoCells_${seriesCount}S${parallelCount}P_${config.cellChemistry.replace(/\s+/g, '_')}_SpecSheet.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setCopySuccess('PDF downloaded');
      setTimeout(() => setCopySuccess(''), 3000);
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('PDF export error: ' + err.message);
    }
  };

  // ============================================================================
  // 9. TRANSIENT SIMULATION ENGINE (Fixes D3, D4, D10 + Concept C WMTC & Charge)
  // ============================================================================
  const runSimulation = (overrideVal = null, overrideName = null) => {
    setIsSimulating(true);

    const currentParams = { ...params };
    if (overrideName) currentParams[overrideName] = overrideVal;

    const activeEval = evaluatePack(config, currentParams, evalOptions);
    const data = [];
    const cRateActive = Math.max(0.1, currentParams.cRate || 0.1);
    const R_tot_ohms = activeEval.totalResistance / 1000;
    const R<sub>th</sub> = activeEval.rTh;
    const tau = activeEval.tauSec;
    const mode = currentParams.simMode || 'constant';

    const maxSimMinutes = 150;
    const totalTimeSec = mode === 'charge'
      ? (activeEval.chargeTimeMinutes * 60)
      : (maxSimMinutes * 60);

    const steps = 60;
    const dt = totalTimeSec / steps;
    const V_min_pack = activeEval.seriesCount * currentParams.bmsVoltCutoff;
    const V_max_pack = activeEval.seriesCount * activeEval.cell.vMax;

    let currentSoc = mode === 'charge' ? 10.0 : 100.0;
    let currentTemp = currentParams.ambientTemp;
    let remainingLatentJ = activeEval.cooling.isPcm
      ? activeEval.totalCells * activeEval.cooling.pcmLatentJPerCell
      : 0;

    for (let i = 0; i <= steps; i++) {
      const t = i * dt;
      const dutyMult = mode === 'wmtc' ? generateWmtcDutyFactor(i, steps) : 1.0;

      let I_step = cRateActive * activeEval.packCapacity * dutyMult;
      if (mode === 'charge') {
        const taper = currentSoc > 80 ? Math.max(0.15, (100 - currentSoc) / 20) : 1.0;
        I_step = activeEval.maxSafeChargeC * activeEval.packCapacity * taper;
      }

      const Q_step = Math.pow(I_step, 2) * R_tot_ohms;
      const heatLossW = (currentTemp - currentParams.ambientTemp) / R<sub>th</sub>;
      const netHeatJ = (Q_step - heatLossW) * dt;
      let nextTemp = currentTemp + (netHeatJ / activeEval.cThJK);

      if (
        modelMode !== 'legacy' &&
        activeEval.cooling.isPcm &&
        remainingLatentJ > 0 &&
        nextTemp > activeEval.cooling.pcmMeltTempC
      ) {
        const excessHeatJ = Math.max(0, (nextTemp - activeEval.cooling.pcmMeltTempC) * activeEval.cThJK);
        const absorbedJ = Math.min(remainingLatentJ, excessHeatJ);
        remainingLatentJ -= absorbedJ;
        nextTemp = Math.max(activeEval.cooling.pcmMeltTempC, nextTemp - (absorbedJ / activeEval.cThJK));
      }

      currentTemp = modelMode === 'legacy'
        ? currentParams.ambientTemp + (Q_step * R<sub>th</sub>) * (1 - Math.exp(-t / tau))
        : nextTemp;

      const cellOcv = modelMode === 'legacy'
        ? (currentParams.bmsVoltCutoff + ((activeEval.cell.voltage * 1.15 - currentParams.bmsVoltCutoff) * Math.pow(Math.max(0, currentSoc) / 100, 0.5)))
        : interpolateCellOcv(activeEval.cell.family, currentSoc);

      const packOcv = activeEval.seriesCount * cellOcv;
      let V_load = mode === 'charge'
        ? Math.min(V_max_pack, packOcv + (I_step * R_tot_ohms))
        : packOcv - (I_step * R_tot_ohms);

      if (mode !== 'charge' && V_load < V_min_pack) {
        V_load = V_min_pack;
      }

      const timeMin = parseFloat((t / 60).toFixed(2));

      data.push({
        time: timeMin,
        voltage: parseFloat(V_load.toFixed(2)),
        temperature: parseFloat(currentTemp.toFixed(1)),
        soc: parseFloat(currentSoc.toFixed(1)),
        currentA: parseFloat(I_step.toFixed(1))
      });

      const dSoc = ((I_step * dt) / (activeEval.packCapacity * 3600)) * 100 * (mode === 'charge' ? 0.98 : (1 / activeEval.peukertFactor));
      currentSoc = mode === 'charge'
        ? Math.min(95, currentSoc + dSoc)
        : Math.max(0, currentSoc - dSoc);

      if (currentTemp >= currentParams.bmsTempTrip) {
        break;
      }
    }
    setSimData(data);
    setTimeout(() => setIsSimulating(false), 180);
  };

  React.useEffect(() => {
    if (activeTab === 'bms') runSimulation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, application, designSelection, allAppDesigns, params, modelMode, costBasis]);

  const gridRows = cellVariationStats.grid.length;
  const gridCols = gridRows > 0 ? cellVariationStats.grid[0].length : 0;
  const dotPx = Math.max(gridRows, gridCols) > 22 ? 11 : Math.max(gridRows, gridCols) > 14 ? 14 : 17;
  const dotGap = dotPx < 14 ? 4 : 6;

  const simLast = simData.length > 0 ? simData[simData.length - 1] : null;
  const simShowCutoff = params.simMode !== 'charge';
  const simTempLimit = Math.min(params.bmsTempTrip, appProfile.maxTemp1CCelsius + 3);
  const simCutoffV = seriesCount * params.bmsVoltCutoff;

  const simMaxTime = simLast ? simLast.time : 60;
  const simTimeStep = simMaxTime <= 15 ? 2 : simMaxTime <= 30 ? 5 : simMaxTime <= 75 ? 10 : simMaxTime <= 150 ? 20 : 30;
  const simTimeEnd = Math.max(simTimeStep, Math.ceil(simMaxTime / simTimeStep) * simTimeStep);
  const simTimeTicks = Array.from({ length: Math.round(simTimeEnd / simTimeStep) + 1 }, (_, i) => i * simTimeStep);

  const simVoltages = simData.map(d => d.voltage);
  const simTemps = simData.map(d => d.temperature);
  const simVLow = simLast ? Math.floor(Math.min(...simVoltages, simShowCutoff ? simCutoffV : Infinity) - 1) : 0;
  const simVHigh = simLast ? Math.ceil(Math.max(...simVoltages) + 1) : 60;
  const simTLow = simLast ? Math.floor(Math.min(...simTemps, params.ambientTemp) - 3) : 0;
  const simTHigh = simLast ? Math.ceil(Math.max(...simTemps, simTempLimit) + 3) : 80;

  const simStats = (() => {
    if (!simLast) return null;
    let energyWh = 0;
    for (let i = 1; i < simData.length; i++) {
      const dtH = (simData[i].time - simData[i - 1].time) / 60;
      energyWh += ((simData[i].voltage * simData[i].currentA + simData[i - 1].voltage * simData[i - 1].currentA) / 2) * dtH;
    }
    return { runtimeMin: simLast.time, energyWh, minV: Math.min(...simVoltages), maxV: Math.max(...simVoltages), peakTemp: Math.max(...simTemps) };
  })();

  const simStop = (() => {
    if (!simLast) return null;
    const mins = Math.round(simLast.time);
    if (simLast.temperature >= params.bmsTempTrip) {
      return { tone: 'bad', text: `Stopped at ${mins} min: pack reached the ${params.bmsTempTrip} °C over-temperature trip.` };
    }
    if (params.simMode !== 'charge' && simLast.voltage <= simCutoffV + 0.05) {
      return { tone: 'volt', text: `Stopped at ${mins} min: pack reached the ${simCutoffV.toFixed(1)} V under-voltage cutoff with ${simLast.soc.toFixed(1)}% charge left.` };
    }
    if (params.simMode !== 'charge' && modelMode !== 'legacy' && simLast.soc <= (1 - currentEval.bms.dodWindow) * 100 + 0.5) {
      return { tone: 'ok', text: `Stopped at ${mins} min: usable-energy limit reached (${(currentEval.bms.dodWindow * 100).toFixed(0)}% depth of discharge).` };
    }
    if (params.simMode === 'charge') {
      return { tone: 'ok', text: `Charged from 10% to ${simLast.soc.toFixed(0)}% in ${mins} min.` };
    }
    return { tone: 'ok', text: `Run completed in ${mins} min with ${simLast.soc.toFixed(1)}% charge left.` };
  })();

  // Locate hovered or hotspot cell for instant cell inspector
  const inspectedCell = useMemo(() => {
    if (hoveredCell) return hoveredCell;
    for (const row of cellVariationStats.grid) {
      const found = row.find(c => c.id === cellVariationStats.weakestCellLabel);
      if (found) return found;
    }
    return cellVariationStats.grid[0]?.[0] || null;
  }, [hoveredCell, cellVariationStats]);

  const designSlotsMeta = [
    { key: 'Baseline Starting Design', short: 'Baseline', ev: evalBaseline },
    { key: 'Option A (High Energy, Active Cooling)', short: 'Option A', ev: evalOptionA },
    { key: 'Option B (High Power, LFP Chemistry)', short: 'Option B', ev: evalOptionB }
  ];

  const scrollToContracts = () => {
    contractSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen app-shell font-sans flex flex-col">
      {/* TOP BAR */}
      <header className="ui-header border-b px-4 sm:px-6 py-3 flex flex-wrap justify-between items-center gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-tint)', border: '1px solid var(--accent-border)' }}
          >
            <Activity className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight leading-none" style={{ color: 'var(--text-primary)' }}>
              AlchoCells
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Simulate First. Build Next.
            </p>
          </div>
        </div>

        {/* Grouped Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Model Mode */}
          <div
            className="ui-segment-group flex items-center text-xs"
            title="Physics-Corrected models size-scaled thermal resistance, DCIR heating & OCV curves. Legacy uses simplified first-pass formulas."
          >
            <span className="px-2 font-medium" style={{ color: 'var(--text-muted)' }}>Model</span>
            <button
              type="button"
              onClick={() => setModelMode('physics')}
              className={`ui-segment-btn px-2.5 py-1 ${modelMode === 'physics' ? 'is-active' : ''}`}
            >
              Physics
            </button>
            <button
              type="button"
              onClick={() => { setModelMode('legacy'); setShowLegacyInfo(true); }}
              className={`ui-segment-btn px-2.5 py-1 ${modelMode === 'legacy' ? 'is-active-accent' : ''}`}
            >
              Legacy
            </button>
          </div>

          {/* Pricing Basis */}
          <div
            className="ui-segment-group flex items-center text-xs"
            title="Volume OEM uses pack-scale cell pricing (BNEF aligned). Retail uses single-unit distributor pricing."
          >
            <span className="px-2 font-medium" style={{ color: 'var(--text-muted)' }}>Cost</span>
            <button
              type="button"
              onClick={() => setCostBasis('volume')}
              className={`ui-segment-btn px-2.5 py-1 ${costBasis === 'volume' ? 'is-active' : ''}`}
            >
              Volume OEM
            </button>
            <button
              type="button"
              onClick={() => setCostBasis('retail')}
              className={`ui-segment-btn px-2.5 py-1 ${costBasis === 'retail' ? 'is-active' : ''}`}
            >
              Retail
            </button>
          </div>

          {/* Currency */}
          <div
            className="ui-segment-group flex items-center text-xs"
            title={`Display currency (1 USD = ₹${USD_TO_INR})`}
          >
            <button
              type="button"
              onClick={() => setCurrency('INR')}
              className={`ui-segment-btn px-2.5 py-1 ${currency === 'INR' ? 'is-active' : ''}`}
            >
              ₹ INR
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`ui-segment-btn px-2.5 py-1 ${currency === 'USD' ? 'is-active' : ''}`}
            >
              $ USD
            </button>
          </div>

          <div className="h-5 w-px hidden sm:block" style={{ backgroundColor: 'var(--border-subtle)' }} />

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={() => setLightMode(m => !m)}
            title={lightMode ? 'Switch to dark mode' : 'Switch to light mode'}
            className="ui-btn-secondary px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5"
          >
            {lightMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{lightMode ? 'Dark' : 'Light'}</span>
          </button>

          {/* Guide */}
          <button
            type="button"
            onClick={() => setShowWelcomeGuide(true)}
            className="ui-btn-secondary px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Guide</span>
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={copyShareLink}
            className="ui-btn-secondary px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{copySuccess || 'Share'}</span>
          </button>

          {/* Export PDF */}
          <button
            type="button"
            onClick={exportSummary}
            className="ui-btn-primary px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </header>

      {/* TABS NAVIGATION */}
      <nav role="tablist" aria-label="Platform Views" className="ui-tabbar sticky top-0 z-30 border-b px-4 sm:px-6 flex gap-1 overflow-x-auto shrink-0">
        {[
          { id: 'workbench', icon: Settings, label: 'Design', desc: 'Configure pack & fix rules' },
          { id: 'tradeoff', icon: BarChart2, label: 'Compare', desc: 'Options & Pareto frontier' },
          { id: 'bms', icon: Cpu, label: 'Simulate', desc: 'Discharge, WMTC & charge' },
          { id: 'traceability', icon: FileText, label: 'Evidence', desc: 'Requirements & datasheets' },
          { id: 'lifecycle', icon: Battery, label: 'Lifetime', desc: 'SOH fade & fleet cost' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className="flex items-start gap-2.5 px-4 py-3 text-left border-b-2 transition-colors whitespace-nowrap"
              style={{
                borderBottomColor: isActive ? 'var(--accent)' : 'transparent',
                backgroundColor: isActive ? 'var(--accent-tint)' : 'transparent',
                color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)'
              }}
            >
              <tab.icon className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold leading-tight flex items-center gap-1.5">
                  <span>{tab.label}</span>
                  {tab.id === 'workbench' && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        contracts.criticalCount > 0
                          ? 'ui-badge-fail'
                          : contracts.warningCount > 0
                          ? 'ui-badge-warn'
                          : 'ui-badge-pass'
                      }`}
                    >
                      {contracts.violations.length > 0 ? contracts.violations.length : '✓'}
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-normal leading-tight mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tab.desc}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-6">

          {/* =====================================================================
              TAB 1: DESIGN WORKBENCH
             ===================================================================== */}
          {activeTab === 'workbench' && (
            <div className="space-y-6">
              {/* DISMISSIBLE WELCOME STRIP */}
              {showWelcome && (
                <div
                  className="ui-card rounded-xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  style={{ borderLeft: '4px solid var(--accent)' }}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Design a battery pack, see which safety or performance rules it breaks, and fix them before building.
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--accent-text)' }}>1.</strong> Pick your application &amp; cell.{' '}
                      <strong style={{ color: 'var(--accent-text)' }}>2.</strong> Tune Series/Parallel &amp; subsystems.{' '}
                      <strong style={{ color: 'var(--accent-text)' }}>3.</strong> Resolve any flagged contract checks below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={dismissWelcome}
                    className="ui-btn-primary px-4 py-2 rounded-lg text-xs shrink-0"
                  >
                    Got it
                  </button>
                </div>
              )}

              {/* ONE-CLICK DESIGN SLOT SWITCHER + HEADLINE */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-widest font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {config.application} · {appProfile.roleBadge}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                      {seriesCount}S{parallelCount}P {config.cellChemistry}
                    </h2>
                   {(() => {
                      const activeContracts =
                        designSlotsMeta.find((s) => s.key === designSelection)?.ev?.contracts ||
                        contracts;
                      const totalViolations = activeContracts.violations?.length || 0;
                      return (
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                            activeContracts.criticalCount > 0
                              ? 'ui-status-fail'
                              : totalViolations > 0
                              ? 'ui-status-warn'
                              : 'ui-status-pass'
                          }`}
                        >
                          {activeContracts.criticalCount > 0
                            ? `${activeContracts.criticalCount} critical issue${activeContracts.criticalCount > 1 ? 's' : ''}`
                            : totalViolations > 0
                            ? `${totalViolations} rule violation${totalViolations > 1 ? 's' : ''}`
                            : 'All rules satisfied'}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                {/* 3-Slot Quick Switcher */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="ui-segment-group flex flex-wrap items-center gap-1 p-1">
                    {designSlotsMeta.map((slot) => {
                      const active = designSelection === slot.key;
                      const dotColor =
                        slot.ev.contracts.criticalCount > 0
                          ? 'var(--fail-badge-bg)'
                          : slot.ev.contracts.warningCount > 0
                          ? 'var(--warn-badge-bg)'
                          : 'var(--pass-badge-bg)';
                      return (
                        <button
                          key={slot.key}
                          type="button"
                          onClick={() => { setDesignSelection(slot.key); setSimData([]); setHoveredCell(null); }}
                          className={`ui-segment-btn px-3 py-1.5 text-xs flex items-center gap-2 ${active ? 'is-active' : ''}`}
                        >
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                          <span>{slot.short}</span>
                          <span className="font-mono text-[11px] opacity-75">
                            {slot.ev.seriesCount}S{slot.ev.parallelCount}P
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={resetActiveSlot}
                    title="Reset this slot to its default preset"
                    className="ui-btn-secondary px-2.5 py-2 rounded-lg text-xs inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>
              </div>

              {/* ACTIONABLE KPI STRIP (Theme-aware for both Light & Dark mode) */}
              {(() => {
                const tempLimit = Math.min(params.bmsTempTrip, appProfile.maxTemp1CCelsius + 3);
                const energyDiff = Math.round(usableEnergyAt1CWh - appProfile.usableEnergyMinWh);
                const tempDiff = steadyPeakTemp - tempLimit;
                const massDiff = totalMassEst - appProfile.maxMassKg;
                const timeDiff = chargeTimeMinutes - appProfile.maxChargeTimeMin;

                const kpis = [
                  {
                    key: 'energy',
                    label: 'Usable energy',
                    value: `${Math.round(usableEnergyAt1CWh).toLocaleString()} Wh`,
                    limit: `Target ≥ ${appProfile.usableEnergyMinWh.toLocaleString()} Wh`,
                    margin: energyDiff >= 0 ? `+${energyDiff} Wh spare` : `${Math.abs(energyDiff)} Wh short`,
                    status: energyDiff >= 0 ? 'pass' : 'fail',
                    badge: energyDiff >= 0 ? 'Pass' : 'Below target'
                  },
                  {
                    key: 'temp',
                    label: 'Peak temperature',
                    value: `${steadyPeakTemp.toFixed(1)} °C`,
                    limit: `Limit ≤ ${tempLimit} °C`,
                    margin: tempDiff <= 0 ? `${Math.abs(tempDiff).toFixed(1)} °C margin` : `+${tempDiff.toFixed(1)} °C over`,
                    status: tempDiff <= 0 ? 'pass' : 'fail',
                    badge: tempDiff <= 0 ? 'Pass' : 'Over limit'
                  },
                  {
                    key: 'mass',
                    label: 'Total mass',
                    value: `${totalMassEst.toFixed(2)} kg`,
                    limit: `Limit ≤ ${appProfile.maxMassKg} kg`,
                    margin: massDiff <= 0 ? `${Math.abs(massDiff).toFixed(2)} kg spare` : `+${massDiff.toFixed(2)} kg over`,
                    status: massDiff <= 0 ? 'pass' : 'fail',
                    badge: massDiff <= 0 ? 'Pass' : 'Overweight'
                  },
                  {
                    key: 'time',
                    label: 'Charge time (10–90%)',
                    value: `${chargeTimeMinutes} min`,
                    limit: `Limit ≤ ${appProfile.maxChargeTimeMin} min`,
                    margin: timeDiff <= 0 ? `${Math.abs(timeDiff)} min faster` : `+${timeDiff} min slow`,
                    status: timeDiff <= 0 ? 'pass' : 'fail',
                    badge: timeDiff <= 0 ? 'Pass' : 'Slow charge'
                  },
                  {
                    key: 'cost',
                    label: 'Estimated pack cost',
                    value: money(totalCostEst),
                    limit: `${money(packCostPerKWh)} / kWh`,
                    margin: `${costBasis === 'volume' ? 'Volume OEM' : 'Retail'} basis`,
                    status: 'neutral',
                    badge: `${totalCells} cells`
                  }
                ];

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 w-full">
                    {kpis.map((k) => {
                      const isFail = k.status === 'fail';
                      const isPass = k.status === 'pass';
                      const accentBar = isFail
                        ? 'var(--fail-badge-bg)'
                        : isPass
                        ? 'var(--pass-badge-bg)'
                        : 'var(--steel)';
                      const badgeCls = isFail
                        ? 'ui-badge-fail'
                        : isPass
                        ? 'ui-badge-pass'
                        : 'ui-well';
                      return (
                        <div
                          key={k.key}
                          onClick={isFail ? scrollToContracts : undefined}
                          role={isFail ? 'button' : undefined}
                          tabIndex={isFail ? 0 : undefined}
                          onKeyDown={isFail ? (e) => { if (e.key === 'Enter') scrollToContracts(); } : undefined}
                          className={`ui-card rounded-xl p-4 flex flex-col justify-between transition ${
                            isFail ? 'cursor-pointer hover:opacity-95' : ''
                          }`}
                          style={{
                            borderTop: `3px solid ${accentBar}`,
                            backgroundColor: isFail ? 'var(--fail-bg)' : 'var(--bg-surface)'
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                              {k.label}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${badgeCls}`}>
                              {k.badge}
                            </span>
                          </div>
                          <div className="mt-2">
                            <div className="text-2xl font-bold tracking-tight tabular-nums" style={{ color: 'var(--text-primary)' }}>
                              {k.value}
                            </div>
                            <div className="flex items-center justify-between text-[11px] mt-1.5 gap-2">
                              <span style={{ color: 'var(--text-muted)' }}>{k.limit}</span>
                              <span
                                className="font-semibold"
                                style={{
                                  color: isFail
                                    ? 'var(--fail-text)'
                                    : isPass
                                    ? 'var(--pass-text)'
                                    : 'var(--text-secondary)'
                                }}
                              >
                                {k.margin}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* CONFIGURATION + PACK LAYOUT */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6">

                {/* Configuration card */}
                <div className="ui-card rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <p className="text-xs uppercase tracking-widest font-bold" style={{ color: 'var(--text-secondary)' }}>
                        Pack Configuration
                      </p>
                    </div>
                    <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      Editing: {designSelection.split(' (')[0].replace(' Starting', '')}
                    </span>
                  </div>

                  {/* Step 1: Application & Cell */}
                  <div className="space-y-3">
                    <p className="text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <span className="w-5 h-5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ui-badge-accent">1</span>
                      Application &amp; Cell Chemistry
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="select-application" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                          Target application
                        </label>
                        <select id="select-application" name="application" value={config.application} onChange={handleConfigChange} className="w-full p-2.5 text-sm">
                          <option>Swappable 48V E-Scooter Module</option>
                          <option>24V ICU Medical Cart Backup</option>
                          <option>22.2V Agricultural Drone Pack</option>
                          <option>48V Microgrid Rack</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="select-cellChemistry" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                          Cell chemistry
                        </label>
                        <select id="select-cellChemistry" name="cellChemistry" value={config.cellChemistry} onChange={handleConfigChange} className="w-full p-2.5 text-sm">
                          <option>Samsung 35E</option>
                          <option>Molicel P42A</option>
                          <option>A123 26650 LFP</option>
                          <option>EVE LF50K</option>
                        </select>
                      </div>
                    </div>
                    {/* Helpful Cell Spec Summary Pill */}
                    <div className="ui-well rounded-lg px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {cell.fullName} ({cell.family})
                      </span>
                      <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {cell.voltage}V · {cell.capacity}Ah · Max {cell.maxContDischargeA}A dchg / {cell.maxChargeA}A chg · {(cell.mass * 1000).toFixed(0)}g
                      </span>
                    </div>
                  </div>

                  {/* Step 2: Topology S x P with Steppers */}
                  <div className="border-t ui-divider pt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                        <span className="w-5 h-5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ui-badge-accent">2</span>
                        Pack Sizing (Series × Parallel)
                      </p>
                      <span className="text-xs font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>
                        = {packVoltage.toFixed(1)} V · {packCapacity.toFixed(1)} Ah · {totalCells} cells
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="input-series" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                          Series (S) — sets voltage ({appProfile.vMinReq}–{appProfile.vMaxReq} V window)
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => stepTopology('series', -1)}
                            aria-label="Decrease series count"
                            className="ui-btn-secondary p-2.5 rounded-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            id="input-series"
                            type="number"
                            name="series"
                            value={config.series}
                            onChange={handleConfigChange}
                            min="1"
                            max="100"
                            className="w-full p-2 text-center text-sm font-mono font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => stepTopology('series', 1)}
                            aria-label="Increase series count"
                            className="ui-btn-secondary p-2.5 rounded-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="input-parallel" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                          Parallel (P) — sets capacity &amp; runtime
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => stepTopology('parallel', -1)}
                            aria-label="Decrease parallel count"
                            className="ui-btn-secondary p-2.5 rounded-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            id="input-parallel"
                            type="number"
                            name="parallel"
                            value={config.parallel}
                            onChange={handleConfigChange}
                            min="1"
                            max="100"
                            className="w-full p-2 text-center text-sm font-mono font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => stepTopology('parallel', 1)}
                            aria-label="Increase parallel count"
                            className="ui-btn-secondary p-2.5 rounded-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Subsystems */}
                  <div className="border-t ui-divider pt-4 space-y-3">
                    <p className="text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <span className="w-5 h-5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ui-badge-accent">3</span>
                      Subsystems &amp; Protection
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="select-busbars" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                          Interconnect busbars
                        </label>
                        <select id="select-busbars" name="busbars" value={config.busbars} onChange={handleConfigChange} className="w-full p-2.5 text-sm">
                          <option>Nickel Strips (0.15mm)</option>
                          <option>Copper-Nickel Sandwich (0.2mm)</option>
                          <option>Laser-welded Aluminum</option>
                          <option>Heavy Copper Busbars (Prismatic)</option>
                        </select>
                        <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--text-muted)' }}>
                          Rated ≤ {currentEval.busbar.ampLimitPerBranch} A/branch
                        </p>
                      </div>

                      <div>
                        <label htmlFor="select-cooling" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                          Thermal management
                        </label>
                        <select id="select-cooling" name="cooling" value={config.cooling} onChange={handleConfigChange} className="w-full p-2.5 text-sm">
                          <option>Passive (Natural Convection)</option>
                          <option>Active Air (Forced Fans)</option>
                          <option>Liquid Cooling Plate (Bottom)</option>
                          <option>Phase Change Material (PCM)</option>
                        </select>
                        <p className="text-[11px] mt-1 leading-snug truncate" title={currentEval.cooling.note} style={{ color: 'var(--text-muted)' }}>
                          {currentEval.cooling.note}
                        </p>
                      </div>

                      <div>
                        <label htmlFor="select-spacing" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                          Cell holder spacing
                        </label>
                        <select
                          id="select-spacing"
                          name="spacing"
                          value={
                            !/scooter/i.test(config.application) && /ais-156/i.test(config.spacing)
                              ? '2mm Cylindrical Holders'
                              : config.spacing
                          }
                          onChange={handleConfigChange}
                          className="w-full p-2.5 text-sm"
                        >
                          <option>1.5mm Compact Holders</option>
                          <option>2mm Cylindrical Holders</option>
                          {/scooter/i.test(config.application) && <option>3.5mm AIS-156 Thermal Gap</option>}
                          <option>5mm High-Airflow Matrix</option>
                        </select>
                        <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--text-muted)' }}>
                          {currentEval.spacing.gapMm} mm inter-cell gap
                        </p>
                      </div>

                      <div>
                        <label htmlFor="select-bmsTier" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                          BMS tier
                        </label>
                        <select id="select-bmsTier" name="bmsTier" value={config.bmsTier} onChange={handleConfigChange} className="w-full p-2.5 text-sm">
                          <option>Standard (Passive Balancing)</option>
                          <option>Advanced (Active Balancing, CAN bus)</option>
                          <option>Automotive-Grade (ASIL-C, Dual MCU)</option>
                        </select>
                        <p className="text-[11px] mt-1 leading-snug truncate" title={currentEval.bms.asilRating} style={{ color: 'var(--text-muted)' }}>
                          {currentEval.bms.asilRating}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Derived thermal & economic strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t ui-divider">
                    <div className="ui-well p-3 rounded-lg flex items-start gap-2.5">
                      <Zap className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                      <div className="min-w-0">
                        <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>Thermal R<sub>th</sub> &amp; τ</span>
                        <span className="text-xs font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                          {rTh.toFixed(2)} K/W · τ = {Math.round(tauSec)} s
                        </span>
                      </div>
                    </div>

                    <div className="ui-well p-3 rounded-lg flex items-start gap-2.5">
                      <Activity className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--pass-text)' }} />
                      <div className="min-w-0">
                        <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>CapEx / throughput</span>
                        <span className="text-xs font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                          {money(lcos, 3, 2)}/kWh (Full {money(fullLcosPerKWh, 2)})
                        </span>
                      </div>
                    </div>

                    <div className="ui-well p-3 rounded-lg flex items-start gap-2.5">
                      <Battery className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--steel)' }} />
                      <div className="min-w-0">
                        <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>Fast charge (10–90%)</span>
                        <span className="text-xs font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                          {chargeTimeMinutes} min (≤{cell.maxChargeA}A/cell)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pack layout card */}
                <div className="ui-card rounded-xl p-5 sm:p-6 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <p className="text-xs uppercase tracking-widest font-bold" style={{ color: 'var(--text-secondary)' }}>
                        Pack Layout &amp; Hotspot Map
                      </p>
                    </div>
                    <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      {lengthMm} × {widthMm} × {heightMm} mm · {packVolumeLiters.toFixed(1)} L
                    </span>
                  </div>

                  {/* Interactive Cell Grid */}
                  <div className="ui-well p-4 rounded-lg overflow-x-auto flex flex-col items-center">
                    <div className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                      Series Strings (S1 → S{gridCols})
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-[10px] font-mono uppercase tracking-wider" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', color: 'var(--text-muted)' }}>
                        Parallel (P1–P{gridRows})
                      </div>
                      <div className="flex flex-col items-center" style={{ gap: dotGap }}>
                        {cellVariationStats.grid.map((row, rIdx) => (
                          <div key={rIdx} className="flex items-center" style={{ gap: dotGap }}>
                            {row.map((cellNode, cIdx) => {
                              const isRed = cellNode.cellTempC > simTempLimit;
                              const isAmber = !isRed && cellNode.cellTempC > appProfile.maxTemp1CCelsius;
                              const isHotspot = cellNode.id === cellVariationStats.weakestCellLabel;
                              const isInspected = inspectedCell?.id === cellNode.id;
                              const prismatic = config.cellChemistry === 'EVE LF50K';
                              const cellBg = isRed
                                ? (lightMode ? '#BD3832' : '#D96B66')
                                : isAmber
                                ? (lightMode ? '#C98518' : '#E5B65E')
                                : (lightMode ? '#2C7A57' : '#4C9A77');
                              return (
                                <button
                                  type="button"
                                  key={cIdx}
                                  onMouseEnter={() => setHoveredCell(cellNode)}
                                  onClick={() => setHoveredCell(cellNode)}
                                  onMouseLeave={() => setHoveredCell(null)}
                                  style={{
                                    width: dotPx,
                                    height: prismatic ? Math.round(dotPx * 1.5) : dotPx,
                                    fontSize: Math.max(7, Math.round(dotPx * 0.55)),
                                    backgroundColor: cellBg,
                                    outline: isInspected ? '2px solid var(--text-primary)' : isHotspot ? '2px solid var(--fail-badge-bg)' : 'none',
                                    outlineOffset: '1px'
                                  }}
                                  className={`${prismatic ? 'rounded-sm' : 'rounded-full'} shrink-0 flex items-center justify-center font-mono font-bold select-none text-white cursor-pointer`}
                                  aria-label={`Cell ${cellNode.id}, ${cellNode.cellTempC.toFixed(1)} degrees Celsius`}
                                >
                                  {cellNode.isNtcSensor ? 'T' : ''}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                    {(seriesCount > gridCols || parallelCount > gridRows) && (
                      <span className="text-[11px] font-mono mt-2" style={{ color: 'var(--text-muted)' }}>
                        Showing {gridCols}S × {gridRows}P of {seriesCount}S × {parallelCount}P pack
                      </span>
                    )}
                  </div>

                  {/* Instant Cell Inspector Bar */}
                  {inspectedCell && (
                    <div className="mt-3 px-3.5 py-2.5 rounded-lg ui-well flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {hoveredCell ? `Inspecting ${inspectedCell.id}` : `Hotspot ${inspectedCell.id}`}
                        {inspectedCell.isNtcSensor && (
                          <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold ui-badge-accent">NTC Sensor</span>
                        )}
                      </span>
                      <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {inspectedCell.cellTempC.toFixed(1)} °C · {inspectedCell.cellAmp.toFixed(1)} A · IR {inspectedCell.irPct}% · Cap {inspectedCell.capPct}%
                      </span>
                    </div>
                  )}

                  {/* Legend */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs mt-3" style={{ color: 'var(--text-secondary)' }}>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lightMode ? '#2C7A57' : '#4C9A77' }} />
                      Within target
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lightMode ? '#C98518' : '#E5B65E' }} />
                      Above {appProfile.maxTemp1CCelsius} °C target
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lightMode ? '#BD3832' : '#D96B66' }} />
                      Above {simTempLimit} °C limit
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Hover any cell to inspect</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t ui-divider mt-4 pt-4">
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Voltage</p>
                      <p className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{packVoltage.toFixed(1)} V</p>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Capacity</p>
                      <p className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{packCapacity.toFixed(1)} Ah</p>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Branch current</p>
                      <p className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{cellVariationStats.maxBranchCurrentA.toFixed(1)} A max</p>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Cell mass</p>
                      <p className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{currentEval.cellMassTotal.toFixed(2)} kg</p>
                    </div>
                  </div>

                  {/* Thermal Stability, Expansion & Thermal Safeguard */}
                  {(() => {
                    const tempMargin = simTempLimit - cellVariationStats.hottestCellTempC;
                    const stabilityLabel = tempMargin >= 10 ? 'Stable' : tempMargin >= 3 ? 'Marginal' : 'Critical';
                    const stabilityColor = tempMargin >= 10 ? 'var(--pass-text)' : tempMargin >= 3 ? 'var(--warn-text)' : 'var(--fail-text)';

                    const swellPct = config.cellChemistry === 'EVE LF50K' ? 3.5 : cell.family === 'LFP' ? 1.2 : 0.8;
                    const deltaT = Math.max(0, steadyPeakTemp - params.ambientTemp);
                    const thermalExpMm = (lengthMm * 23e-6 * deltaT) + (seriesCount * cell.diameterMm * (swellPct / 100));
                    const totalGapBudgetMm = (seriesCount - 1) * currentEval.spacing.gapMm;
                    const expansionOk = thermalExpMm <= totalGapBudgetMm * 0.65;

                    const safeguardActive = currentEval.spacing.ais156Pass && currentEval.bms.ais156Compliant;
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t ui-divider mt-4 pt-4">
                        <div className="ui-well p-3 rounded-lg">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Thermal margin</p>
                            <span className="text-[11px] font-semibold" style={{ color: stabilityColor }}>{stabilityLabel}</span>
                          </div>
                          <p className="text-sm font-bold mt-1 font-mono" style={{ color: 'var(--text-primary)' }}>
                            {tempMargin >= 0 ? `+${tempMargin.toFixed(1)} °C` : `${tempMargin.toFixed(1)} °C`}
                          </p>
                          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            R<sub>th</sub> {rTh.toFixed(2)} K/W · τ {Math.round(tauSec)} s
                          </p>
                        </div>

                        <div className="ui-well p-3 rounded-lg">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Swelling &amp; exp.</p>
                            <span className="text-[11px] font-semibold" style={{ color: expansionOk ? 'var(--pass-text)' : 'var(--warn-text)' }}>
                              {expansionOk ? 'Absorbed' : 'Tight fit'}
                            </span>
                          </div>
                          <p className="text-sm font-bold mt-1 font-mono" style={{ color: 'var(--text-primary)' }}>
                            +{thermalExpMm.toFixed(2)} mm
                          </p>
                          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {currentEval.spacing.gapMm} mm gap ({totalGapBudgetMm.toFixed(1)} mm total)
                          </p>
                        </div>

                        <div className="ui-well p-3 rounded-lg">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Safeguard</p>
                            <span className="text-[11px] font-semibold" style={{ color: safeguardActive ? 'var(--pass-text)' : 'var(--fail-text)' }}>
                              {/scooter/i.test(application) ? `${appProfile.safetyStandard}` : `${appProfile.safetyStandard}`}
                            </span>
                          </div>
                          <p className="text-sm font-bold mt-1 font-mono" style={{ color: 'var(--text-primary)' }}>
                            {currentEval.bms.ntcCount} NTC · {params.bmsTempTrip}°C
                          </p>
                          <p className="text-[11px] mt-0.5 truncate" title={config.cooling} style={{ color: 'var(--text-muted)' }}>
                            {config.cooling.split(' (')[0]}
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* DESIGN CONTRACT CHECKS */}
              <div ref={contractSectionRef} className="ui-card rounded-xl overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest font-bold" style={{ color: 'var(--text-secondary)' }}>
                      Design Contract Checks
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {failingRules.length > 0
                        ? `${failingRules.length} check${failingRules.length === 1 ? '' : 's'} need attention before building`
                        : 'All safety, thermal, and datasheet checks pass'}
                    </p>
                  </div>
                  {fixableCount > 1 && (
                    <button
                      type="button"
                      onClick={applyAllFixes}
                      className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Apply all {fixableCount} fixes
                    </button>
                  )}
                </div>
                {failingRules.map(renderRuleRow)}
                {passingRules.length > 0 && (
                  <button
                    type="button"
                    aria-expanded={showPassing}
                    onClick={() => setShowPassing(s => !s)}
                    className="w-full flex items-center justify-between px-5 py-3 border-t ui-divider text-xs font-semibold transition"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    <span>{showPassing ? 'Hide' : 'Show'} {passingRules.length} passing check{passingRules.length === 1 ? '' : 's'}</span>
                    <span aria-hidden="true">{showPassing ? '▲' : '▼'}</span>
                  </button>
                )}
                {showPassing && passingRules.map(renderRuleRow)}
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 2: DESIGN TRADE-OFF COMPARISON
             ===================================================================== */}
          {activeTab === 'tradeoff' && (
            <div className="space-y-6">

              {/* Pareto Optimal Knee Recommendation Banner */}
              {paretoAnalysis.kneePick && (
                <div
                  className="ui-card rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  style={{ borderLeft: '4px solid var(--accent)' }}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase ui-badge-accent">
                        Pareto Optimal Knee Pick
                      </span>
                      <span className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                        Thermal Breach Risk: <strong style={{ color: 'var(--pass-text)' }}>{paretoAnalysis.kneePick.riskPct}%</strong> (±5°C ambient &amp; ±4% IR spread)
                      </span>
                    </div>
                    <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                      {paretoAnalysis.kneePick.label} — {paretoAnalysis.kneePick.usableWh} Wh Usable · {paretoAnalysis.kneePick.massKg} kg · {money(paretoAnalysis.kneePick.costUsd)} · {paretoAnalysis.kneePick.tempC}°C Peak
                    </h3>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Selected from {paretoAnalysis.candidates.length} evaluated designs across 4 chemistries × cooling topologies.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadKneeIntoOptionA}
                    className="ui-btn-primary px-4 py-2 rounded-lg text-xs shrink-0"
                  >
                    Load into Option A
                  </button>
                </div>
              )}
              {!paretoAnalysis.kneePick && (
                <div className="ui-card rounded-xl p-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  No design in the sweep meets every requirement for this application yet.
                  {paretoAnalysis.closest && (
                    <> Closest miss: {paretoAnalysis.closest.label} ({paretoAnalysis.closest.usableWh} Wh, {paretoAnalysis.closest.massKg} kg, {paretoAnalysis.closest.chargeMin} min charge), which still fails {paretoAnalysis.closest.failCount} requirement{paretoAnalysis.closest.failCount === 1 ? '' : 's'}.</>
                  )}
                </div>
              )}

              {/* Live Scorecard Table */}
              <div className="ui-card rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Live Multi-Option Engineering Scorecard
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Computed from the shared physics model ({modelMode === 'physics' ? 'Physics-Corrected' : 'Legacy'} mode)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {designSlotsMeta.map(slot => (
                      <button
                        key={slot.key}
                        type="button"
                        onClick={() => { setDesignSelection(slot.key); setActiveTab('workbench'); }}
                        className={`text-xs px-3 py-1.5 rounded-lg ${designSelection === slot.key ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                      >
                        Edit {slot.short}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase ui-well border-b ui-divider" style={{ color: 'var(--text-secondary)' }}>
                      <tr>
                        <th className="px-4 py-3">Metric &amp; Basis</th>
                        <th className="px-4 py-3">Target / Limit</th>
                        <th className="px-4 py-3">
                          Baseline ({evalBaseline.seriesCount}S{evalBaseline.parallelCount}P {evalBaseline.design.cellChemistry})
                          {designSelection === 'Baseline Starting Design' && <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] ui-badge-accent">Active</span>}
                        </th>
                        <th className="px-4 py-3">
                          Option A ({evalOptionA.seriesCount}S{evalOptionA.parallelCount}P {evalOptionA.design.cellChemistry})
                          {designSelection.startsWith('Option A') && <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] ui-badge-accent">Active</span>}
                        </th>
                        <th className="px-4 py-3">
                          Option B ({evalOptionB.seriesCount}S{evalOptionB.parallelCount}P {evalOptionB.design.cellChemistry})
                          {designSelection.startsWith('Option B') && <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] ui-badge-accent">Active</span>}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y ui-divider font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <tr>
                        <td className="px-4 py-3 font-sans font-medium" style={{ color: 'var(--text-primary)' }}>
                          Usable Energy @ 1C (Wh)
                          <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>Incl. DoD window, I²R sag &amp; rate factor</span>
                        </td>
                        <td className="px-4 py-3">&gt; {appProfile.usableEnergyMinWh} Wh</td>
                        <td className="px-4 py-3">{Math.round(evalBaseline.usableEnergyAt1CWh)} Wh <span style={{ color: 'var(--text-muted)' }}>({Math.round(evalBaseline.packEnergyWh)} gross)</span></td>
                        <td className="px-4 py-3 font-bold" style={{ color: chartPalette.steel }}>{Math.round(evalOptionA.usableEnergyAt1CWh)} Wh <span className="font-normal" style={{ color: 'var(--text-muted)' }}>({Math.round(evalOptionA.packEnergyWh)} gross)</span></td>
                        <td className="px-4 py-3 font-bold" style={{ color: chartPalette.pine }}>{Math.round(evalOptionB.usableEnergyAt1CWh)} Wh <span className="font-normal" style={{ color: 'var(--text-muted)' }}>({Math.round(evalOptionB.packEnergyWh)} gross)</span></td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-sans font-medium" style={{ color: 'var(--text-primary)' }}>
                          Peak Temp @ 1C (°C)
                          <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>Size-scaled R<sub>th</sub> = 1/(h·A<sub>eff</sub>), τ = R<sub>th</sub>·C<sub>th</sub></span>
                        </td>
                        <td className="px-4 py-3">≤ {appProfile.maxTemp1CCelsius}°C</td>
                        <td className="px-4 py-3 font-bold" style={{ color: evalBaseline.tempAtStated1C > appProfile.maxTemp1CCelsius ? 'var(--fail-text)' : 'var(--text-primary)' }}>{evalBaseline.tempAtStated1C.toFixed(1)}°C</td>
                        <td className="px-4 py-3 font-bold" style={{ color: evalOptionA.tempAtStated1C > appProfile.maxTemp1CCelsius ? 'var(--fail-text)' : 'var(--text-primary)' }}>{evalOptionA.tempAtStated1C.toFixed(1)}°C</td>
                        <td className="px-4 py-3 font-bold" style={{ color: chartPalette.pine }}>{evalOptionB.tempAtStated1C.toFixed(1)}°C</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-sans font-medium" style={{ color: 'var(--text-primary)' }}>
                          CC-CV Charge Time 10–90%
                          <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>Capped at datasheet max charge current</span>
                        </td>
                        <td className="px-4 py-3">≤ {appProfile.maxChargeTimeMin} min</td>
                        <td className="px-4 py-3">{evalBaseline.chargeTimeMinutes} min</td>
                        <td className="px-4 py-3 font-bold" style={{ color: chartPalette.steel }}>{evalOptionA.chargeTimeMinutes} min</td>
                        <td className="px-4 py-3 font-bold" style={{ color: chartPalette.pine }}>{evalOptionB.chargeTimeMinutes} min</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-sans font-medium" style={{ color: 'var(--text-primary)' }}>
                          Total Mass &amp; Volume
                          <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>Cells + busbars + holders + cooling + BMS</span>
                        </td>
                        <td className="px-4 py-3">≤ {appProfile.maxMassKg} kg</td>
                        <td className="px-4 py-3">{evalBaseline.totalMassEst.toFixed(1)} kg / {evalBaseline.packVolumeLiters.toFixed(1)} L</td>
                        <td className="px-4 py-3">{evalOptionA.totalMassEst.toFixed(1)} kg / {evalOptionA.packVolumeLiters.toFixed(1)} L</td>
                        <td className="px-4 py-3">{evalOptionB.totalMassEst.toFixed(1)} kg / {evalOptionB.packVolumeLiters.toFixed(1)} L</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-sans font-medium" style={{ color: 'var(--text-primary)' }}>
                          Estimated BOM Cost ({costBasis})
                          <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>BNEF 2W/3W ref: {money(133)}/kWh</span>
                        </td>
                        <td className="px-4 py-3">{money(appProfile.bnefPackCostBandMin)}–{money(appProfile.bnefPackCostBandMax)}/kWh</td>
                        <td className="px-4 py-3">{money(evalBaseline.totalCostEst)} ({money(evalBaseline.packCostPerKWh)}/kWh)</td>
                        <td className="px-4 py-3">{money(evalOptionA.totalCostEst)} ({money(evalOptionA.packCostPerKWh)}/kWh)</td>
                        <td className="px-4 py-3">{money(evalOptionB.totalCostEst)} ({money(evalOptionB.packCostPerKWh)}/kWh)</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-sans font-medium" style={{ color: 'var(--text-primary)' }}>
                          Cycle Life &amp; Throughput Cost
                          <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>Temperature-adjusted degradation</span>
                        </td>
                        <td className="px-4 py-3">≥ 600 cycles</td>
                        <td className="px-4 py-3">{evalBaseline.effectiveCycles} cyc · {money(evalBaseline.lcos, 3, 2)}/kWh</td>
                        <td className="px-4 py-3">{evalOptionA.effectiveCycles} cyc · {money(evalOptionA.lcos, 3, 2)}/kWh</td>
                        <td className="px-4 py-3 font-bold" style={{ color: chartPalette.pine }}>{evalOptionB.effectiveCycles} cyc · {money(evalOptionB.lcos, 3, 2)}/kWh</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-sans font-medium" style={{ color: 'var(--text-primary)' }}>
                          Contract Violations
                          <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>Datasheet SOA &amp; AIS-156 checks</span>
                        </td>
                        <td className="px-4 py-3">0 Critical</td>
                        <td className="px-4 py-3">{evalBaseline.contracts.criticalCount} Crit / {evalBaseline.contracts.warningCount} Warn</td>
                        <td className="px-4 py-3">{evalOptionA.contracts.criticalCount} Crit / {evalOptionA.contracts.warningCount} Warn</td>
                        <td className="px-4 py-3">{evalOptionB.contracts.criticalCount} Crit / {evalOptionB.contracts.warningCount} Warn</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Row 1 Charts: Pareto Scatter + Sensitivity Tornado */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="ui-card rounded-xl p-6">
                  <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                    Pareto Design-Space Explorer (Usable Wh vs Mass kg)
                  </h2>
                  <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                    Green = best feasible trade-offs · Blue = feasible · Red = fails at least one requirement
                  </p>
                  <div className="w-full h-80 min-h-[320px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 15, right: 20, left: 0, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} />
                        <XAxis type="number" dataKey="massKg" name="Mass" unit=" kg" tick={{ fill: chartPalette.tick, fontSize: 11 }} />
                        <YAxis type="number" dataKey="usableWh" name="Usable Energy" unit=" Wh" tick={{ fill: chartPalette.tick, fontSize: 11 }} />
                        <ZAxis type="number" dataKey="costUsd" range={[45, 180]} name="BOM Cost" />
                        <Tooltip
                          cursor={{ strokeDasharray: '3 3' }}
                          contentStyle={{ backgroundColor: chartPalette.tooltipBg, border: `1px solid ${chartPalette.tooltipBorder}`, color: chartPalette.tooltipText, fontSize: '12px', borderRadius: '8px' }}
                          formatter={(val, name) => (name === 'BOM Cost' ? [money(val), name] : [val, name])}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', color: chartPalette.tick }} />
                        <Scatter name="Pareto frontier (feasible)" data={paretoAnalysis.candidates.filter(c => c.isFeasible && c.isPareto)} fill={chartPalette.pine} />
                        <Scatter name="Feasible, not on frontier" data={paretoAnalysis.candidates.filter(c => c.isFeasible && !c.isPareto)} fill={chartPalette.steel} />
                        <Scatter name="Fails a requirement" data={paretoAnalysis.candidates.filter(c => !c.isFeasible)} fill={chartPalette.rust} />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="ui-card rounded-xl p-6">
                  <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                    Sensitivity Tornado: Peak Temperature Drivers
                  </h2>
                  <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                    Temperature swing (Δ°C) around active design ({steadyPeakTemp.toFixed(1)}°C)
                  </p>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sensitivityTornado} layout="vertical" margin={{ top: 10, right: 25, left: 35, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={chartPalette.grid} />
                        <XAxis type="number" unit="°C" tick={{ fill: chartPalette.tick, fontSize: 11 }} />
                        <YAxis type="category" dataKey="factor" width={150} tick={{ fill: chartPalette.tick, fontSize: 11 }} />
                        <Tooltip contentStyle={{ backgroundColor: chartPalette.tooltipBg, border: `1px solid ${chartPalette.tooltipBorder}`, color: chartPalette.tooltipText, borderRadius: '8px' }} />
                        <Legend wrapperStyle={{ fontSize: '12px', color: chartPalette.tick }} />
                        <ReferenceLine x={0} stroke={chartPalette.tick} />
                        <Bar dataKey="highSwing" name="High Stress Swing (Δ°C)" fill={chartPalette.rust} radius={[0, 4, 4, 0]} />
                        <Bar dataKey="lowSwing" name="Mitigation Swing (Δ°C)" fill={chartPalette.steel} radius={[4, 0, 0, 4]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Row 2 Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="ui-card rounded-xl p-6">
                  <h2 className="text-base font-semibold mb-1 text-center" style={{ color: 'var(--text-primary)' }}>
                    Live Absolute Metric Comparison
                  </h2>
                  <p className="text-xs mb-3 text-center" style={{ color: 'var(--text-muted)' }}>
                    Usable Energy (Wh), Cost ({currency === 'INR' ? '₹ thousand' : '$'}), Peak Temp (°C), and Charge Time (min)
                  </p>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={liveBarData} margin={{ top: 15, right: 25, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartPalette.grid} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: chartPalette.tick }} />
                        <YAxis yAxisId="left" orientation="left" stroke={chartPalette.steel} tick={{ fontSize: 11 }} />
                        <YAxis yAxisId="right" orientation="right" stroke={chartPalette.rust} tick={{ fontSize: 11 }} />
                        <Tooltip contentStyle={{ backgroundColor: chartPalette.tooltipBg, border: `1px solid ${chartPalette.tooltipBorder}`, color: chartPalette.tooltipText, borderRadius: '8px' }} />
                        <Legend wrapperStyle={{ fontSize: '11px', color: chartPalette.tick }} />
                        <Bar yAxisId="left" dataKey="energy" name="Usable Energy (Wh)" fill={chartPalette.steel} radius={[4, 4, 0, 0]} />
                        <Bar yAxisId={currency === 'INR' ? 'right' : 'left'} dataKey="cost" name={currency === 'INR' ? 'BOM Cost (₹ thousand)' : 'BOM Cost ($)'} fill={chartPalette.pine} radius={[4, 4, 0, 0]} />
                        <Bar yAxisId="right" dataKey="temp" name="Peak Temp (°C)" fill={chartPalette.rust} radius={[4, 4, 0, 0]} />
                        <Bar yAxisId="right" dataKey="time" name="Charge Time (min)" fill={chartPalette.copper} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="ui-card rounded-xl p-6">
                  <h2 className="text-base font-semibold mb-1 text-center" style={{ color: 'var(--text-primary)' }}>
                    Normalized Multi-Axis Radar (0–100 Scales)
                  </h2>
                  <p className="text-xs mb-3 text-center" style={{ color: 'var(--text-muted)' }}>
                    100 = 180 Wh/kg, 25°C, 12C rating, {money(70)}/kWh, 3500 cycles
                  </p>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={liveRadarData}>
                        <PolarGrid stroke={chartPalette.grid} />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: chartPalette.tick, fontSize: 11 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar name="Baseline" dataKey="Baseline" stroke={chartPalette.slate} fill={chartPalette.slate} fillOpacity={0.22} />
                        <Radar name="Option A" dataKey="OptionA" stroke={chartPalette.steel} fill={chartPalette.steel} fillOpacity={0.28} />
                        <Radar name="Option B" dataKey="OptionB" stroke={chartPalette.pine} fill={chartPalette.pine} fillOpacity={0.28} />
                        <Legend wrapperStyle={{ fontSize: '12px', color: chartPalette.tick }} />
                        <Tooltip contentStyle={{ backgroundColor: chartPalette.tooltipBg, border: `1px solid ${chartPalette.tooltipBorder}`, color: chartPalette.tooltipText, borderRadius: '8px' }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Stacked Subsystem BOM Cost Breakdown */}
              <div className="ui-card rounded-xl p-6">
                <div className="mb-3">
                  <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Subsystem BOM Cost Architecture ({currencySymbol})
                  </h2>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Component-level cost split across cells, interconnects, thermal hardware, and BMS ({costBasis} basis)
                  </p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={liveCostBreakdown} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={chartPalette.grid} />
                      <XAxis type="number" tick={{ fill: chartPalette.tick, fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fill: chartPalette.tick, fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: chartPalette.tooltipBg, border: `1px solid ${chartPalette.tooltipBorder}`, color: chartPalette.tooltipText, fontSize: '12px', borderRadius: '8px' }}
                        formatter={(val, name) => [`${currencySymbol}${Number(val).toLocaleString()}`, name]}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', color: chartPalette.tick }} />
                      <Bar dataKey="Cells" stackId="a" name="Cells" fill={chartPalette.steel} />
                      <Bar dataKey="BusbarsHolders" stackId="a" name="Busbars & Holders" fill={chartPalette.ochre} />
                      <Bar dataKey="Cooling" stackId="a" name="Thermal / Cooling" fill={chartPalette.copper} />
                      <Bar dataKey="BMS" stackId="a" name="BMS Electronics" fill={chartPalette.pine} />
                      <Bar dataKey="Enclosure" stackId="a" name="Enclosure & Assembly" fill={chartPalette.slate} radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 3: TRANSIENT SIMULATION
             ===================================================================== */}
          {activeTab === 'bms' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">

                {/* Inputs & Controls (Span 4) */}
                <div className="md:col-span-4 ui-card rounded-xl p-6 flex flex-col h-full">
                  <h2 className="text-lg font-semibold mb-3 border-b ui-divider pb-2" style={{ color: 'var(--text-primary)' }}>
                    Simulation Parameters
                  </h2>

                  {/* One-click Test Scenarios */}
                  <div className="mb-4">
                    <p className="text-[11px] uppercase tracking-wider font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                      Quick Scenarios
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { label: 'City 1C · 25°C', patch: { simMode: 'constant', cRate: 1.0, ambientTemp: 25 } },
                        { label: 'Summer 2C · 45°C', patch: { simMode: 'constant', cRate: 2.0, ambientTemp: 45 } },
                        { label: 'WMTC Urban', patch: { simMode: 'wmtc', cRate: 1.2, ambientTemp: 32 } },
                        { label: 'Fast Charge', patch: { simMode: 'charge', ambientTemp: 30 } }
                      ].map(sc => (
                        <button
                          key={sc.label}
                          type="button"
                          onClick={() => setParams(prev => ({ ...prev, ...sc.patch }))}
                          className="ui-btn-secondary px-2.5 py-1.5 rounded-lg text-[11px] text-left truncate"
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 flex-1">
                    <div>
                      <label htmlFor="select-simMode" className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--accent-text)' }}>
                        Operating Duty Profile
                      </label>
                      <select
                        id="select-simMode"
                        name="simMode"
                        value={params.simMode}
                        onChange={handleParamChange}
                        className="w-full p-2 text-xs"
                      >
                        <option value="constant">Constant C-Rate Discharge</option>
                        <option value="wmtc">UNECE GTR No. 2 (WMTC Urban Scooter Cycle)</option>
                        <option value="charge">CC-CV Fast-Charge Mode (10% → 95% SOC)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="slider-cRate" className="block text-xs font-medium mb-1 flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>Discharge C-Rate</span>
                        <span className="font-mono font-bold" style={{ color: 'var(--accent-text)' }}>{params.cRate.toFixed(1)} C</span>
                      </label>
                      <input
                        id="slider-cRate"
                        type="range" name="cRate" value={params.cRate} onChange={handleParamChange}
                        min="0.2" max="5.0" step="0.1"
                        className="w-full cursor-pointer h-2 rounded-lg"
                      />
                      <p className="text-[11px] mt-1 flex justify-between" style={{ color: 'var(--text-muted)' }}>
                        <span>Load current:</span>
                        <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{I_load.toFixed(1)} A ({currentEval.cellCurrentA.toFixed(1)} A/cell)</span>
                      </p>
                    </div>

                    <div>
                      <label htmlFor="slider-busbarRes" className="block text-xs font-medium mb-1 flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>Harness / Contactor R<sub>ext</sub></span>
                        <span className="font-mono font-bold" style={{ color: 'var(--steel)' }}>{params.busbarResistance.toFixed(1)} mΩ</span>
                      </label>
                      <input
                        id="slider-busbarRes"
                        type="range" name="busbarResistance" value={params.busbarResistance} onChange={handleParamChange}
                        min="0.5" max="10.0" step="0.5"
                        className="w-full cursor-pointer h-2 rounded-lg"
                      />
                    </div>

                    <div>
                      <label htmlFor="slider-ambientTemp" className="block text-xs font-medium mb-1 flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>Ambient Temperature (IMD Ref)</span>
                        <span className="font-mono font-bold" style={{ color: 'var(--warn-text)' }}>{params.ambientTemp}°C</span>
                      </label>
                      <input
                        id="slider-ambientTemp"
                        type="range" name="ambientTemp" value={params.ambientTemp} onChange={handleParamChange}
                        min="-10" max="55" step="1"
                        className="w-full cursor-pointer h-2 rounded-lg"
                      />
                    </div>

                    <div>
                      <label htmlFor="slider-bmsTempTrip" className="block text-xs font-medium mb-1 flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>BMS Over-Temp Trip</span>
                        <span className="font-mono font-bold" style={{ color: 'var(--fail-text)' }}>{params.bmsTempTrip}°C</span>
                      </label>
                      <input
                        id="slider-bmsTempTrip"
                        type="range" name="bmsTempTrip" value={params.bmsTempTrip} onChange={handleParamChange}
                        min="45" max="85" step="1"
                        className="w-full cursor-pointer h-2 rounded-lg"
                      />
                    </div>

                    <div>
                      <label htmlFor="slider-bmsVoltCutoff" className="block text-xs font-medium mb-1 flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>BMS Under-Volt (Per Cell)</span>
                        <span className="font-mono font-bold" style={{ color: 'var(--steel)' }}>{params.bmsVoltCutoff.toFixed(2)}V</span>
                      </label>
                      <input
                        id="slider-bmsVoltCutoff"
                        type="range" name="bmsVoltCutoff" value={params.bmsVoltCutoff} onChange={handleParamChange}
                        min="2.0" max="3.3" step="0.05"
                        className="w-full cursor-pointer h-2 rounded-lg"
                      />
                    </div>

                    <div className="ui-well p-3.5 rounded-lg text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Pack Internal Res (DCIR+Bus):</span>
                        <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{totalResistance.toFixed(2)} mΩ</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Active Heat Gen (Q = I²R):</span>
                        <span className="font-mono font-semibold" style={{ color: 'var(--fail-text)' }}>{qGen.toFixed(1)} W</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Thermal R<sub>th</sub> &amp; τ:</span>
                        <span className="font-mono" style={{ color: 'var(--accent-text)' }}>{rTh.toFixed(2)} K/W · {Math.round(tauSec)} s</span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Simulation Outputs (Span 8) */}
                <div className="md:col-span-8 ui-card rounded-xl p-6 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b ui-divider pb-3 mb-4">
                    <h2 className="text-lg font-semibold flex items-center" style={{ color: 'var(--text-primary)' }}>
                      <Zap className="w-5 h-5 mr-2" style={{ color: 'var(--accent)' }} />
                      {params.simMode === 'charge' ? 'CC-CV Charge Profile' : params.simMode === 'wmtc' ? 'WMTC Scooter Duty Cycle Profile' : 'Transient Discharge Cycle Profile'}
                    </h2>
                  </div>

                  {simLast && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {simStop && (
                        <div
                          className={`text-xs px-3 py-1.5 rounded-lg border flex items-center ${
                            simStop.tone === 'bad'
                              ? 'ui-status-fail'
                              : simStop.tone === 'volt'
                              ? 'ui-status-info'
                              : 'ui-status-pass'
                          }`}
                        >
                          {simStop.text}
                        </div>
                      )}
                      {currentEval.cellCurrentA > cell.maxContDischargeA && (
                        <div className="ui-status-warn text-xs px-3 py-1.5 rounded-lg border flex items-center">
                          Datasheet warning: cell current ({currentEval.cellCurrentA.toFixed(1)} A) exceeds the {cell.fullName} continuous rating ({cell.maxContDischargeA} A).
                        </div>
                      )}
                    </div>
                  )}

                  {simStats && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                      {[
                        {
                          label: 'Runtime',
                          value: `${simStats.runtimeMin.toFixed(1)} min`,
                          sub: params.simMode === 'charge' ? 'CC-CV charge' : params.simMode === 'wmtc' ? 'WMTC urban cycle' : `Constant ${params.cRate.toFixed(1)} C`,
                          bad: false
                        },
                        {
                          label: params.simMode === 'charge' ? 'Energy added' : 'Energy delivered',
                          value: `${Math.round(simStats.energyWh).toLocaleString()} Wh`,
                          sub: params.simMode === 'charge' ? `10% → ${simLast.soc.toFixed(0)}% charge` : `Down to ${simLast.soc.toFixed(1)}% charge`,
                          bad: false
                        },
                        {
                          label: params.simMode === 'charge' ? 'Highest voltage' : 'Lowest voltage',
                          value: `${(params.simMode === 'charge' ? simStats.maxV : simStats.minV).toFixed(1)} V`,
                          sub: params.simMode === 'charge' ? `Max ${(seriesCount * cell.vMax).toFixed(1)} V` : `Cutoff ${simCutoffV.toFixed(1)} V`,
                          bad: false
                        },
                        {
                          label: 'Peak temperature',
                          value: `${simStats.peakTemp.toFixed(1)} °C`,
                          sub: `Limit ≤ ${simTempLimit} °C`,
                          bad: simStats.peakTemp > simTempLimit
                        }
                      ].map(k => (
                        <div key={k.label} className="ui-well rounded-lg p-3">
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{k.label}</p>
                          <p className="text-xl font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{k.value}</p>
                          <p className="text-[11px] mt-0.5" style={{ color: k.bad ? 'var(--fail-text)' : 'var(--text-muted)' }}>{k.sub}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {simData.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed ui-divider rounded-lg ui-well min-h-[340px]" style={{ color: 'var(--text-muted)' }}>
                      <Activity className="w-12 h-12 mb-3 opacity-30" />
                      <p className="text-sm">Adjust parameters and click "Run Transient Simulation"</p>
                      <p className="text-xs mt-1">Supports Constant C-Rate, UNECE WMTC Urban Cycle, and CC-CV Fast Charging</p>
                    </div>
                  ) : (
                    <div className="h-[390px] w-full relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={simData} margin={{ top: 8, right: 8, left: 4, bottom: 28 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartPalette.grid} />
                          <XAxis
                            dataKey="time" type="number" domain={[0, simTimeEnd]} ticks={simTimeTicks}
                            tick={{ fill: chartPalette.tick, fontSize: 11 }} stroke={chartPalette.grid} tickLine={false}
                            label={{ value: 'Time (min)', position: 'insideBottom', offset: -14, fill: chartPalette.tick, fontSize: 11 }}
                          />
                          <YAxis
                            yAxisId="left" domain={[simVLow, simVHigh]} allowDecimals={false} width={56}
                            tick={{ fill: chartPalette.tick, fontSize: 11 }} tickLine={false} axisLine={false}
                            label={{ value: 'Pack voltage (V)', angle: -90, position: 'insideLeft', fill: chartPalette.tick, fontSize: 11, style: { textAnchor: 'middle' } }}
                          />
                          <YAxis
                            yAxisId="right" orientation="right" domain={[simTLow, simTHigh]} allowDecimals={false} width={56}
                            tick={{ fill: chartPalette.tick, fontSize: 11 }} tickLine={false} axisLine={false}
                            label={{ value: 'Temperature (°C)', angle: 90, position: 'insideRight', fill: chartPalette.tick, fontSize: 11, style: { textAnchor: 'middle' } }}
                          />
                          <Tooltip
                            contentStyle={{ backgroundColor: chartPalette.tooltipBg, border: `1px solid ${chartPalette.tooltipBorder}`, color: chartPalette.tooltipText, fontSize: '12px', borderRadius: '8px' }}
                            labelFormatter={(value) => `Time: ${value} min`}
                          />
                          <Legend verticalAlign="top" height={30} wrapperStyle={{ color: chartPalette.tick, fontSize: '12px' }} />
                          {simShowCutoff && (
                            <ReferenceLine
                              yAxisId="left" y={simCutoffV} stroke={chartPalette.tick} strokeDasharray="5 4"
                              label={{ value: `Cutoff ${simCutoffV.toFixed(1)} V`, position: 'insideBottomLeft', fill: chartPalette.tick, fontSize: 11 }}
                            />
                          )}
                          <ReferenceLine
                            yAxisId="right" y={simTempLimit} stroke={chartPalette.rust} strokeDasharray="5 4"
                            label={{ value: `Temp limit ${simTempLimit} °C`, position: 'insideTopLeft', fill: chartPalette.rust, fontSize: 11 }}
                          />
                          <Line yAxisId="left" type="monotone" dataKey="voltage" name="Pack voltage (V)" stroke={chartPalette.steel} strokeWidth={2.2} dot={false} isAnimationActive={false} />
                          <Line yAxisId="right" type="monotone" dataKey="temperature" name="Pack temperature (°C)" stroke={chartPalette.copper} strokeWidth={2.2} dot={false} isAnimationActive={false} />
                          <ReferenceDot
                            yAxisId="left" x={simLast.time} y={simLast.voltage} r={5} fill={chartPalette.steel} stroke={chartPalette.tooltipBg} strokeWidth={2}
                            label={{ value: `${Math.round(simLast.time)} min`, position: 'top', fill: chartPalette.tick, fontSize: 11 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {simData.length > 0 && (
                    <div className="mt-5 pt-4 border-t ui-divider space-y-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>
                          <span>End-of-Run State of Charge (SOC)</span>
                          <span className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>{simData[simData.length - 1].soc.toFixed(1)}% SOC</span>
                        </div>
                        <div className="w-full ui-well rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-2.5 transition-all duration-300 rounded-full"
                            style={{
                              width: `${simData[simData.length - 1].soc}%`,
                              backgroundColor: simData[simData.length - 1].soc > 25 ? chartPalette.pine : chartPalette.copper
                            }}
                          />
                        </div>
                      </div>
                      <div className={`grid ${isScooter ? 'grid-cols-3' : 'grid-cols-2'} gap-3 text-xs font-mono ui-well p-3 rounded-lg`}>
                        {isScooter && (
                          <div>
                            <span className="block font-sans" style={{ color: 'var(--text-muted)' }}>Range / swap:</span>
                            <strong style={{ color: 'var(--pass-text)' }}>{appMetrics.perf.value}</strong>{' '}
                            <span style={{ color: 'var(--text-muted)' }}>({appMetrics.perf.sub})</span>
                          </div>
                        )}
                        <div>
                          <span className="block font-sans" style={{ color: 'var(--text-muted)' }}>{appMetrics.unitCost.label}:</span>
                          <strong style={{ color: 'var(--accent-text)' }}>{appMetrics.unitCost.value}</strong>
                        </div>
                        <div>
                          <span className="block font-sans" style={{ color: 'var(--text-muted)' }}>Cell OCV Curve Model:</span>
                          <strong style={{ color: 'var(--text-primary)' }}>{cell.family} Piecewise Lookup</strong>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 4: TRACEABILITY, DATASHEETS, ASSUMPTIONS & BENCH VALIDATION
             ===================================================================== */}
          {activeTab === 'traceability' && (
            <div className="space-y-6">
              <div className="ui-card rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b ui-divider ui-well flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Application Requirement &amp; Traceability Matrix
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Evaluated for {config.application} at stated reference conditions (1C, 25°C) with linked model evidence
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>{config.designSelection}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase ui-well border-b ui-divider" style={{ color: 'var(--text-secondary)' }}>
                      <tr>
                        <th className="px-4 py-3">Req ID</th>
                        <th className="px-4 py-3">Requirement &amp; Stated Condition</th>
                        <th className="px-4 py-3">Target</th>
                        <th className="px-4 py-3">Linked Subsystem &amp; Model</th>
                        <th className="px-4 py-3">Verified Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y ui-divider text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <tr>
                        <td className="px-4 py-3.5 font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>REQ-001</td>
                        <td className="px-4 py-3.5 font-medium" style={{ color: 'var(--text-primary)' }}>Nominal Bus Voltage Window ({config.application})</td>
                        <td className="px-4 py-3.5 font-mono">{appProfile.vMinReq}V – {appProfile.vMaxReq}V</td>
                        <td className="px-4 py-3.5">Series Count ({seriesCount}S) × {cell.voltage}V ({cell.fullName})</td>
                        <td className="px-4 py-3.5 font-mono">
                          {packVoltage >= appProfile.vMinReq && packVoltage <= appProfile.vMaxReq ?
                            <span className="ui-status-pass px-2 py-1 rounded border font-bold">✓ PASS ({packVoltage.toFixed(1)}V)</span> :
                            <span className="ui-status-fail px-2 py-1 rounded border font-bold">✗ FAIL ({packVoltage.toFixed(1)}V)</span>}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3.5 font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>REQ-002</td>
                        <td className="px-4 py-3.5 font-medium" style={{ color: 'var(--text-primary)' }}>Thermal Safety @ Stated 1C Discharge (25°C Ambient)</td>
                        <td className="px-4 py-3.5 font-mono">≤ {appProfile.maxTemp1CCelsius.toFixed(0)}°C</td>
                        <td className="px-4 py-3.5">Size-scaled R<sub>th</sub> ({rTh.toFixed(2)} K/W), τ={Math.round(tauSec)}s ({config.cooling})</td>
                        <td className="px-4 py-3.5 font-mono">
                          {tempAtStated1C <= appProfile.maxTemp1CCelsius ?
                            <span className="ui-status-pass px-2 py-1 rounded border font-bold">✓ PASS ({tempAtStated1C.toFixed(1)}°C @1C)</span> :
                            <span className="ui-status-fail px-2 py-1 rounded border font-bold">✗ FAIL ({tempAtStated1C.toFixed(1)}°C @1C)</span>}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3.5 font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>REQ-003</td>
                        <td className="px-4 py-3.5 font-medium" style={{ color: 'var(--text-primary)' }}>Minimum Usable Energy @ 1C (Net of DoD, Sag &amp; Cutoff)</td>
                        <td className="px-4 py-3.5 font-mono">≥ {appProfile.usableEnergyMinWh} Wh</td>
                        <td className="px-4 py-3.5">{packEnergyWh.toFixed(0)}Wh gross × {(currentEval.bms.dodWindow * 100).toFixed(0)}% DoD × η<sub>disch</sub>arge</td>
                        <td className="px-4 py-3.5 font-mono">
                          {usableEnergyAt1CWh >= appProfile.usableEnergyMinWh ?
                            <span className="ui-status-pass px-2 py-1 rounded border font-bold">✓ PASS ({usableEnergyAt1CWh.toFixed(0)}Wh)</span> :
                            <span className="ui-status-fail px-2 py-1 rounded border font-bold">✗ FAIL ({usableEnergyAt1CWh.toFixed(0)}Wh)</span>}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3.5 font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>REQ-004</td>
                        <td className="px-4 py-3.5 font-medium" style={{ color: 'var(--text-primary)' }}>Module Mass &amp; Packaging Envelope</td>
                        <td className="px-4 py-3.5 font-mono">≤ {appProfile.maxMassKg} kg</td>
                        <td className="px-4 py-3.5">Bottom-up BOM mass ({packVolumeLiters.toFixed(1)} L · {lengthMm}×{widthMm}×{heightMm} mm)</td>
                        <td className="px-4 py-3.5 font-mono">
                          {totalMassEst <= appProfile.maxMassKg ?
                            <span className="ui-status-pass px-2 py-1 rounded border font-bold">✓ PASS ({totalMassEst.toFixed(2)}kg)</span> :
                            <span className="ui-status-fail px-2 py-1 rounded border font-bold">✗ FAIL ({totalMassEst.toFixed(2)}kg)</span>}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3.5 font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>REQ-005</td>
                        <td className="px-4 py-3.5 font-medium" style={{ color: 'var(--text-primary)' }}>CC-CV Fast-Charge Time (10–90% SOC Without Plating)</td>
                        <td className="px-4 py-3.5 font-mono">≤ {appProfile.maxChargeTimeMin} min</td>
                        <td className="px-4 py-3.5">Datasheet Max Charge {cell.maxChargeA}A/cell ({currentEval.maxSafeChargeC.toFixed(2)}C)</td>
                        <td className="px-4 py-3.5 font-mono">
                          {chargeTimeMinutes <= appProfile.maxChargeTimeMin ?
                            <span className="ui-status-pass px-2 py-1 rounded border font-bold">✓ PASS ({chargeTimeMinutes} min)</span> :
                            <span className="ui-status-fail px-2 py-1 rounded border font-bold">✗ FAIL ({chargeTimeMinutes} min)</span>}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3.5 font-mono font-semibold" style={{ color: 'var(--accent-text)' }}>REQ-006</td>
                        <td className="px-4 py-3.5 font-medium" style={{ color: 'var(--text-primary)' }}>AIS-156 Rev 3 Thermal Gap &amp; Multi-NTC BMS Protection</td>
                        <td className="px-4 py-3.5 font-mono">≥ 2mm gap &amp; ≥ 4 NTC</td>
                        <td className="px-4 py-3.5">{config.spacing} + {config.bmsTier}</td>
                        <td className="px-4 py-3.5 font-mono">
                          {currentEval.spacing.ais156Pass && currentEval.bms.ais156Compliant ?
                            <span className="ui-status-pass px-2 py-1 rounded border font-bold">✓ PASS (AIS-156 Aligned)</span> :
                            <span className="ui-status-warn px-2 py-1 rounded border font-bold">⚠ NON-COMPLIANT</span>}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="ui-card rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b ui-divider ui-well">
                  <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Reconciled Cell Datasheet Register &amp; Provenance
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="uppercase ui-well border-b ui-divider" style={{ color: 'var(--text-secondary)' }}>
                      <tr>
                        <th className="px-4 py-2.5">Cell Model</th>
                        <th className="px-4 py-2.5">Nom V / Ah</th>
                        <th className="px-4 py-2.5">AC IR (1kHz) vs DCIR</th>
                        <th className="px-4 py-2.5">Cont. Discharge / Max Chg</th>
                        <th className="px-4 py-2.5">Mass &amp; Dimensions</th>
                        <th className="px-4 py-2.5">Volume vs Retail ({currencySymbol})</th>
                        <th className="px-4 py-2.5">Datasheet Provenance &amp; Test Basis</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y ui-divider font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {Object.values(CELL_LIBRARY).map(c => (
                        <tr key={c.id} style={c.id === config.cellChemistry ? { backgroundColor: 'var(--accent-tint)' } : undefined}>
                          <td className="px-4 py-2.5 font-sans font-bold" style={{ color: 'var(--text-primary)' }}>{c.fullName}</td>
                          <td className="px-4 py-2.5">{c.voltage}V · {c.capacity}Ah</td>
                          <td className="px-4 py-2.5">{c.irAcMohm}mΩ AC / <strong style={{ color: 'var(--accent-text)' }}>{c.irDcMohm}mΩ DC</strong></td>
                          <td className="px-4 py-2.5">{c.maxContDischargeA}A dchg / {c.maxChargeA}A chg</td>
                          <td className="px-4 py-2.5">{(c.mass * 1000).toFixed(0)}g ({c.diameterMm}×{c.heightMm}mm)</td>
                          <td className="px-4 py-2.5">{money(c.costVolume, 2, 0)} vol / {money(c.costRetail, 2, 0)} ret</td>
                          <td className="px-4 py-2.5 font-sans">{c.provenance}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="ui-card rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold flex items-center border-b ui-divider pb-2" style={{ color: 'var(--text-primary)' }}>
                    {currency === 'INR'
                      ? <IndianRupee className="w-5 h-5 mr-2" style={{ color: 'var(--pass-text)' }} />
                      : <DollarSign className="w-5 h-5 mr-2" style={{ color: 'var(--pass-text)' }} />}
                    Throughput Cost &amp; Full LCOS Breakdown
                  </h2>
                  <div className="ui-well p-3.5 rounded-lg text-xs font-mono space-y-1" style={{ color: 'var(--text-secondary)' }}>
                    <div>CapEx<sub>throughput</sub> = BOM_Cost / (E<sub>usable,1C</sub> × Cycles<sub>eff</sub> × η<sub>disch</sub>)</div>
                    <div>LCOS<sub>full</sub> = (BOM_Cost × 1.08_O&amp;M) / E<sub>throughput</sub> + ({money(0.09, 2, 1)}C<sub>tariff</sub> / η<sub>RTE</sub>)</div>
                  </div>
                  <ul className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <li className="flex justify-between"><span>Pack BOM Cost ({costBasis} basis):</span> <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>{money(totalCostEst, 2, 0)} ({money(packCostPerKWh)}/kWh)</strong></li>
                    <li className="flex justify-between"><span>Usable Energy @ 1C ({(currentEval.bms.dodWindow * 100).toFixed(0)}% DoD):</span> <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>{(usableEnergyAt1CWh / 1000).toFixed(3)} kWh</strong></li>
                    <li className="flex justify-between"><span>Temp-Adjusted Cycle Life (to 80% SOH):</span> <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>{effectiveCycles} cycles</strong></li>
                    <li className="flex justify-between border-t ui-divider pt-2">
                      <span style={{ color: 'var(--accent-text)' }}>CapEx per kWh Throughput:</span>
                      <strong className="font-mono text-sm" style={{ color: 'var(--accent-text)' }}>{money(lcos, 4, 2)} / kWh</strong>
                    </li>
                    <li className="flex justify-between">
                      <span style={{ color: 'var(--pass-text)' }}>Full Levelized Cost (incl. Electricity &amp; O&amp;M):</span>
                      <strong className="font-mono text-sm" style={{ color: 'var(--pass-text)' }}>{money(fullLcosPerKWh, 4, 2)} / kWh</strong>
                    </li>
                  </ul>
                </div>

                <div className="ui-card rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold border-b ui-divider pb-2" style={{ color: 'var(--text-primary)' }}>
                    Assumptions Register, Limitations &amp; Safe Bench Protocol
                  </h2>
                  <ul className="space-y-2.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <li><strong style={{ color: 'var(--accent-text)' }}>Thermal Assumptions:</strong> Lumped thermal capacitance C<sub>th</sub> = m · c<sub>p</sub> (c<sub>p</sub> ≈ 910–980 J/kg·K). Convection coefficients h between 6.5 and 145 W/m²K are textbook engineering values requiring empirical calibration.</li>
                    <li><strong style={{ color: 'var(--warn-text)' }}>External Reference Datasets:</strong> Single-cell fade and thermal rise shape benchmarked against <span className="underline">NASA Ames PCoE 18650 Dataset</span> and <span className="underline">Sandia Battery Archive</span>; ambient range anchored to <span className="underline">IMD Gridded Daily Max Temperature</span>; regulatory rules mapped to <span className="underline">AIS-156 Amendment 3</span>.</li>
                    <li><strong style={{ color: 'var(--pass-text)' }}>Recommended Next Step (Safe Low-Voltage Bench Experiment):</strong> Assemble a scaled <strong>4S2P (≤16.8V)</strong> sub-module inside a vermiculite/sand fireproof tray with a 15A inline blade fuse, 4× 10kΩ NTC thermistors (center vs edge cells), and a current-limited electronic load at 0.5C/1C to measure empirical R<sub>th</sub> and τ within a strict 0–45°C attended window.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 5: BATTERY CYCLE LIFE & FLEET ECONOMICS
             ===================================================================== */}
          {activeTab === 'lifecycle' && (() => {
            const m = appMetrics;
            const u = m.u;
            const usableKwh = m.usableKwh;

            const maxCycPlot = Math.max(
              evalBaseline.effectiveCycles,
              evalOptionA.effectiveCycles,
              evalOptionB.effectiveCycles,
              1000
            );
            const stepCyc = Math.max(100, Math.round(maxCycPlot / 12 / 50) * 50);
            const sohCurve = [];
            for (let c = 0; c <= maxCycPlot + stepCyc; c += stepCyc) {
              const sohAt = (effCyc) => parseFloat(Math.max(65, 100 - 20 * (c / Math.max(1, effCyc))).toFixed(1));
              sohCurve.push({
                cycles: c,
                Baseline: sohAt(evalBaseline.effectiveCycles),
                OptionA: sohAt(evalOptionA.effectiveCycles),
                OptionB: sohAt(evalOptionB.effectiveCycles)
              });
            }

            return (
              <div className="space-y-6">
                <div className="ui-card rounded-xl grid grid-cols-2 md:grid-cols-4 divide-x ui-divider">
                  <div className="p-5">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Temp-adjusted cycle life</p>
                    <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{effectiveCycles.toLocaleString()} cycles</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>To 80% SOH @ {steadyPeakTemp.toFixed(1)} °C peak</p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Service lifetime</p>
                    <p className="text-2xl font-bold mt-1" style={{ color: 'var(--pass-text)' }}>{m.lifeYears.toFixed(1)} years</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>At {swapsPerDay.toFixed(1)} {u.perDayUnit} ({m.annualUsage})</p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.costPerCycleLabel}</p>
                    <p className="text-2xl font-bold mt-1" style={{ color: 'var(--accent-text)' }}>{money(m.costPerCycleUsd, 2, 1)}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{m.costPerCycleSub}</p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.card4.label}</p>
                    <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{m.card4.value}</p>
                    <p
                      className="text-xs mt-1"
                      style={{
                        color: m.card4.tone === 'good'
                          ? 'var(--pass-text)'
                          : m.card4.tone === 'bad'
                          ? 'var(--fail-text)'
                          : 'var(--text-muted)'
                      }}
                    >
                      {m.card4.sub}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-4 ui-card rounded-xl p-6 space-y-5">
                    <h2 className="text-base font-semibold border-b ui-divider pb-2" style={{ color: 'var(--text-primary)' }}>
                      Duty &amp; Lifecycle Parameters
                    </h2>

                    <div>
                      <label htmlFor="slider-swapsPerDay" className="block text-sm font-medium mb-1 flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>{u.perDayLabel}</span>
                        <span className="font-mono font-bold" style={{ color: 'var(--pass-text)' }}>{swapsPerDay.toFixed(1)} {u.perDayUnit}</span>
                      </label>
                      <input
                        id="slider-swapsPerDay"
                        type="range"
                        min={u.min}
                        max={u.max}
                        step={u.step}
                        value={swapsPerDay}
                        onChange={(e) => setSwapsPerDay(parseFloat(e.target.value))}
                        className="w-full cursor-pointer h-2 rounded-lg"
                      />
                      <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>{u.hint}</p>
                    </div>

                    <div className="ui-well p-4 rounded-lg space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Active Chemistry:</span>
                        <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{cell.fullName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Datasheet Base Cycles:</span>
                        <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{cell.cycles.toLocaleString()} cycles</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Thermal Ageing Derating:</span>
                        <span className="font-mono" style={{ color: 'var(--warn-text)' }}>
                          -{Math.round((1 - effectiveCycles / Math.max(1, cell.cycles)) * 100)}% (@ {steadyPeakTemp.toFixed(1)}°C)
                        </span>
                      </div>
                      <div className="flex justify-between border-t ui-divider pt-2">
                        <span style={{ color: 'var(--text-muted)' }}>Lifetime Energy Delivered:</span>
                        <span className="font-mono font-bold" style={{ color: 'var(--accent-text)' }}>
                          {Math.round(usableKwh * effectiveCycles * 0.95).toLocaleString()} kWh
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-8 ui-card rounded-xl p-6">
                    <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                      State-of-Health (SOH) Cycle Retention Comparison
                    </h2>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                      Projected capacity retention down to the 80% end-of-first-life retirement threshold
                    </p>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={sohCurve} margin={{ top: 10, right: 20, left: 0, bottom: 15 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} />
                          <XAxis
                            dataKey="cycles"
                            tick={{ fill: chartPalette.tick, fontSize: 11 }}
                            label={{ value: 'Charge / Discharge Cycles', position: 'insideBottom', offset: -8, fill: chartPalette.tick, fontSize: 11 }}
                          />
                          <YAxis
                            domain={[70, 100]}
                            unit="%"
                            tick={{ fill: chartPalette.tick, fontSize: 11 }}
                          />
                          <Tooltip
                            contentStyle={{ backgroundColor: chartPalette.tooltipBg, border: `1px solid ${chartPalette.tooltipBorder}`, color: chartPalette.tooltipText, fontSize: '12px', borderRadius: '8px' }}
                            formatter={(val) => [`${val}% SOH`, '']}
                            labelFormatter={(c) => `${c} Cycles`}
                          />
                          <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: '12px' }} />
                          <ReferenceLine
                            y={80}
                            stroke={chartPalette.rust}
                            strokeDasharray="5 4"
                            label={{ value: '80% SOH Retirement Limit', position: 'insideBottomLeft', fill: chartPalette.rust, fontSize: 11 }}
                          />
                          <Line type="monotone" dataKey="Baseline" name={`Baseline (${evalBaseline.design.cellChemistry})`} stroke={chartPalette.slate} strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="OptionA" name={`Option A (${evalOptionA.design.cellChemistry})`} stroke={chartPalette.steel} strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="OptionB" name={`Option B (${evalOptionB.design.cellChemistry})`} stroke={chartPalette.pine} strokeWidth={2.5} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="ui-card rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b ui-divider ui-well">
                    <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Side-by-Side Lifecycle &amp; Economics ({swapsPerDay.toFixed(1)} {u.perDayUnit})
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="uppercase ui-well border-b ui-divider" style={{ color: 'var(--text-secondary)' }}>
                        <tr>
                          <th className="px-4 py-3">Design Option</th>
                          <th className="px-4 py-3">Effective Cycles</th>
                          <th className="px-4 py-3">Service Life</th>
                          <th className="px-4 py-3">{m.perf.label}</th>
                          <th className="px-4 py-3">Cost / {u.cycleNoun}</th>
                          <th className="px-4 py-3">{m.unitCost.label}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y ui-divider font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {[
                          { label: 'Baseline', ev: evalBaseline },
                          { label: 'Option A', ev: evalOptionA },
                          { label: 'Option B (LFP)', ev: evalOptionB }
                        ].map(({ label, ev }) => {
                          const mm = getAppMetrics(application, ev, swapsPerDay, money);
                          return (
                            <tr key={label}>
                              <td className="px-4 py-3 font-sans font-bold" style={{ color: 'var(--text-primary)' }}>
                                {label} ({ev.seriesCount}S{ev.parallelCount}P {ev.design.cellChemistry})
                              </td>
                              <td className="px-4 py-3">{ev.effectiveCycles.toLocaleString()} cyc</td>
                              <td className="px-4 py-3 font-bold" style={{ color: 'var(--pass-text)' }}>{mm.lifeYears.toFixed(1)} yrs</td>
                              <td className="px-4 py-3">{mm.perf.value}</td>
                              <td className="px-4 py-3 font-bold" style={{ color: 'var(--accent-text)' }}>{money(mm.costPerCycleUsd, 2, 1)}</td>
                              <td className="px-4 py-3">{mm.unitCost.value}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* GUIDED NEXT STEP BAR */}
          {(() => {
            const nextSteps = {
              workbench: { nextId: 'tradeoff', label: 'Next: Compare options →', hint: 'See how Baseline, Option A, and Option B trade off mass, cost, and safety.' },
              tradeoff: { nextId: 'bms', label: 'Next: Run simulation →', hint: 'Test voltage sag and temperature rise under constant C-rate, WMTC, or fast-charge.' },
              bms: { nextId: 'traceability', label: 'Next: Review evidence →', hint: 'Inspect requirements matrix, cell provenance, and safe bench validation steps.' },
              traceability: { nextId: 'lifecycle', label: 'Next: Check cycle life →', hint: 'Estimate SOH degradation, service lifetime, and operating cost.' },
              lifecycle: { nextId: 'workbench', label: 'Back to Design →', hint: 'Refine your configuration or export the final engineering report.' }
            };
            const step = nextSteps[activeTab];
            if (!step) return null;
            return (
              <div className="ui-card rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{step.hint}</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(step.nextId);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="ui-btn-primary px-4 py-2 rounded-lg text-xs shrink-0"
                >
                  {step.label}
                </button>
              </div>
            );
          })()}
        </div>
      </main>

      {/* FOOTER */}
      <footer className="px-6 py-4 text-center text-[11px] border-t ui-divider" style={{ color: 'var(--text-muted)' }}>
        Estimates from a simplified model; not a substitute for {/scooter/i.test(config.application) ? 'AIS-156' : appProfile.safetyStandard} testing.
        {currency === 'INR' ? ` Costs converted at ₹${USD_TO_INR} per US$.` : ''}
      </footer>

      {/* LEGACY MODE INFO POP-UP */}
      {showLegacyInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowLegacyInfo(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="legacy-title"
            onClick={(e) => e.stopPropagation()}
            className="ui-card rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase ui-badge-warn">Legacy mode</span>
              <h3 id="legacy-title" className="text-lg font-bold mt-2" style={{ color: 'var(--text-primary)' }}>
                Quick, simplified estimates
              </h3>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Legacy mode is useful for fast first-pass sizing and comparing against the Physics-Corrected model.
            </p>
            <ul className="text-xs space-y-1.5 list-disc pl-5" style={{ color: 'var(--text-secondary)' }}>
              <li>Heat flow uses one fixed value per cooling type, not the pack's size.</li>
              <li>Usable energy equals full nominal energy (no DoD window, voltage sag, or cut-off loss).</li>
              <li>Mass = cells × 1.35. Cost = retail cell prices plus a flat {money(150)}.</li>
            </ul>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Numbers are usually optimistic. Use Physics-Corrected for final design decisions.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => { setModelMode('physics'); setShowLegacyInfo(false); }}
                className="ui-btn-secondary px-3 py-1.5 rounded-lg text-xs"
              >
                Switch back to Physics
              </button>
              <button
                type="button"
                onClick={() => setShowLegacyInfo(false)}
                className="ui-btn-primary px-3.5 py-1.5 rounded-lg text-xs"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STRUCTURED REPORT MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="ui-card rounded-xl max-w-3xl w-full p-6 space-y-4 max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b ui-divider pb-3">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Traceable Engineering Report</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Structured specification summary</p>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="ui-btn-secondary px-3 py-1 rounded-lg text-xs"
              >
                Close
              </button>
            </div>
            <pre className="flex-1 overflow-y-auto ui-well rounded-lg p-4 text-xs font-mono whitespace-pre-wrap" style={{ color: 'var(--text-primary)' }}>
              {buildStructuredReportText()}
            </pre>
          </div>
        </div>
      )}

      {/* QUICK START GUIDE MODAL */}
      {showWelcomeGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={closeWelcomeGuide}
        >
          <div
            className="ui-card w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b ui-divider">
              <div>
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                  AlchoCells · Quick Start Guide
                </span>
                <h2 className="mt-1 text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  How to Design &amp; Validate Your Battery Pack
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Follow the 5 tabs from left to right to configure, compare, simulate, and export a compliant pack.
                </p>
              </div>
              <button
                type="button"
                onClick={closeWelcomeGuide}
                aria-label="Close guide"
                className="ui-btn-secondary rounded-lg px-2.5 py-1 text-sm font-medium"
              >
                ✕
              </button>
            </div>

            <div className="px-6 py-5 space-y-3 max-h-[65vh] overflow-y-auto text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  [
                    '1. Design — Build & Fix Rules',
                    'Pick your target vehicle, cell chemistry, Series/Parallel count, busbars, cooling, and BMS. Watch the top KPI strip and fix any flagged rule alerts.',
                  ],
                  [
                    '2. Compare — Trade-Offs & Pareto',
                    'Place your Baseline next to Option A and Option B to weigh energy, peak temperature, mass, charge time, and pack cost side by side.',
                  ],
                  [
                    '3. Simulate — Thermal & Drive Cycles',
                    'Run transient discharge, WMTC urban drive cycles, and fast-charge profiles to verify cell hotspot temperatures stay below trip limits.',
                  ],
                  [
                    '4. Evidence — Standards & Datasheets',
                    'Inspect the AIS-156 / NITI Aayog compliance matrix, cell datasheet parameters, and physics assumptions behind every calculation.',
                  ],
                ].map(([title, body]) => (
                  <div key={title} className="ui-well p-3.5 rounded-xl">
                    <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</div>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{body}</p>
                  </div>
                ))}

                <div className="sm:col-span-2 ui-well p-3.5 rounded-xl">
                  <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    5. Lifetime — Degradation &amp; Fleet Economics
                  </div>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Adjust daily swaps/cycles to project State-of-Health (SOH) fade, cycle life, and total cost per kWh over fleet operation.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl border text-xs ui-status-info">
                <strong>Tip:</strong> Use the top bar to switch between <strong>Physics</strong> vs. <strong>Legacy</strong> models, toggle <strong>₹ INR / $ USD</strong>, or click <strong>Export PDF</strong> anytime to download a specification sheet.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t ui-divider">
              <label className="flex items-center gap-2 text-xs cursor-pointer select-none" style={{ color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                  className="rounded"
                />
                Don&apos;t show automatically on startup
              </label>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('workbench');
                  closeWelcomeGuide();
                }}
                className="ui-btn-primary px-4 py-2 rounded-lg text-xs"
              >
                Start Designing →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

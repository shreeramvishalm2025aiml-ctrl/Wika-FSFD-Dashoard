export type ShiftId = 'ALL' | 'SHIFT_A' | 'SHIFT_B' | 'SHIFT_C';
export type LineId = 'ALL' | 'LINE_1' | 'LINE_2' | 'LINE_3' | 'LINE_4';
export type NavTab = 'overview' | 'production' | 'machines' | 'quality' | 'inventory';

export type AndonStatus = 'RUNNING' | 'CHANGEOVER' | 'WARNING' | 'STOPPED';

export interface ProductionLine {
  id: Exclude<LineId, 'ALL'>;
  code: string;
  name: string;
  productFamily: string;
  status: AndonStatus;
  supervisor: string;
  taktTimeSec: number;
  actualCycleSec: number;
  targetUnits: number;
  actualUnits: number;
  scrapUnits: number;
  availability: number; // %
  performance: number;  // %
  quality: number;      // %
  oee: number;          // %
  smedChangeoverMin: number;
  activeAlert?: string;
}

export interface HourlyOutputPoint {
  hour: string;
  target: number;
  actual: number;
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  scrap: number;
}

export interface MachineAsset {
  id: string;
  name: string;
  lineId: Exclude<LineId, 'ALL'>;
  lineName: string;
  type: string;
  status: AndonStatus;
  utilization: number; // %
  tempC: number;
  tempLimitC: number;
  vibrationMmS: number;
  vibrationLimitMmS: number;
  pressureBar: number;
  powerKw: number;
  mtbfHours: number;
  mttrMin: number;
  nextPmHours: number;
  downtimeTodayMin: number;
  lastFaultReason: string;
}

export interface DowntimeReason {
  reason: string;
  category: 'Availability' | 'Performance' | 'Setup/SMED' | 'Quality';
  minutes: number;
  occurrences: number;
}

export interface SpcPoint {
  sample: string;
  value: number; // calibration offset in mbar
  subgroupRange: number;
  outOfControl?: boolean;
}

export interface DefectParetoItem {
  code: string;
  defect: string;
  count: number;
  rpn: number; // FMEA Risk Priority Number
  pokaYokeLevel: string;
  capaStatus: 'Open' | 'Containment' | 'Verified';
}

export interface WorkOrder {
  id: string;
  sku: string;
  productName: string;
  customer: string;
  lineId: Exclude<LineId, 'ALL'>;
  shift: Exclude<ShiftId, 'ALL'>;
  qtyOrdered: number;
  qtyCompleted: number;
  status: 'Queued' | 'In Progress' | 'QC Hold' | 'Ready to Dispatch';
  priority: 'Standard' | 'Expedite' | 'AOG / Critical';
  dueTime: string;
  otifRisk: 'Low' | 'Medium' | 'High';
}

export interface KanbanMaterial {
  sku: string;
  name: string;
  location: string;
  onHand: number;
  minStock: number;
  maxStock: number;
  unit: string;
  daysOfCover: number;
  kanbanState: 'Healthy' | 'Pull Triggered' | 'Critical';
  supplierLeadDays: number;
}

export interface AndonEvent {
  id: string;
  timestamp: string;
  lineId: Exclude<LineId, 'ALL'>;
  machine: string;
  severity: 'Critical' | 'Warning' | 'Info';
  message: string;
  wasteType: string;
  owner: string;
  acknowledged: boolean;
}

export const INITIAL_LINES: ProductionLine[] = [
  {
    id: 'LINE_1',
    code: 'L1-PG',
    name: 'Line 1 · Bourdon Pressure Gauges',
    productFamily: '232.50 Stainless Gauges',
    status: 'RUNNING',
    supervisor: 'R. Deshmukh',
    taktTimeSec: 28,
    actualCycleSec: 26.8,
    targetUnits: 920,
    actualUnits: 894,
    scrapUnits: 6,
    availability: 95.4,
    performance: 94.8,
    quality: 99.3,
    oee: 89.8,
    smedChangeoverMin: 11,
  },
  {
    id: 'LINE_2',
    code: 'L2-PT',
    name: 'Line 2 · Piezo Transmitters',
    productFamily: 'S-20 Industrial Transmitters',
    status: 'WARNING',
    supervisor: 'A. Kulkarni',
    taktTimeSec: 34,
    actualCycleSec: 37.2,
    targetUnits: 760,
    actualUnits: 688,
    scrapUnits: 14,
    availability: 89.2,
    performance: 91.4,
    quality: 98.0,
    oee: 79.9,
    smedChangeoverMin: 18,
    activeAlert: 'Laser welder weld-head thermal drift (+3.4°C above baseline)',
  },
  {
    id: 'LINE_3',
    code: 'L3-CAL',
    name: 'Line 3 · Automated Calibration & Test',
    productFamily: 'Digital & Reference Gauges',
    status: 'RUNNING',
    supervisor: 'M. Nair',
    taktTimeSec: 42,
    actualCycleSec: 40.5,
    targetUnits: 610,
    actualUnits: 602,
    scrapUnits: 2,
    availability: 96.8,
    performance: 96.2,
    quality: 99.7,
    oee: 92.8,
    smedChangeoverMin: 9,
  },
  {
    id: 'LINE_4',
    code: 'L4-DS',
    name: 'Line 4 · Diaphragm Seals & Fill',
    productFamily: '990.10 Sanitary Diaphragm Seals',
    status: 'STOPPED',
    supervisor: 'S. Iyer',
    taktTimeSec: 50,
    actualCycleSec: 58.0,
    targetUnits: 510,
    actualUnits: 412,
    scrapUnits: 9,
    availability: 76.5,
    performance: 86.2,
    quality: 97.8,
    oee: 64.5,
    smedChangeoverMin: 24,
    activeAlert: 'Andon Jidoka Stop: Vacuum fill manifold pressure drop (< 0.12 bar)',
  },
];

export const HOURLY_OUTPUT: HourlyOutputPoint[] = [
  { hour: '06:00', target: 350, actual: 338, line1: 112, line2: 92, line3: 74, line4: 60, scrap: 4 },
  { hour: '07:00', target: 350, actual: 346, line1: 115, line2: 95, line3: 75, line4: 61, scrap: 3 },
  { hour: '08:00', target: 350, actual: 352, line1: 118, line2: 94, line3: 78, line4: 62, scrap: 2 },
  { hour: '09:00', target: 350, actual: 329, line1: 114, line2: 86, line3: 76, line4: 53, scrap: 5 },
  { hour: '10:00', target: 350, actual: 341, line1: 116, line2: 90, line3: 77, line4: 58, scrap: 4 },
  { hour: '11:00', target: 350, actual: 318, line1: 113, line2: 84, line3: 76, line4: 45, scrap: 6 },
  { hour: '12:00', target: 350, actual: 304, line1: 110, line2: 80, line3: 74, line4: 40, scrap: 4 },
  { hour: '13:00', target: 350, actual: 268, line1: 96, line2: 67, line3: 72, line4: 33, scrap: 3 },
];

export const INITIAL_MACHINES: MachineAsset[] = [
  {
    id: 'M-101',
    name: 'CNC Socket Turning Center #1',
    lineId: 'LINE_1',
    lineName: 'Line 1 · Bourdon Gauges',
    type: '5-Axis CNC Lathe',
    status: 'RUNNING',
    utilization: 94.2,
    tempC: 48.2,
    tempLimitC: 65,
    vibrationMmS: 1.4,
    vibrationLimitMmS: 3.5,
    pressureBar: 6.4,
    powerKw: 18.6,
    mtbfHours: 412,
    mttrMin: 14,
    nextPmHours: 64,
    downtimeTodayMin: 12,
    lastFaultReason: 'Bar feeder reload',
  },
  {
    id: 'M-102',
    name: 'Hydraulic Socket Crimper',
    lineId: 'LINE_1',
    lineName: 'Line 1 · Bourdon Gauges',
    type: 'Servo-Hydraulic Press',
    status: 'RUNNING',
    utilization: 91.5,
    tempC: 42.7,
    tempLimitC: 60,
    vibrationMmS: 1.1,
    vibrationLimitMmS: 3.0,
    pressureBar: 142.0,
    powerKw: 11.2,
    mtbfHours: 530,
    mttrMin: 11,
    nextPmHours: 118,
    downtimeTodayMin: 8,
    lastFaultReason: 'Routine die wipe',
  },
  {
    id: 'M-201',
    name: 'Fiber Laser Seam Welder #2',
    lineId: 'LINE_2',
    lineName: 'Line 2 · Piezo Transmitters',
    type: 'IPG 1.5kW Laser Cell',
    status: 'WARNING',
    utilization: 84.8,
    tempC: 59.4,
    tempLimitC: 62,
    vibrationMmS: 2.3,
    vibrationLimitMmS: 3.0,
    pressureBar: 4.8,
    powerKw: 22.9,
    mtbfHours: 245,
    mttrMin: 26,
    nextPmHours: 14,
    downtimeTodayMin: 31,
    lastFaultReason: 'Chiller coolant delta-T warning',
  },
  {
    id: 'M-202',
    name: 'Helium Mass-Spec Leak Tester',
    lineId: 'LINE_2',
    lineName: 'Line 2 · Piezo Transmitters',
    type: 'Hermeticity Chamber',
    status: 'RUNNING',
    utilization: 90.1,
    tempC: 27.4,
    tempLimitC: 40,
    vibrationMmS: 0.6,
    vibrationLimitMmS: 1.8,
    pressureBar: 0.01,
    powerKw: 4.8,
    mtbfHours: 610,
    mttrMin: 18,
    nextPmHours: 92,
    downtimeTodayMin: 14,
    lastFaultReason: 'Reference leak check',
  },
  {
    id: 'M-301',
    name: '16-Port Auto Calibration Bench',
    lineId: 'LINE_3',
    lineName: 'Line 3 · Calibration & Test',
    type: 'Pneumatic Pressure Controller',
    status: 'RUNNING',
    utilization: 96.4,
    tempC: 22.1,
    tempLimitC: 26,
    vibrationMmS: 0.3,
    vibrationLimitMmS: 1.0,
    pressureBar: 40.0,
    powerKw: 6.2,
    mtbfHours: 780,
    mttrMin: 9,
    nextPmHours: 145,
    downtimeTodayMin: 6,
    lastFaultReason: 'Zero-offset auto tare',
  },
  {
    id: 'M-302',
    name: 'Optical Dial Laser Etcher',
    lineId: 'LINE_3',
    lineName: 'Line 3 · Calibration & Test',
    type: 'UV Galvo Marker',
    status: 'CHANGEOVER',
    utilization: 88.0,
    tempC: 33.8,
    tempLimitC: 48,
    vibrationMmS: 0.7,
    vibrationLimitMmS: 1.5,
    pressureBar: 5.5,
    powerKw: 3.4,
    mtbfHours: 490,
    mttrMin: 12,
    nextPmHours: 78,
    downtimeTodayMin: 19,
    lastFaultReason: 'SMED fixture swap (bar -> psi dial)',
  },
  {
    id: 'M-401',
    name: 'Silicone Oil Vacuum Fill Station',
    lineId: 'LINE_4',
    lineName: 'Line 4 · Diaphragm Seals',
    type: 'High-Vacuum Degassing Cell',
    status: 'STOPPED',
    utilization: 68.2,
    tempC: 54.1,
    tempLimitC: 58,
    vibrationMmS: 3.8,
    vibrationLimitMmS: 3.2,
    pressureBar: 0.11,
    powerKw: 9.7,
    mtbfHours: 188,
    mttrMin: 38,
    nextPmHours: 4,
    downtimeTodayMin: 74,
    lastFaultReason: 'Rotary vane pump seal pressure loss',
  },
  {
    id: 'M-402',
    name: 'Diaphragm Hydro-Form Press',
    lineId: 'LINE_4',
    lineName: 'Line 4 · Diaphragm Seals',
    type: 'Precision Forming Press',
    status: 'RUNNING',
    utilization: 86.5,
    tempC: 44.0,
    tempLimitC: 60,
    vibrationMmS: 1.6,
    vibrationLimitMmS: 3.0,
    pressureBar: 210.0,
    powerKw: 15.1,
    mtbfHours: 365,
    mttrMin: 21,
    nextPmHours: 51,
    downtimeTodayMin: 22,
    lastFaultReason: '316L foil coil change',
  },
];

export const DOWNTIME_PARETO: DowntimeReason[] = [
  { reason: 'Vacuum manifold seal loss (M-401)', category: 'Availability', minutes: 74, occurrences: 2 },
  { reason: 'SMED Fixture & Dial Changeovers', category: 'Setup/SMED', minutes: 48, occurrences: 5 },
  { reason: 'Laser chiller thermal throttling', category: 'Performance', minutes: 31, occurrences: 3 },
  { reason: 'Foil / Bar stock replenishment wait', category: 'Availability', minutes: 22, occurrences: 4 },
  { reason: 'First-article calibration re-verify', category: 'Quality', minutes: 11, occurrences: 2 },
];

export const SPC_SERIES: SpcPoint[] = [
  { sample: 'S01', value: 0.04, subgroupRange: 0.08 },
  { sample: 'S02', value: -0.02, subgroupRange: 0.06 },
  { sample: 'S03', value: 0.07, subgroupRange: 0.09 },
  { sample: 'S04', value: 0.11, subgroupRange: 0.07 },
  { sample: 'S05', value: 0.03, subgroupRange: 0.05 },
  { sample: 'S06', value: -0.05, subgroupRange: 0.08 },
  { sample: 'S07', value: 0.02, subgroupRange: 0.04 },
  { sample: 'S08', value: 0.16, subgroupRange: 0.11 },
  { sample: 'S09', value: 0.24, subgroupRange: 0.14, outOfControl: true },
  { sample: 'S10', value: 0.08, subgroupRange: 0.07 },
  { sample: 'S11', value: -0.01, subgroupRange: 0.05 },
  { sample: 'S12', value: 0.03, subgroupRange: 0.06 },
  { sample: 'S13', value: -0.04, subgroupRange: 0.05 },
  { sample: 'S14', value: 0.01, subgroupRange: 0.04 },
];

export const SPC_LIMITS = {
  ucl: 0.20,
  cl: 0.03,
  lcl: -0.14,
  usl: 0.30,
  lsl: -0.30,
  cp: 1.64,
  cpk: 1.48,
  fpy: 98.89,
  dpmo: 1120,
  sigmaLevel: 4.55,
};

export const DEFECT_PARETO: DefectParetoItem[] = [
  {
    code: 'DF-01',
    defect: 'Diaphragm Laser Weld Micro-Porosity',
    count: 14,
    rpn: 168,
    pokaYokeLevel: 'L5 Detection · Thermal IR Interlock',
    capaStatus: 'Containment',
  },
  {
    code: 'DF-02',
    defect: 'Zero-Span Calibration Drift (> 0.20 mbar)',
    count: 9,
    rpn: 144,
    pokaYokeLevel: 'L2 Prevention · Auto-Tare Gate',
    capaStatus: 'Open',
  },
  {
    code: 'DF-03',
    defect: 'NPT Thread Pitch Burr on Socket',
    count: 5,
    rpn: 96,
    pokaYokeLevel: 'L3 Replacement · Go/No-Go Fixture',
    capaStatus: 'Verified',
  },
  {
    code: 'DF-04',
    defect: 'Vacuum Fill Micro-Bubble Inclusion',
    count: 2,
    rpn: 112,
    pokaYokeLevel: 'L1 Elimination · Dual-Stage Degas',
    capaStatus: 'Containment',
  },
  {
    code: 'DF-05',
    defect: 'Laser-Etched Serial Misalignment',
    count: 1,
    rpn: 42,
    pokaYokeLevel: 'L2 Prevention · Optical Key Slot',
    capaStatus: 'Verified',
  },
];

export const INITIAL_WORK_ORDERS: WorkOrder[] = [
  {
    id: 'WO-88412',
    sku: 'WIKA-232.50-100-10B',
    productName: 'Bourdon Gauge 100mm 0-10 bar 316L',
    customer: 'BASF Ludwigshafen',
    lineId: 'LINE_1',
    shift: 'SHIFT_A',
    qtyOrdered: 400,
    qtyCompleted: 368,
    status: 'In Progress',
    priority: 'Expedite',
    dueTime: '17:30 Today',
    otifRisk: 'Low',
  },
  {
    id: 'WO-88415',
    sku: 'WIKA-S20-420MA-250B',
    productName: 'S-20 Pressure Transmitter 4-20mA',
    customer: 'Siemens Energy',
    lineId: 'LINE_2',
    shift: 'SHIFT_A',
    qtyOrdered: 250,
    qtyCompleted: 184,
    status: 'In Progress',
    priority: 'AOG / Critical',
    dueTime: '18:00 Today',
    otifRisk: 'Medium',
  },
  {
    id: 'WO-88419',
    sku: 'WIKA-CPG1500-DIG',
    productName: 'CPG1500 Precision Digital Gauge',
    customer: 'Reliance Jamnagar',
    lineId: 'LINE_3',
    shift: 'SHIFT_B',
    qtyOrdered: 180,
    qtyCompleted: 180,
    status: 'Ready to Dispatch',
    priority: 'Standard',
    dueTime: '16:00 Today',
    otifRisk: 'Low',
  },
  {
    id: 'WO-88421',
    sku: 'WIKA-990.10-CLAMP',
    productName: '990.10 Sanitary Tri-Clamp Seal',
    customer: 'Novartis Basel',
    lineId: 'LINE_4',
    shift: 'SHIFT_A',
    qtyOrdered: 160,
    qtyCompleted: 92,
    status: 'QC Hold',
    priority: 'AOG / Critical',
    dueTime: '19:00 Today',
    otifRisk: 'High',
  },
  {
    id: 'WO-88426',
    sku: 'WIKA-233.50-63-16B',
    productName: 'Glycerin-Filled Gauge 63mm 0-16 bar',
    customer: 'Tata Chemicals',
    lineId: 'LINE_1',
    shift: 'SHIFT_B',
    qtyOrdered: 520,
    qtyCompleted: 0,
    status: 'Queued',
    priority: 'Standard',
    dueTime: 'Tomorrow 10:00',
    otifRisk: 'Low',
  },
  {
    id: 'WO-88430',
    sku: 'WIKA-TR10-B-RTD',
    productName: 'TR10-B Pt100 RTD Resistance Therm.',
    customer: 'Linde Engineering',
    lineId: 'LINE_3',
    shift: 'SHIFT_C',
    qtyOrdered: 300,
    qtyCompleted: 300,
    status: 'Ready to Dispatch',
    priority: 'Expedite',
    dueTime: '15:00 Today',
    otifRisk: 'Low',
  },
];

export const KANBAN_MATERIALS: KanbanMaterial[] = [
  {
    sku: 'RM-316L-DIA08',
    name: '316L SS Diaphragm Foil (0.08mm)',
    location: 'Bin A-04 · Line 4',
    onHand: 180,
    minStock: 250,
    maxStock: 900,
    unit: 'sheets',
    daysOfCover: 1.4,
    kanbanState: 'Critical',
    supplierLeadDays: 3,
  },
  {
    sku: 'RM-PIEZO-DIE',
    name: 'Silicon Piezoresistive Sensor Die',
    location: 'ESD Vault B-12 · Line 2',
    onHand: 620,
    minStock: 500,
    maxStock: 2000,
    unit: 'pcs',
    daysOfCover: 3.1,
    kanbanState: 'Pull Triggered',
    supplierLeadDays: 5,
  },
  {
    sku: 'RM-BOURDON-C',
    name: 'Phosphor-Bronze C-Tube 100mm',
    location: 'Rack C-02 · Line 1',
    onHand: 1450,
    minStock: 600,
    maxStock: 2200,
    unit: 'pcs',
    daysOfCover: 6.8,
    kanbanState: 'Healthy',
    supplierLeadDays: 4,
  },
  {
    sku: 'RM-SIL-OIL99',
    name: 'KN 2 Silicone Fill Fluid (Pharma)',
    location: 'Chem Bay D-01 · Line 4',
    onHand: 95,
    minStock: 100,
    maxStock: 350,
    unit: 'liters',
    daysOfCover: 2.2,
    kanbanState: 'Pull Triggered',
    supplierLeadDays: 2,
  },
  {
    sku: 'RM-SOCKET-NPT',
    name: '1/2" NPT Forged Brass Socket Blank',
    location: 'Rack A-09 · Line 1',
    onHand: 2340,
    minStock: 900,
    maxStock: 3000,
    unit: 'pcs',
    daysOfCover: 8.4,
    kanbanState: 'Healthy',
    supplierLeadDays: 3,
  },
];

export const INITIAL_ANDON_EVENTS: AndonEvent[] = [
  {
    id: 'AND-901',
    timestamp: '16:18:42',
    lineId: 'LINE_4',
    machine: 'M-401 Vacuum Fill Station',
    severity: 'Critical',
    message: 'Jidoka Auto-Stop: Vacuum manifold dropped to 0.11 bar (Threshold < 0.15 bar).',
    wasteType: 'Waiting / Defects',
    owner: 'S. Iyer',
    acknowledged: false,
  },
  {
    id: 'AND-902',
    timestamp: '16:05:11',
    lineId: 'LINE_2',
    machine: 'M-201 Fiber Laser Seam Welder',
    severity: 'Warning',
    message: 'Chiller delta-T rising (59.4°C / 62°C limit). Schedule coolant filter flush.',
    wasteType: 'Defects (Weld Porosity)',
    owner: 'A. Kulkarni',
    acknowledged: false,
  },
  {
    id: 'AND-903',
    timestamp: '15:42:09',
    lineId: 'LINE_3',
    machine: 'M-302 Optical Dial Laser Etcher',
    severity: 'Info',
    message: 'SMED changeover active: swapping 100mm bar->psi fixture (Target < 10 min).',
    wasteType: 'Motion / Setup',
    owner: 'M. Nair',
    acknowledged: true,
  },
];

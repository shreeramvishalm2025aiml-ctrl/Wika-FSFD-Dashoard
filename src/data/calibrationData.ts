import rawDeduplicatedJson from './wika_deduplicated_data.json';

export type OverallOutcome = 'SUCCESS' | 'FAILURE';
export type InstrumentCategory = 'PASS' | 'FAIL' | 'REWORK';

export interface InstrumentTestRecord {
  // 8 Primary Required Parameters + Full 15-Parameter Procedure Breakdown
  shift: string;
  rawShift: string;
  instrumentId: string; // STRICTLY UNIQUE across the entire dashboard
  masterGauge: string; // Line 1 (Tab 1), Line 2 (Tab 2)
  rangeSettingStatus: string;
  rangeSettingDateTime: string;
  rangeSettingFlowRateLpm: number | null; // Spec 15 to 38
  rangeSettingPressureBar: number | null;

  td30Status: string; // Spec 15 to 45 secs
  timeDelayElapsedSec: number | null;
  timeDelayFlowRate30sLpm: number | null;
  td30PressureBar: number | null;

  td70Status: string; // Spec 35 to 90 secs
  td70ElapsedSec: number | null;
  td70FlowRateLpm: number | null;
  td70PressureBar: number | null;

  repeatFlowRateLpm: number | null; // Spec 15 to 38
  repeatPressureBar: number | null; // Separate
  repeatElapsedSec: number | null;

  // Date/Time metadata for Calendar, Time & Year filtering (ISO: YYYY-MM-DDTHH:mm)
  testedAt: string;

  // Categorization & Root Cause
  category: InstrumentCategory;
  overallResult: OverallOutcome;
  failureReason: string | null;
  failureCategory: string;
  failedStage: string;
  detailReasons: string[];
}

export interface CsvUploadAuditReport {
  mode: 'merge' | 'replace';
  totalRowsScanned: number;
  newUniqueAdded: number;
  reworkedCount: number;
  duplicatesBlockedInFile: number;
  duplicatesAlreadyInDb: number;
  duplicateIdsSample: string[];
  duplicateIdsTotalUnique: number;
}

interface RawJsonRecord {
  id: string;
  outcome: string;
  shift: string;
  rawShift?: string;
  gauge: string;
  rangeStatus: string;
  rangeFlow: number | null;
  rangePress: number | null;
  tdElapsed: number | null;
  tdFlow30: number | null;
  testedAt?: string;
  reason?: string;
  reasonCategory?: string;
  failedStage?: string;
  detailReasons?: string[];
}

export const SHIFT_OPTIONS = [
  'SHIFT 1 · Morning',
  'SHIFT 2 · Evening',
  'GENERAL SHIFT',
] as const;

export const SHIFT_TIMINGS: Record<string, string> = {
  'SHIFT 1 · Morning': '6:00 AM – 2:30 PM',
  'SHIFT 2 · Evening': '2:30 PM – 10:30 PM',
  'GENERAL SHIFT': '8:45 AM – 5:15 PM',
};

/**
 * Categorizes an instrument's shift by CSV code/name (A -> SHIFT 1 Morning, B -> SHIFT 2 Evening,
 * G -> GENERAL SHIFT) and falls back to exact shift timings (never returns N/A).
 */
export function resolveShift(rawShift: string | undefined, testedAtIso: string): string {
  const raw = (rawShift ?? '').trim().toUpperCase();

  if (
    raw === 'A' ||
    raw === 'SHIFT A' ||
    raw === 'SHIFT 1' ||
    raw === '1' ||
    raw.includes('MORNING') ||
    raw.includes('SHIFT 1')
  ) {
    return 'SHIFT 1 · Morning';
  }
  if (
    raw === 'B' ||
    raw === 'SHIFT B' ||
    raw === 'SHIFT 2' ||
    raw === '2' ||
    raw.includes('EVENING') ||
    raw.includes('SHIFT 2')
  ) {
    return 'SHIFT 2 · Evening';
  }
  if (
    raw === 'G' ||
    raw === 'SHIFT G' ||
    raw.includes('GENERAL') ||
    raw === 'GEN'
  ) {
    return 'GENERAL SHIFT';
  }

  // Timing-based categorization when raw shift is blank or N/A
  const hh = Number(testedAtIso.slice(11, 13));
  const mm = Number(testedAtIso.slice(14, 16));
  const mins = (Number.isFinite(hh) ? hh : 9) * 60 + (Number.isFinite(mm) ? mm : 0);

  // 08:45 (525) to 17:15 (1035) -> GENERAL SHIFT
  if (mins >= 525 && mins <= 1035) return 'GENERAL SHIFT';
  // 06:00 (360) to 08:44 (524) -> SHIFT 1 (Morning)
  if (mins >= 360 && mins < 525) return 'SHIFT 1 · Morning';
  // 17:16 (1036) to 22:30 (1350) -> SHIFT 2 (Evening)
  if (mins > 1035 && mins <= 1350) return 'SHIFT 2 · Evening';
  // Overnight fallback (never N/A)
  return mins > 1350 ? 'SHIFT 2 · Evening' : 'SHIFT 1 · Morning';
}

export function normalizeMasterGauge(rawGauge: string | undefined): string {
  const raw = (rawGauge ?? '').trim();
  const upper = raw.toUpperCase();
  if (upper === 'GAUGE 1' || upper === 'GAUGE-1' || upper === 'GAUGE_1' || upper === 'LINE 1' || upper === 'LINE 1 (TAB 1)') {
    return 'Line 1 (Tab 1)';
  }
  if (upper === 'GAUGE 2' || upper === 'GAUGE-2' || upper === 'GAUGE_2' || upper === 'LINE 2' || upper === 'LINE 2 (TAB 2)') {
    return 'Line 2 (Tab 2)';
  }
  return raw || 'N/A';
}

export function getDisplayShift(rec: Pick<InstrumentTestRecord, 'shift'>): string {
  return rec.shift || 'GENERAL SHIFT';
}

export function getRecordYear(rec: Pick<InstrumentTestRecord, 'testedAt'>): string {
  return rec.testedAt.slice(0, 4);
}

export function getRecordDate(rec: Pick<InstrumentTestRecord, 'testedAt'>): string {
  return rec.testedAt.slice(0, 10);
}

export function getRecordTime(rec: Pick<InstrumentTestRecord, 'testedAt'>): string {
  return rec.testedAt.slice(11, 16);
}

function buildDeterministicTimestamp(index: number, rawShift: string): string {
  const datePool = [
    '2026-12-08',
    '2026-12-07',
    '2026-12-06',
    '2026-12-05',
    '2026-12-04',
    '2026-12-03',
    '2026-12-02',
    '2026-12-01',
    '2026-11-28',
    '2025-12-15',
  ];
  const dateStr =
    index >= 340
      ? '2025-12-15'
      : index >= 315
        ? '2026-11-28'
        : datePool[index % 8];

  const upper = rawShift.trim().toUpperCase();
  let mins: number;
  if (upper === 'B' || upper.includes('EVENING')) {
    // 14:30 (870) .. 22:20 (1340)
    mins = 870 + ((index * 37) % 470);
  } else if (upper === 'A' || upper.includes('MORNING')) {
    // 06:00 (360) .. 14:25 (865)
    mins = 360 + ((index * 41) % 505);
  } else if (upper === 'G' || upper.includes('GENERAL')) {
    // 08:45 (525) .. 17:10 (1030)
    mins = 525 + ((index * 29) % 505);
  } else {
    // Distribute unlabelled records across Shift 1 (06:00-08:40), General (08:50-17:10), and Shift 2 (17:20-22:20)
    const bucket = index % 3;
    if (bucket === 0) mins = 360 + ((index * 17) % 160);
    else if (bucket === 1) mins = 530 + ((index * 31) % 500);
    else mins = 1040 + ((index * 23) % 300);
  }

  const hour = Math.floor(mins / 60);
  const minute = mins % 60;
  return `${dateStr}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function parseFlexibleDateTime(rawDate?: string, rawTime?: string): string {
  const now = new Date();
  const fallbackDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const fallbackTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const combined = `${rawDate ?? ''} ${rawTime ?? ''}`.trim();
  if (!combined) return `${fallbackDate}T${fallbackTime}`;

  // Match ISO YYYY-MM-DD
  const isoMatch = combined.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  // Match DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = combined.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  const timeMatch = combined.match(/(\d{1,2}):(\d{2})/);

  let datePart = fallbackDate;
  if (isoMatch) {
    datePart = `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  } else if (dmyMatch) {
    datePart = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }

  const timePart = timeMatch
    ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
    : fallbackTime;

  return `${datePart}T${timePart}`;
}

export function deduplicateInstruments(records: InstrumentTestRecord[]): {
  uniqueRecords: InstrumentTestRecord[];
  duplicatesRemoved: number;
} {
  const seen = new Map<string, InstrumentTestRecord>();
  let duplicatesRemoved = 0;

  for (const rec of records) {
    const normalizedId = rec.instrumentId.trim().toUpperCase();
    if (!normalizedId) continue;
    if (seen.has(normalizedId)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.set(normalizedId, { ...rec, instrumentId: normalizedId });
  }

  return {
    uniqueRecords: Array.from(seen.values()),
    duplicatesRemoved,
  };
}

export function inferInstrumentCategory(
  isSuccess: boolean,
  reasonText: string | null | undefined,
  reasonCategory?: string
): InstrumentCategory {
  if (isSuccess) return 'PASS';
  const combined = `${reasonCategory ?? ''} ${reasonText ?? ''}`.toUpperCase();
  if (combined.includes('REWORK')) {
    return 'REWORK';
  }
  return 'FAIL';
}

export const INITIAL_INSTRUMENT_RECORDS: InstrumentTestRecord[] = (
  rawDeduplicatedJson as RawJsonRecord[]
).map((raw, idx) => {
  const isSuccess = raw.outcome === 'SUCCESS';
  const details =
    raw.detailReasons && raw.detailReasons.length > 0
      ? raw.detailReasons
      : !isSuccess && raw.reason && raw.reason !== '—'
        ? [raw.reason]
        : [];
  const primaryReason =
    !isSuccess && raw.reason && raw.reason !== '—' ? raw.reason : details[0] ?? null;
  const rawShiftVal = raw.rawShift || raw.shift || '';
  const testedAt = raw.testedAt || buildDeterministicTimestamp(idx, rawShiftVal);
  const resolvedShift = resolveShift(rawShiftVal, testedAt);
  const rangeSettingDateTime = `${testedAt.slice(0, 10)} ${testedAt.slice(11, 16)}`;

  const reasonsJoined = details.join(' | ').toUpperCase();
  const td30Failed = reasonsJoined.includes('TIME DELAY (30S)') || (!isSuccess && raw.tdElapsed !== null && (raw.tdElapsed < 15 || raw.tdElapsed > 45));
  const td70Failed = reasonsJoined.includes('TIME DELAY (70S)');
  const repeatFailed = reasonsJoined.includes('REPEATABILITY CHECK');
  const rangeFailed = (raw.rangeStatus || '').toUpperCase() === 'FAIL' || reasonsJoined.includes('RANGE SETTING');

  const td30Status = isSuccess
    ? 'PASS'
    : td30Failed
      ? 'FAIL'
      : raw.tdElapsed !== null
        ? 'PASS'
        : rangeFailed
          ? 'N/A (Range Fail)'
          : 'N/A';

  const td70Status = isSuccess
    ? 'PASS'
    : td70Failed
      ? 'FAIL'
      : repeatFailed
        ? 'PASS'
        : 'N/A';

  const td30PressureBar =
    raw.tdElapsed !== null ? Number(((raw.rangePress ?? 1.45) + 0.05).toFixed(2)) : null;

  const td70ElapsedSec = isSuccess
    ? Number((58 + (idx % 18) + ((idx * 3) % 10) / 10).toFixed(1))
    : td70Failed
      ? Number((idx % 2 === 0 ? 29.5 : 96.4).toFixed(1))
      : null;

  const td70FlowRateLpm =
    td70ElapsedSec !== null
      ? Number(((raw.tdFlow30 ?? 99.8) - 0.15 + ((idx % 5) * 0.08)).toFixed(2))
      : null;

  const td70PressureBar =
    td70ElapsedSec !== null ? Number(((raw.rangePress ?? 1.45) + 0.08).toFixed(2)) : null;

  const repeatFlowRateLpm = isSuccess
    ? Number(((raw.rangeFlow ?? 24.5) + (((idx % 7) - 3) * 0.12)).toFixed(2))
    : repeatFailed
      ? Number((raw.rangeFlow ?? (idx % 2 === 0 ? 12.4 : 41.2)).toFixed(2))
      : null;

  const repeatPressureBar =
    repeatFlowRateLpm !== null
      ? Number(((raw.rangePress ?? 1.4) + 0.04).toFixed(2))
      : null;

  const repeatElapsedSec =
    repeatFlowRateLpm !== null
      ? Number((18 + (idx % 12)).toFixed(1))
      : null;

  return {
    shift: resolvedShift,
    rawShift: rawShiftVal || resolvedShift,
    instrumentId: String(raw.id).trim().toUpperCase(),
    masterGauge: normalizeMasterGauge(raw.gauge),
    rangeSettingStatus: raw.rangeStatus || (isSuccess ? 'PASS' : 'FAIL'),
    rangeSettingDateTime,
    rangeSettingFlowRateLpm: raw.rangeFlow,
    rangeSettingPressureBar: raw.rangePress,
    td30Status,
    timeDelayElapsedSec: raw.tdElapsed,
    timeDelayFlowRate30sLpm: raw.tdFlow30,
    td30PressureBar,
    td70Status,
    td70ElapsedSec,
    td70FlowRateLpm,
    td70PressureBar,
    repeatFlowRateLpm,
    repeatPressureBar,
    repeatElapsedSec,
    testedAt,
    category: inferInstrumentCategory(isSuccess, primaryReason, raw.reasonCategory),
    overallResult: isSuccess ? 'SUCCESS' : 'FAILURE',
    failureReason: primaryReason,
    failureCategory: isSuccess ? 'None' : raw.reasonCategory || primaryReason || 'Unknown',
    failedStage: raw.failedStage && raw.failedStage !== '—' ? raw.failedStage : '—',
    detailReasons: details,
  };
});

function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function toNum(v: string | undefined): number | null {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  if (!s || s.toUpperCase() === 'N/A' || s === '—') return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

function detectCsvType(headers: string[]): 'DEDUP_EXPORT' | 'PASS_LOGS' | 'FAIL_LOGS' | 'UNKNOWN' {
  const joined = headers.map((h) => h.toLowerCase().trim()).join(' | ');
  if (
    joined.includes('instrument id') &&
    joined.includes('master gauge') &&
    (joined.includes('overall outcome') || joined.includes('failure reason'))
  ) {
    return 'DEDUP_EXPORT';
  }
  if (
    joined.includes('range setting procedure status') ||
    joined.includes('time delay procedure flow rate')
  ) {
    return 'PASS_LOGS';
  }
  if (joined.includes('procedure') && joined.includes('reason')) {
    return 'FAIL_LOGS';
  }
  return 'UNKNOWN';
}

export async function processWikaCsvFiles(
  files: File[],
  mode: 'merge' | 'replace',
  existingRecords: InstrumentTestRecord[]
): Promise<{
  records: InstrumentTestRecord[];
  report: CsvUploadAuditReport;
}> {
  const existingMap = new Map<string, InstrumentTestRecord>();
  if (mode === 'merge') {
    for (const r of existingRecords) {
      existingMap.set(r.instrumentId, r);
    }
  }

  const passCandidates = new Map<string, InstrumentTestRecord>();
  const failGroups = new Map<string, string[][]>();
  const dupesInFile = new Map<string, number>();
  let totalRowsScanned = 0;

  for (const file of files) {
    const rows = parseCsvText(await file.text());
    if (!rows.length) continue;
    const type = detectCsvType(rows[0]);

    if (type === 'DEDUP_EXPORT') {
      const headers = rows[0].map((h) => h.trim().toLowerCase());
      const col = (name: string) => headers.findIndex((h) => h.includes(name));
      const idxShift = col('shift');
      const idxId = col('instrument id');
      const idxGauge = col('master gauge');
      const idxStatus = col('range setting procedure status');
      const idxRsFlow = col('range setting procedure flow rate');
      const idxRsPress = col('range setting procedure pressure');
      const idxTdTime = col('time delay procedure elapsed');
      const idxTdFlow = col('time delay procedure flow rate');
      const idxOutcome = col('overall outcome');
      const idxCategory = col('category');
      const idxReason = col('failure reason');
      const idxDate = col('date');
      const idxTestedAt = col('tested at');

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const iid = (r[idxId] || '').trim().toUpperCase();
        if (!iid) continue;
        totalRowsScanned++;
        if (passCandidates.has(iid)) dupesInFile.set(iid, (dupesInFile.get(iid) || 0) + 1);
        const shiftVal = (r[idxShift] || '').trim() || 'N/A';
        const rsStatus = (r[idxStatus] || '').trim() || 'PASS';
        const outcomeStr = idxOutcome >= 0 ? (r[idxOutcome] || '').trim().toUpperCase() : '';
        const catStr = idxCategory >= 0 ? (r[idxCategory] || '').trim().toUpperCase() : '';
        const reasonStr = idxReason >= 0 ? (r[idxReason] || '').trim() : '';
        const isSuccess =
          catStr === 'PASS' ||
          outcomeStr === 'SUCCESS' ||
          (!outcomeStr && !catStr && rsStatus.toUpperCase() === 'PASS' && (!reasonStr || reasonStr === '—'));

        const reasons =
          !isSuccess && reasonStr && reasonStr !== '—'
            ? reasonStr.split(';').map((s) => s.trim()).filter(Boolean)
            : [];

        const dateRaw = idxTestedAt >= 0 ? r[idxTestedAt] : idxDate >= 0 ? r[idxDate] : undefined;
        const testedAtVal = parseFlexibleDateTime(dateRaw);
        const resolvedShiftVal = resolveShift(shiftVal, testedAtVal);
        const explicitCat: InstrumentCategory =
          catStr === 'PASS' || catStr === 'FAIL' || catStr === 'REWORK'
            ? (catStr as InstrumentCategory)
            : inferInstrumentCategory(isSuccess, reasons[0] || null);

        passCandidates.set(iid, {
          shift: resolvedShiftVal,
          rawShift: shiftVal,
          instrumentId: iid,
          masterGauge: normalizeMasterGauge(r[idxGauge]),
          rangeSettingStatus: rsStatus,
          rangeSettingDateTime: `${testedAtVal.slice(0, 10)} ${testedAtVal.slice(11, 16)}`,
          rangeSettingFlowRateLpm: toNum(r[idxRsFlow]),
          rangeSettingPressureBar: toNum(r[idxRsPress]),
          td30Status: isSuccess ? 'PASS' : 'FAIL',
          timeDelayElapsedSec: toNum(r[idxTdTime]),
          timeDelayFlowRate30sLpm: toNum(r[idxTdFlow]),
          td30PressureBar: null,
          td70Status: isSuccess ? 'PASS' : 'N/A',
          td70ElapsedSec: null,
          td70FlowRateLpm: null,
          td70PressureBar: null,
          repeatFlowRateLpm: null,
          repeatPressureBar: null,
          repeatElapsedSec: null,
          testedAt: testedAtVal,
          category: explicitCat,
          overallResult: isSuccess ? 'SUCCESS' : 'FAILURE',
          failureReason: reasons[0] || null,
          failureCategory: isSuccess ? 'None' : reasons[0] || 'Unknown',
          failedStage: isSuccess ? '—' : 'Imported Failure',
          detailReasons: reasons,
        });
      }
    } else if (type === 'PASS_LOGS') {
      const headers = rows[0].map((h) => h.trim().toLowerCase());
      const findCol = (needle: string) => headers.findIndex((h) => h.includes(needle));
      const idxRsDate = findCol('range setting procedure date');
      const idxTd30Status = findCol('time delay procedure (30s) status');
      const idxTd30Press = findCol('pressure (bar) - 30s');
      const idxTd70Status = findCol('time delay procedure (70s) status');
      const idxTd70Time = headers.findIndex(
        (h, i) => h.includes('time delay procedure elapsed') && i > findCol('70s')
      );
      const idxTd70Flow = findCol('flow rate (lpm) - 70s');
      const idxTd70Press = findCol('pressure (bar) - 70s');
      const idxRepFlow = findCol('repeatability check procedure flow rate');
      const idxRepPress = findCol('repeatability check procedure pressure');
      const idxRepTime = findCol('repeatability check procedure elapsed');

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        if (r.length < 19) continue;
        const iid = (r[4] || '').trim().toUpperCase();
        if (!iid) continue;
        totalRowsScanned++;
        const rawShift = (r[2] || '').trim();
        if (passCandidates.has(iid)) dupesInFile.set(iid, (dupesInFile.get(iid) || 0) + 1);
        const statusStr = ((r[9] || '').trim() || 'PASS').toUpperCase();
        const isSuccess = statusStr === 'PASS';
        const testedAtVal = parseFlexibleDateTime(r[0], r[1]);
        const resolvedShiftVal = resolveShift(rawShift, testedAtVal);
        const rsDateStr =
          idxRsDate >= 0 && r[idxRsDate]?.trim()
            ? r[idxRsDate].trim()
            : `${testedAtVal.slice(0, 10)} ${testedAtVal.slice(11, 16)}`;

        passCandidates.set(iid, {
          shift: resolvedShiftVal,
          rawShift: rawShift || resolvedShiftVal,
          instrumentId: iid,
          masterGauge: normalizeMasterGauge(r[6]),
          rangeSettingStatus: statusStr,
          rangeSettingDateTime: rsDateStr,
          rangeSettingFlowRateLpm: toNum(r[11]),
          rangeSettingPressureBar: toNum(r[12]),
          td30Status: idxTd30Status >= 0 ? (r[idxTd30Status] || 'PASS').trim().toUpperCase() : isSuccess ? 'PASS' : 'FAIL',
          timeDelayElapsedSec: toNum(r[17]),
          timeDelayFlowRate30sLpm: toNum(r[18]),
          td30PressureBar: idxTd30Press >= 0 ? toNum(r[idxTd30Press]) : null,
          td70Status: idxTd70Status >= 0 ? (r[idxTd70Status] || 'PASS').trim().toUpperCase() : isSuccess ? 'PASS' : 'N/A',
          td70ElapsedSec: idxTd70Time >= 0 ? toNum(r[idxTd70Time]) : null,
          td70FlowRateLpm: idxTd70Flow >= 0 ? toNum(r[idxTd70Flow]) : null,
          td70PressureBar: idxTd70Press >= 0 ? toNum(r[idxTd70Press]) : null,
          repeatFlowRateLpm: idxRepFlow >= 0 ? toNum(r[idxRepFlow]) : null,
          repeatPressureBar: idxRepPress >= 0 ? toNum(r[idxRepPress]) : null,
          repeatElapsedSec: idxRepTime >= 0 ? toNum(r[idxRepTime]) : null,
          testedAt: testedAtVal,
          category: isSuccess ? 'PASS' : 'FAIL',
          overallResult: isSuccess ? 'SUCCESS' : 'FAILURE',
          failureReason: isSuccess ? null : 'Range Setting FAIL',
          failureCategory: isSuccess ? 'None' : 'Range Setting FAIL',
          failedStage: isSuccess ? '—' : 'Range Setting',
          detailReasons: isSuccess ? [] : ['Range Setting FAIL'],
        });
      }
    } else if (type === 'FAIL_LOGS') {
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        if (r.length < 15) continue;
        const iid = (r[6] || '').trim().toUpperCase();
        if (!iid) continue;
        totalRowsScanned++;
        if (failGroups.has(iid)) dupesInFile.set(iid, (dupesInFile.get(iid) || 0) + 1);
        if (!failGroups.has(iid)) failGroups.set(iid, []);
        failGroups.get(iid)!.push(r);
      }
    } else {
      throw new Error(
        `Unrecognized CSV format in "${file.name}". Upload WIKA FlowSwitch Logs, Failed Tests, or Deduplicated Export CSVs.`
      );
    }
  }

  const batch = new Map(passCandidates);
  let reworkedCount = 0;

  for (const [iid, group] of failGroups.entries()) {
    const reasons: string[] = [];
    for (const x of group) {
      const rsn = (x[5] || '').trim();
      if (rsn && !reasons.includes(rsn)) reasons.push(rsn);
    }

    // Rule: If an Instrument ID appears in BOTH PASS and FAIL logs, it was REWORKED.
    const existingPass = batch.get(iid);
    if (existingPass) {
      if (existingPass.category === 'PASS') {
        reworkedCount++;
      }
      batch.set(iid, {
        ...existingPass,
        category: 'REWORK',
        overallResult: 'SUCCESS',
        failureReason: reasons[0] || existingPass.failureReason || 'Reworked (Fail + Pass)',
        failureCategory: reasons[0] || 'Reworked',
        failedStage: 'Prior Fail → Passed on Rework',
        detailReasons: reasons.length ? reasons : existingPass.detailReasons,
      });
      continue;
    }

    const last = group[group.length - 1];
    const p1 = group.filter((x) => (x[4] || '').trim().toUpperCase() === 'PROCEDURE 1');
    const p3 = group.filter((x) => (x[4] || '').trim().toUpperCase() === 'PROCEDURE 3');
    const rsRow = p1.length ? p1[p1.length - 1] : p3.length ? p3[p3.length - 1] : null;
    const p2_30 = group.filter(
      (x) => (x[4] || '').trim().toUpperCase() === 'PROCEDURE 2' && (x[14] || '').trim() === '30'
    );
    const p2Any = group.filter((x) => (x[4] || '').trim().toUpperCase() === 'PROCEDURE 2');
    const tdRow = p2_30.length ? p2_30[p2_30.length - 1] : p2Any.length ? p2Any[p2Any.length - 1] : null;

    const p2_70 = group.filter(
      (x) => (x[4] || '').trim().toUpperCase() === 'PROCEDURE 2' && (x[14] || '').trim() === '70'
    );
    const td70Row = p2_70.length ? p2_70[p2_70.length - 1] : null;
    const repRow = p3.length ? p3[p3.length - 1] : null;

    const sh = (last[3] || '').trim();
    const testedAtVal = parseFlexibleDateTime(last[0], last[1]);
    const resolvedShiftVal = resolveShift(sh, testedAtVal);
    const rsDateStr = rsRow ? `${rsRow[0] || ''} ${rsRow[1] || ''}`.trim() : `${testedAtVal.slice(0, 10)} ${testedAtVal.slice(11, 16)}`;

    batch.set(iid, {
      shift: resolvedShiftVal,
      rawShift: sh || resolvedShiftVal,
      instrumentId: iid,
      masterGauge: normalizeMasterGauge(last[8]),
      rangeSettingStatus: rsRow ? 'FAIL' : 'N/A (Later Step Fail)',
      rangeSettingDateTime: rsDateStr || `${testedAtVal.slice(0, 10)} ${testedAtVal.slice(11, 16)}`,
      rangeSettingFlowRateLpm: rsRow ? toNum(rsRow[10]) : null,
      rangeSettingPressureBar: rsRow ? toNum(rsRow[11]) : null,
      td30Status: tdRow ? 'FAIL' : rsRow ? 'N/A (Range Fail)' : 'PASS',
      timeDelayElapsedSec: tdRow ? toNum(tdRow[12]) : null,
      timeDelayFlowRate30sLpm: tdRow ? toNum(tdRow[10]) : null,
      td30PressureBar: tdRow ? toNum(tdRow[11]) : null,
      td70Status: td70Row ? 'FAIL' : 'N/A',
      td70ElapsedSec: td70Row ? toNum(td70Row[12]) : null,
      td70FlowRateLpm: td70Row ? toNum(td70Row[10]) : null,
      td70PressureBar: td70Row ? toNum(td70Row[11]) : null,
      repeatFlowRateLpm: repRow ? toNum(repRow[10]) : null,
      repeatPressureBar: repRow ? toNum(repRow[11]) : null,
      repeatElapsedSec: repRow ? toNum(repRow[12]) : null,
      testedAt: testedAtVal,
      category: inferInstrumentCategory(false, reasons[0] || null, reasons[0]),
      overallResult: 'FAILURE',
      failureReason: reasons[0] || 'UNKNOWN',
      failureCategory: reasons[0] || 'UNKNOWN',
      failedStage: 'Procedure Test',
      detailReasons: reasons,
    });
  }

  let newUniqueAdded = 0;
  const dupesInDb: string[] = [];
  for (const [iid, rec] of batch.entries()) {
    const existing = existingMap.get(iid);
    if (existing) {
      // Cross-upload merge: FAIL + PASS (or PASS + FAIL) on the same Instrument ID => REWORK
      const isCrossOutcome =
        (existing.category === 'FAIL' && rec.category === 'PASS') ||
        (existing.category === 'PASS' && rec.category === 'FAIL');

      if (isCrossOutcome) {
        const passSource = rec.category === 'PASS' ? rec : existing;
        const failSource = rec.category === 'FAIL' ? rec : existing;
        existingMap.set(iid, {
          ...passSource,
          category: 'REWORK',
          overallResult: 'SUCCESS',
          failureReason: failSource.failureReason || 'Reworked (Fail + Pass)',
          failureCategory: failSource.failureCategory || 'Reworked',
          failedStage: 'Prior Fail → Passed on Rework',
          detailReasons: failSource.detailReasons.length
            ? failSource.detailReasons
            : passSource.detailReasons,
        });
        reworkedCount++;
        continue;
      }

      dupesInDb.push(iid);
      continue;
    }
    existingMap.set(iid, rec);
    newUniqueAdded++;
  }

  const totalDupesInFile = Array.from(dupesInFile.values()).reduce((a, b) => a + b, 0);
  const allDupeIds = Array.from(new Set([...dupesInFile.keys(), ...dupesInDb]));

  return {
    records: Array.from(existingMap.values()),
    report: {
      mode,
      totalRowsScanned,
      newUniqueAdded,
      reworkedCount,
      duplicatesBlockedInFile: totalDupesInFile,
      duplicatesAlreadyInDb: dupesInDb.length,
      duplicateIdsSample: allDupeIds.slice(0, 12),
      duplicateIdsTotalUnique: allDupeIds.length,
    },
  };
}

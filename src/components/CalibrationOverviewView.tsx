import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileDown,
  Plus,
  Search,
  ShieldAlert,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  getDisplayShift,
  getRecordDate,
  getRecordTime,
  getRecordYear,
  inferInstrumentCategory,
  InstrumentCategory,
  InstrumentTestRecord,
  resolveShift,
  SHIFT_TIMINGS,
} from '../data/calibrationData';
import { downloadInstrumentQualityReport } from '../utils/qualityReport';
import { CategoryFilter } from '../App';
import { CalendarFilterBar } from './CalendarFilterBar';
import { LineStoryPanel } from './LineStoryPanel';
import {
  GaugeSpeedometerDial,
  YieldDonutSvg,
} from './WikaAnalyticsCharts';

interface CalibrationOverviewViewProps {
  records: InstrumentTestRecord[];
  duplicatesRemoved: number;
  availableShifts: string[];
  selectedCategory: CategoryFilter;
  onSelectCategory: (cat: CategoryFilter) => void;
  selectedShift: string;
  onSelectShift: (shift: string) => void;
  onAddRecord: (record: InstrumentTestRecord) => void;
  onChangeCategory: (instrumentId: string, category: InstrumentCategory) => void;
}

type SortKey =
  | 'instrumentId'
  | 'shift'
  | 'masterGauge'
  | 'rangeSettingStatus'
  | 'rangeSettingFlowRateLpm'
  | 'rangeSettingPressureBar'
  | 'timeDelayElapsedSec'
  | 'timeDelayFlowRate30sLpm'
  | 'category'
  | 'failureReason';

export const CalibrationOverviewView: React.FC<CalibrationOverviewViewProps> = ({
  records,
  availableShifts,
  selectedCategory,
  onSelectCategory,
  selectedShift,
  onSelectShift,
  onAddRecord,
  onChangeCategory,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [gaugeFilter, setGaugeFilter] = useState<string>('ALL');
  const [reasonFilter, setReasonFilter] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Sorting & Pagination
  const [sortKey, setSortKey] = useState<SortKey>('rangeSettingStatus');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'ALL'>(25);

  // Add Form State (with Poka-Yoke Unique ID check)
  const [newId, setNewId] = useState('');
  const [newShift, setNewShift] = useState('A');
  const [newGauge, setNewGauge] = useState('Line 1 (Tab 1)');
  const [newRangeStatus, setNewRangeStatus] = useState<'PASS' | 'FAIL'>('PASS');
  const [newCategory, setNewCategory] = useState<InstrumentCategory>('PASS');
  const [newRangeFlow, setNewRangeFlow] = useState('24.5');
  const [newRangePressure, setNewRangePressure] = useState('1.5');
  const [newDelaySec, setNewDelaySec] = useState('22.0');
  const [newDelayFlow30s, setNewDelayFlow30s] = useState('100.0');
  const [newFailureReason, setNewFailureReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const masterGauges = useMemo(
    () => Array.from(new Set(records.map((r) => r.masterGauge))).sort(),
    [records]
  );

  const allReasons = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      for (const rsn of r.detailReasons) set.add(rsn);
    }
    return Array.from(set).sort();
  }, [records]);

  const availableYears = useMemo(() => {
    const yrs = new Set<string>();
    for (const r of records) {
      const y = getRecordYear(r);
      if (y) yrs.add(y);
    }
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [records]);

  const dateCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of records) {
      const d = getRecordDate(r);
      map.set(d, (map.get(d) || 0) + 1);
    }
    return map;
  }, [records]);

  // Scope excluding gaugeFilter (so LineStoryPanel & Speedometer Dials can switch lines cleanly)
  const recordsForLines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedYear !== 'ALL' && getRecordYear(r) !== selectedYear) return false;
      const recDate = getRecordDate(r);
      if (startDate && recDate < startDate) return false;
      if (endDate && recDate > endDate) return false;
      const recTime = getRecordTime(r);
      if (startTime && recTime < startTime) return false;
      if (endTime && recTime > endTime) return false;
      if (selectedCategory !== 'ALL' && r.category !== selectedCategory) return false;
      if (selectedShift !== 'ALL' && getDisplayShift(r) !== selectedShift) return false;
      if (reasonFilter !== 'ALL' && !r.detailReasons.includes(reasonFilter)) return false;
      if (!q) return true;
      return (
        r.instrumentId.toLowerCase().includes(q) ||
        r.masterGauge.toLowerCase().includes(q) ||
        (r.failureReason ?? '').toLowerCase().includes(q) ||
        getDisplayShift(r).toLowerCase().includes(q)
      );
    });
  }, [
    records,
    selectedYear,
    startDate,
    endDate,
    startTime,
    endTime,
    selectedCategory,
    selectedShift,
    reasonFilter,
    searchQuery,
  ]);

  // Cross-filtered dataset (Year + Date + Time + Category + Shift + Gauge + Failure Reason + Search)
  const filtered = useMemo(() => {
    if (gaugeFilter === 'ALL') return recordsForLines;
    return recordsForLines.filter((r) => r.masterGauge === gaugeFilter);
  }, [recordsForLines, gaugeFilter]);

  // KPI Metrics
  const totalMade = filtered.length;
  const passRows = useMemo(() => filtered.filter((r) => r.category === 'PASS'), [filtered]);
  const failRows = useMemo(() => filtered.filter((r) => r.category === 'FAIL'), [filtered]);
  const reworkRows = useMemo(() => filtered.filter((r) => r.category === 'REWORK'), [filtered]);
  const nonPassRows = useMemo(() => filtered.filter((r) => r.category !== 'PASS'), [filtered]);

  const passCount = passRows.length;
  const failCount = failRows.length;
  const reworkCount = reworkRows.length;
  const totalDefectCount = nonPassRows.length;
  const passPct = totalMade > 0 ? (passCount / totalMade) * 100 : 0;
  const failPct = totalMade > 0 ? (failCount / totalMade) * 100 : 0;
  const reworkPct = totalMade > 0 ? (reworkCount / totalMade) * 100 : 0;

  // Count failure reasons (across FAIL + REWORK units)
  const paretoCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of nonPassRows) {
      const reasons = r.detailReasons.length
        ? r.detailReasons
        : r.failureReason
          ? [r.failureReason]
          : ['Unknown Failure'];
      for (const rsn of reasons) {
        map.set(rsn, (map.get(rsn) || 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [nonPassRows]);

  const topReason = paretoCounts[0] ?? null;

  // PASS Average Process Metrics
  const avg = (arr: (number | null)[]) => {
    const nums = arr.filter((v): v is number => v !== null && Number.isFinite(v));
    return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
  };
  const avgRsFlow = avg(passRows.map((r) => r.rangeSettingFlowRateLpm));
  const avgRsPress = avg(passRows.map((r) => r.rangeSettingPressureBar));
  const avgTdTime = avg(passRows.map((r) => r.timeDelayElapsedSec));
  const avgTdFlow30 = avg(passRows.map((r) => r.timeDelayFlowRate30sLpm));

  // Andon Concentration Summary
  const andonInfo = useMemo(() => {
    if (!nonPassRows.length) return null;
    const gMap = new Map<string, number>();
    for (const r of nonPassRows) {
      gMap.set(r.masterGauge, (gMap.get(r.masterGauge) || 0) + 1);
    }
    const [topGauge, topGaugeFails] = Array.from(gMap.entries()).sort((a, b) => b[1] - a[1])[0];
    const pct = Math.round((topGaugeFails / nonPassRows.length) * 100);
    return {
      topGauge,
      topGaugeFails,
      totalFails: nonPassRows.length,
      pct,
      topCause: topReason?.[0] ?? 'N/A',
    };
  }, [nonPassRows, topReason]);

  // Shift Breakdown + KPO Metrics
  const shiftBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { pass: number; fail: number; rsFlows: number[]; reasons: Map<string, number> }
    >();
    for (const r of filtered) {
      const sh = getDisplayShift(r);
      if (!map.has(sh)) {
        map.set(sh, { pass: 0, fail: 0, rsFlows: [], reasons: new Map() });
      }
      const bucket = map.get(sh)!;
      if (r.category === 'PASS') {
        bucket.pass += 1;
        if (r.rangeSettingFlowRateLpm !== null) bucket.rsFlows.push(r.rangeSettingFlowRateLpm);
      } else {
        bucket.fail += 1;
        const reasons = r.detailReasons.length
          ? r.detailReasons
          : r.failureReason
            ? [r.failureReason]
            : [];
        for (const rsn of reasons) {
          bucket.reasons.set(rsn, (bucket.reasons.get(rsn) || 0) + 1);
        }
      }
    }
    const entries = Array.from(map.entries()).sort(
      (a, b) => b[1].pass + b[1].fail - (a[1].pass + a[1].fail)
    );
    const bestYield = entries.length
      ? Math.max(...entries.map(([, c]) => (c.pass / Math.max(c.pass + c.fail, 1)) * 100))
      : 0;
    return { entries, bestYield };
  }, [filtered]);

  // Gauge Breakdown (always show all available lines so user can click between Line 1 & Line 2)
  const gaugeBreakdown = useMemo(() => {
    const map = new Map<string, { pass: number; fail: number }>();
    for (const r of recordsForLines) {
      if (!map.has(r.masterGauge)) map.set(r.masterGauge, { pass: 0, fail: 0 });
      const b = map.get(r.masterGauge)!;
      if (r.category === 'PASS') b.pass += 1;
      else b.fail += 1;
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [recordsForLines]);

  // Sorting & Pagination
  const sortedRows = useMemo(() => {
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = sortKey === 'shift' ? getDisplayShift(a) : a[sortKey];
      const vb = sortKey === 'shift' ? getDisplayShift(b) : b[sortKey];
      if (va === null || va === undefined || va === '') return 1;
      if (vb === null || vb === undefined || vb === '') return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mul;
      return String(va).localeCompare(String(vb)) * mul;
    });
  }, [filtered, sortKey, sortDir]);

  const effectivePageSize = pageSize === 'ALL' ? Math.max(sortedRows.length, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / effectivePageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * effectivePageSize;
  const visibleRows = sortedRows.slice(startIdx, startIdx + effectivePageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const resetAllLocalFilters = () => {
    setSearchQuery('');
    onSelectCategory('ALL');
    setGaugeFilter('ALL');
    setReasonFilter('ALL');
    setSelectedYear('ALL');
    setStartDate('');
    setEndDate('');
    setStartTime('');
    setEndTime('');
    onSelectShift('ALL');
    setPage(1);
  };

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedId = newId.trim().toUpperCase();
    if (!cleanedId) {
      setFormError('Instrument ID is required.');
      return;
    }
    if (records.some((r) => r.instrumentId.toUpperCase() === cleanedId)) {
      setFormError(
        `Poka-Yoke Duplicate Block: Instrument ID "${cleanedId}" already exists. Instrument ID cannot repeat.`
      );
      return;
    }

    const flow = newRangeFlow.trim() ? Number(newRangeFlow) : null;
    const pressure = newRangePressure.trim() ? Number(newRangePressure) : null;
    const delaySec = newDelaySec.trim() ? Number(newDelaySec) : null;
    const delayFlow = newDelayFlow30s.trim() ? Number(newDelayFlow30s) : null;

    if ([flow, pressure, delaySec, delayFlow].some((n) => n !== null && Number.isNaN(n))) {
      setFormError('Numeric parameters must be valid numbers or left blank.');
      return;
    }

    const isSuccess = newCategory === 'PASS';
    const reasonText = !isSuccess
      ? newFailureReason.trim() ||
        (newCategory === 'REWORK'
          ? 'Flagged for Rework / Recalibration'
          : newRangeStatus === 'FAIL'
            ? 'Range Setting Procedure FAIL'
            : 'Time Delay (30s): OUT OF RANGE (15-40s)')
      : null;

    const now = new Date();
    const localIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const resolvedShift = resolveShift(newShift, localIso);

    onAddRecord({
      shift: resolvedShift,
      rawShift: newShift,
      instrumentId: cleanedId,
      masterGauge: newGauge,
      rangeSettingStatus: newRangeStatus,
      rangeSettingDateTime: `${localIso.slice(0, 10)} ${localIso.slice(11, 16)}`,
      rangeSettingFlowRateLpm: flow,
      rangeSettingPressureBar: pressure,
      td30Status: isSuccess ? 'PASS' : 'FAIL',
      timeDelayElapsedSec: delaySec,
      timeDelayFlowRate30sLpm: delayFlow,
      td30PressureBar: pressure,
      td70Status: isSuccess ? 'PASS' : 'N/A',
      td70ElapsedSec: null,
      td70FlowRateLpm: null,
      td70PressureBar: null,
      repeatFlowRateLpm: isSuccess ? flow : null,
      repeatPressureBar: isSuccess ? pressure : null,
      repeatElapsedSec: isSuccess ? delaySec : null,
      testedAt: localIso,
      category: newCategory,
      overallResult: isSuccess ? 'SUCCESS' : 'FAILURE',
      failureReason: reasonText,
      failureCategory: isSuccess ? 'None' : reasonText || 'Failure',
      failedStage: isSuccess ? '—' : 'Manual Test Entry',
      detailReasons: reasonText ? [reasonText] : [],
    });

    setNewId('');
    setNewFailureReason('');
    setFormError(null);
    setShowAddForm(false);
    setPage(1);
  };

  const totalParetoMentions = paretoCounts.reduce((acc, [, c]) => acc + c, 0);
  const maxParetoCnt = paretoCounts[0]?.[1] ?? 1;

  return (
    <div className="space-y-4">
      {/* Row 2: Clean Inline Filter Toolbar (Matches Reference Alignment) */}
      <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search unique Instrument ID..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by Shift"
            value={selectedShift}
            onChange={(e) => {
              onSelectShift(e.target.value);
              setPage(1);
            }}
            className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
          >
            <option value="ALL">All Shifts</option>
            {availableShifts.map((s) => (
              <option key={s} value={s}>
                {s} ({SHIFT_TIMINGS[s] ?? ''})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Master Gauge"
            value={gaugeFilter}
            onChange={(e) => {
              setGaugeFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
          >
            <option value="ALL">All Gauges</option>
            {masterGauges.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Failure Reason"
            value={reasonFilter}
            onChange={(e) => {
              setReasonFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 max-w-[200px]"
          >
            <option value="ALL">All Failure Reasons</option>
            {allReasons.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetAllLocalFilters}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              setFormError(null);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {showAddForm ? 'Close' : 'Log Test'}
          </button>
        </div>
      </div>

      {/* Collapsible Poka-Yoke New Test Entry Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateRecord}
          className="bg-white border border-blue-200 rounded-xl p-5 shadow-xs space-y-4"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Log Single Instrument Test (Poka-Yoke Unique ID Guard)
            </h3>
            <p className="text-xs text-slate-500">
              Duplicate Instrument IDs are automatically blocked before saving.
            </p>
          </div>

          {formError && (
            <div className="flex items-center gap-2 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Shift</label>
              <select
                value={newShift}
                onChange={(e) => setNewShift(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
              >
                <option value="A">A — SHIFT 1 · Morning (6:00 AM–2:30 PM)</option>
                <option value="B">B — SHIFT 2 · Evening (2:30 PM–10:30 PM)</option>
                <option value="G">G — GENERAL SHIFT (8:45 AM–5:15 PM)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Instrument ID (Unique)
              </label>
              <input
                type="text"
                placeholder="e.g. 900A4P01"
                value={newId}
                onChange={(e) => {
                  setNewId(e.target.value);
                  setFormError(null);
                }}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Master Gauge
              </label>
              <select
                value={newGauge}
                onChange={(e) => setNewGauge(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
              >
                {(masterGauges.length ? masterGauges : ['Line 1 (Tab 1)', 'Line 2 (Tab 2)']).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Category (PASS / FAIL / REWORK)
              </label>
              <select
                value={newCategory}
                onChange={(e) => {
                  const cat = e.target.value as InstrumentCategory;
                  setNewCategory(cat);
                  setNewRangeStatus(cat === 'PASS' ? 'PASS' : 'FAIL');
                }}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
              >
                <option value="PASS">PASS</option>
                <option value="FAIL">FAIL</option>
                <option value="REWORK">REWORK</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Range Setting Flow Rate (LPM)
              </label>
              <input
                type="number"
                step="0.01"
                value={newRangeFlow}
                onChange={(e) => setNewRangeFlow(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Range Setting Pressure (bar)
              </label>
              <input
                type="number"
                step="0.01"
                value={newRangePressure}
                onChange={(e) => setNewRangePressure(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Time Delay Elapsed Time (sec)
              </label>
              <input
                type="number"
                step="0.1"
                value={newDelaySec}
                onChange={(e) => setNewDelaySec(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Time Delay Flow Rate (LPM) - 30s
              </label>
              <input
                type="number"
                step="0.01"
                value={newDelayFlow30s}
                onChange={(e) => setNewDelayFlow30s(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Failure / Rework Reason (if FAIL or REWORK)
              </label>
              <input
                type="text"
                placeholder="e.g. PART NOT OK (user) or Time Delay (30s): OUT OF RANGE..."
                value={newFailureReason}
                onChange={(e) => {
                  setNewFailureReason(e.target.value);
                  if (newCategory !== 'PASS') {
                    setNewCategory(inferInstrumentCategory(false, e.target.value));
                  }
                }}
                className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#004A99] text-white text-xs font-semibold hover:bg-[#003a7a] cursor-pointer shrink-0"
            >
              Validate &amp; Save Unique Instrument
            </button>
          </div>
        </form>
      )}

      {/* Row 3: Andon Strip + Inline Calendar (Year / Date / Time) directly above KPI Cards */}
      <div
        className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
          andonInfo
            ? 'bg-amber-50/75 border-amber-200 text-amber-950'
            : 'bg-emerald-50/75 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide shrink-0 ${
              andonInfo ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            {andonInfo ? 'ANDON ALERT' : 'LINE NORMAL'}
          </span>
          {andonInfo ? (
            <span className="truncate sm:whitespace-normal">
              <strong>
                {andonInfo.pct}% of non-pass ({andonInfo.topGaugeFails}/{andonInfo.totalFails} unique
                units)
              </strong>{' '}
              concentrated on <strong>{andonInfo.topGauge}</strong> &bull; Leading cause:{' '}
              <strong>{andonInfo.topCause}</strong>.
            </span>
          ) : (
            <span>
              <strong>100% PASS Yield</strong> across {totalMade.toLocaleString()} unique instruments
              in current view.
            </span>
          )}
        </div>

        {/* Compact Year, Calendar Date & Time Picker inline on the right */}
        <CalendarFilterBar
          availableYears={availableYears}
          dateCounts={dateCounts}
          selectedShift={selectedShift}
          selectedYear={selectedYear}
          startDate={startDate}
          endDate={endDate}
          startTime={startTime}
          endTime={endTime}
          onChangeYear={(yr) => {
            setSelectedYear(yr);
            setPage(1);
          }}
          onChangeStartDate={(dt) => {
            setStartDate(dt);
            setPage(1);
          }}
          onChangeEndDate={(dt) => {
            setEndDate(dt);
            setPage(1);
          }}
          onChangeStartTime={(t) => {
            setStartTime(t);
            setPage(1);
          }}
          onChangeEndTime={(t) => {
            setEndTime(t);
            setPage(1);
          }}
          onClearAll={() => {
            setSelectedYear('ALL');
            setStartDate('');
            setEndDate('');
            setStartTime('');
            setEndTime('');
            setPage(1);
          }}
        />
      </div>

      {/* Row 4: 6 Executive KPI Cards (Includes Dedicated Reworked KPI Card) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Total Made</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              0 Dupes
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900 tabular-nums">
            {totalMade.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {totalMade === records.length
              ? 'Unique IDs (0 repeats)'
              : `of ${records.length.toLocaleString()} unique IDs`}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Success (PASS)</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
              {passPct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-emerald-700 tabular-nums">
            {passCount.toLocaleString()}
          </div>
          <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${passPct}%` }} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Failures (FAIL)</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
              {failPct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-rose-600 tabular-nums">
            {failCount.toLocaleString()}
          </div>
          <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-rose-600 rounded-full" style={{ width: `${failPct}%` }} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onSelectCategory(selectedCategory === 'REWORK' ? 'ALL' : 'REWORK');
            setPage(1);
          }}
          title="Click to filter Reworked instruments (appeared in both Fail & Pass)"
          className={`text-left bg-white rounded-xl border p-4 shadow-xs transition-colors cursor-pointer ${
            selectedCategory === 'REWORK'
              ? 'border-amber-400 ring-2 ring-amber-100'
              : 'border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Reworked</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
              {reworkPct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-amber-600 tabular-nums">
            {reworkCount.toLocaleString()}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500">
            In both Fail &amp; Pass logs
          </div>
        </button>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Top Failure Cause</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              Pareto #1
            </span>
          </div>
          <div
            className="mt-2 text-sm font-bold text-slate-900 line-clamp-2 min-h-[2.5rem]"
            title={topReason ? topReason[0] : 'None'}
          >
            {topReason ? topReason[0] : 'None'}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {topReason
              ? `${topReason[1]} units (${Math.round((topReason[1] / Math.max(totalDefectCount, 1)) * 100)}% of non-pass)`
              : '0 failures in selection'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>PASS Avg Flow / Press</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              Range Set
            </span>
          </div>
          <div className="mt-2 text-lg font-extrabold text-slate-900 tabular-nums">
            {avgRsFlow !== null && avgRsPress !== null
              ? `${avgRsFlow.toFixed(2)} LPM / ${avgRsPress.toFixed(2)} bar`
              : '—'}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {avgTdTime !== null && avgTdFlow30 !== null
              ? `TD 30s Avg: ${avgTdTime.toFixed(1)}s @ ${avgTdFlow30.toFixed(2)} LPM`
              : 'No PASS Time Delay data'}
          </div>
        </div>
      </div>

      {/* Analytics Row 1: Success vs. Failure by Shift + Failure Root Cause Pareto */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pt-1">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Success vs. Failure by Shift</h2>
            <p className="text-xs text-slate-500">
              Overall unique instrument yield &amp; clickable shift comparison
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            <YieldDonutSvg pass={passCount} fail={totalDefectCount} />

            <div className="flex-1 w-full space-y-3">
              {shiftBreakdown.entries.length === 0 ? (
                <div className="text-xs text-slate-500 bg-slate-50 rounded-lg p-4 text-center">
                  No shift data in current selection.
                </div>
              ) : (
                <>
                  {shiftBreakdown.entries.map(([sh, c]) => {
                    const sum = c.pass + c.fail;
                    const pW = (c.pass / Math.max(sum, 1)) * 100;
                    const fW = (c.fail / Math.max(sum, 1)) * 100;
                    const isActive = selectedShift === sh;
                    return (
                      <button
                        type="button"
                        key={sh}
                        onClick={() => {
                          onSelectShift(isActive ? 'ALL' : sh);
                          setPage(1);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-blue-50/70 border-blue-400'
                            : 'border-slate-100 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                          <span className="font-bold text-slate-900">
                            {sh}{' '}
                            <span className="font-normal text-slate-500 text-[11px] tabular-nums">
                              ({SHIFT_TIMINGS[sh] ?? ''}) · {sum} units
                            </span>
                          </span>
                          <span className="tabular-nums text-xs shrink-0">
                            <strong className="text-emerald-700">{c.pass} PASS</strong> ·{' '}
                            <strong className="text-rose-600">{c.fail} NON-PASS</strong> ({pW.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-5 w-full bg-slate-100 rounded-md overflow-hidden flex text-[10px] font-bold text-white">
                          {c.pass > 0 && (
                            <div
                              className="bg-emerald-600 flex items-center justify-center tabular-nums"
                              style={{ width: `${pW}%` }}
                            >
                              {pW >= 10 ? c.pass : ''}
                            </div>
                          )}
                          {c.fail > 0 && (
                            <div
                              className="bg-rose-600 flex items-center justify-center tabular-nums"
                              style={{ width: `${fW}%` }}
                            >
                              {fW >= 10 ? c.fail : ''}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}

                  {/* Shift KPO Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {shiftBreakdown.entries.map(([sh, c]) => {
                      const sum = c.pass + c.fail;
                      const yld = sum ? (c.pass / sum) * 100 : 0;
                      const failR = sum ? (c.fail / sum) * 100 : 0;
                      const ppm = Math.round((c.fail / Math.max(sum, 1)) * 1_000_000);
                      const shAvgFlow = c.rsFlows.length
                        ? (c.rsFlows.reduce((a, b) => a + b, 0) / c.rsFlows.length).toFixed(1)
                        : '—';
                      const shTopCause = Array.from(c.reasons.entries()).sort(
                        (a, b) => b[1] - a[1]
                      )[0];
                      const isBest =
                        shiftBreakdown.entries.length > 1 &&
                        Math.abs(yld - shiftBreakdown.bestYield) < 0.05;

                      return (
                        <div
                          key={`${sh}-kpo`}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-bold text-slate-900">{sh}</span>
                            {isBest ? (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                Best Yield
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 tabular-nums">
                                {failR.toFixed(1)}% Non-Pass
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-1 text-[11px] tabular-nums">
                            <div>
                              <span className="text-slate-500 block text-[10px]">Yield</span>
                              <strong className="text-emerald-700">{yld.toFixed(1)}%</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[10px]">Defect PPM</span>
                              <strong className="text-rose-600">{ppm.toLocaleString()}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[10px]">Avg Flow</span>
                              <strong className="text-slate-900">{shAvgFlow}</strong>
                            </div>
                          </div>
                          <div className="mt-1.5 pt-1.5 border-t border-slate-200/70 text-[10px] text-slate-600 truncate">
                            Top Cause:{' '}
                            <strong className="text-slate-800">
                              {shTopCause ? `${shTopCause[0]} (${shTopCause[1]})` : 'None'}
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Failure Root Cause Pareto */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Failure Root Cause Pareto</h2>
              <p className="text-xs text-slate-500">
                Why failures happened &mdash; click any bar to cross-filter
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums shrink-0">
              {paretoCounts.length} Reason{paretoCounts.length === 1 ? '' : 's'}
            </span>
          </div>

          {!paretoCounts.length ? (
            <div className="flex-1 flex items-center justify-center text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-6">
              No failed/rework instruments in current selection.
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-80 pr-1">
              {(() => {
                let running = 0;
                return paretoCounts.map(([reason, cnt]) => {
                  running += cnt;
                  const barPct = (cnt / maxParetoCnt) * 100;
                  const cumPct = Math.round((running / Math.max(totalParetoMentions, 1)) * 100);
                  const isActive = reasonFilter === reason;
                  return (
                    <button
                      type="button"
                      key={reason}
                      onClick={() => {
                        setReasonFilter(isActive ? 'ALL' : reason);
                        setPage(1);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-rose-50 border-rose-400 ring-1 ring-rose-200'
                          : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className="font-semibold text-slate-900">{reason}</span>
                        <span className="tabular-nums font-bold text-rose-700 shrink-0">
                          {cnt} units{' '}
                          <span className="font-normal text-slate-500">(Cum. {cumPct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 w-full bg-rose-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-rose-600 rounded-full"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </button>
                  );
                });
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Analytics Row 2: Master Gauge / Line Speedometer Comparison */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Master Gauge / Line Comparison
          </h2>
          <p className="text-xs text-slate-500">
            Click Line 1 (Tab 1) or Line 2 (Tab 2) below to view its quality story and pie chart
            analysis
          </p>
        </div>
        {gaugeBreakdown.length === 0 ? (
          <div className="text-xs text-slate-500 bg-slate-50 rounded-lg p-6 text-center">
            No Master Gauge data in current selection.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {gaugeBreakdown.map(([gauge, c]) => (
              <GaugeSpeedometerDial
                key={gauge}
                gauge={gauge}
                pass={c.pass}
                fail={c.fail}
                totalVolume={recordsForLines.length}
                isActive={gaugeFilter === gauge}
                onClick={() => {
                  setGaugeFilter((prev) => (prev === gauge ? 'ALL' : gauge));
                  setPage(1);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Line Story & Full 15-Metric Procedure Breakdown (Replaces Mean Histogram) */}
      <LineStoryPanel
        records={recordsForLines}
        selectedGauge={gaugeFilter}
        availableGauges={masterGauges}
        onSelectGauge={(g) => {
          setGaugeFilter(g);
          setPage(1);
        }}
      />

      {/* Unique Equipment Registry Table (All 8 Required Fields + Category + Failure Reason) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Unique Equipment Registry (8 Core Parameters)
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Showing {sortedRows.length ? startIdx + 1 : 0}–
              {Math.min(startIdx + visibleRows.length, sortedRows.length)} of{' '}
              {sortedRows.length.toLocaleString()} unique instruments (0 duplicate Instrument IDs)
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Rows:</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                const val = e.target.value;
                setPageSize(val === 'ALL' ? 'ALL' : Number(val));
                setPage(1);
              }}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value="ALL">All</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-3 whitespace-nowrap text-center">Report</th>
                {(
                  [
                    ['instrumentId', 'Instrument ID', false],
                    ['shift', 'Shift', false],
                    ['masterGauge', 'Master Gauge', false],
                    ['rangeSettingStatus', 'Range Setting Status', false],
                    ['rangeSettingFlowRateLpm', 'RS Flow (LPM)', true],
                    ['rangeSettingPressureBar', 'RS Pressure (bar)', true],
                    ['timeDelayElapsedSec', 'TD Elapsed (sec)', true],
                    ['timeDelayFlowRate30sLpm', 'TD Flow 30s (LPM)', true],
                    ['category', 'Category', false],
                    ['failureReason', 'Failure Reason', false],
                  ] as [SortKey, string, boolean][]
                ).map(([key, label, isNum]) => (
                  <th
                    key={key}
                    onClick={() => toggleSort(key)}
                    className={`py-3 px-3 whitespace-nowrap cursor-pointer select-none hover:bg-slate-100 ${
                      isNum ? 'text-right' : ''
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {label}
                      <ArrowUpDown
                        className={`w-3 h-3 ${
                          sortKey === key ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                    </span>
                  </th>
                ))}
                <th className="py-3 px-2 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-500">
                    No instruments match current filters. Adjust filters or import CSV files.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const isExpanded = expandedId === row.instrumentId;
                  const isPass = row.category === 'PASS';
                  const isRework = row.category === 'REWORK';
                  return (
                    <React.Fragment key={row.instrumentId}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : row.instrumentId)}
                        className={`cursor-pointer transition-colors ${
                          isRework
                            ? 'bg-amber-50/35 hover:bg-amber-50/70'
                            : !isPass
                              ? 'bg-rose-50/35 hover:bg-rose-50/70'
                              : 'hover:bg-slate-50'
                        }`}
                      >
                        <td
                          className="py-2 px-3 whitespace-nowrap text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => downloadInstrumentQualityReport(row)}
                            title={`Download Quality Test Report for ${row.instrumentId}`}
                            aria-label={`Download Quality Test Report for ${row.instrumentId}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white text-[#004A99] hover:bg-blue-50 hover:border-blue-300 text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>Report</span>
                          </button>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {row.instrumentId}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-700 whitespace-nowrap">
                          {getDisplayShift(row)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {row.masterGauge}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              row.rangeSettingStatus === 'PASS'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {row.rangeSettingStatus === 'PASS' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            {row.rangeSettingStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-800 whitespace-nowrap">
                          {row.rangeSettingFlowRateLpm !== null
                            ? row.rangeSettingFlowRateLpm.toFixed(2)
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-800 whitespace-nowrap">
                          {row.rangeSettingPressureBar !== null
                            ? row.rangeSettingPressureBar.toFixed(2)
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-800 whitespace-nowrap">
                          {row.timeDelayElapsedSec !== null
                            ? row.timeDelayElapsedSec.toFixed(0)
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-800 whitespace-nowrap">
                          {row.timeDelayFlowRate30sLpm !== null
                            ? row.timeDelayFlowRate30sLpm.toFixed(2)
                            : '—'}
                        </td>
                        <td
                          className="py-2.5 px-3 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            {isRework && <Wrench className="w-3 h-3 text-amber-600" />}
                            <select
                              aria-label={`Categorize ${row.instrumentId}`}
                              value={row.category}
                              onChange={(e) =>
                                onChangeCategory(
                                  row.instrumentId,
                                  e.target.value as InstrumentCategory
                                )
                              }
                              className={`text-[11px] font-bold rounded-full px-2 py-0.5 border cursor-pointer focus:outline-none ${
                                row.category === 'PASS'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : row.category === 'REWORK'
                                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              <option value="PASS">PASS</option>
                              <option value="FAIL">FAIL</option>
                              <option value="REWORK">REWORK</option>
                            </select>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 min-w-[200px]">
                          {row.detailReasons.length ? (
                            <div className="flex flex-wrap gap-1">
                              {row.detailReasons.map((rsn, idx) => (
                                <span
                                  key={idx}
                                  className="inline-block px-2 py-0.5 rounded bg-rose-100/80 text-rose-800 border border-rose-200 text-[11px] font-medium"
                                >
                                  {rsn}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-slate-400">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50/90 border-b border-slate-200">
                          <td colSpan={12} className="px-4 py-3 text-xs text-slate-600">
                            <div className="flex flex-wrap gap-6">
                              <div>
                                <span className="font-semibold text-slate-800">Category:</span>{' '}
                                <span
                                  className={
                                    isPass
                                      ? 'text-emerald-700 font-bold'
                                      : isRework
                                        ? 'text-amber-700 font-bold'
                                        : 'text-rose-700 font-bold'
                                  }
                                >
                                  {row.category}
                                </span>
                              </div>
                              <div>
                                <span className="font-semibold text-slate-800">Tested At:</span>{' '}
                                <span className="font-mono">
                                  {getRecordDate(row)} {getRecordTime(row)}
                                </span>
                              </div>
                              <div>
                                <span className="font-semibold text-slate-800">Failed Stage:</span>{' '}
                                {row.failedStage}
                              </div>
                              <div>
                                <span className="font-semibold text-slate-800">Raw Shift Tag:</span>{' '}
                                {row.rawShift}
                              </div>
                              <div>
                                <span className="font-semibold text-slate-800">
                                  Detailed Reasons:
                                </span>{' '}
                                {row.detailReasons.length
                                  ? row.detailReasons.join(' | ')
                                  : 'Passed all test stages'}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

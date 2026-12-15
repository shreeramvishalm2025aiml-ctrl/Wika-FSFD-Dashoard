import React, { useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { InstrumentTestRecord } from '../data/calibrationData';

interface LineStoryPanelProps {
  records: InstrumentTestRecord[];
  selectedGauge: string;
  availableGauges: string[];
  onSelectGauge: (gauge: string) => void;
}

interface PieSlice {
  label: string;
  count: number;
  color: string;
}

const SvgPieChart: React.FC<{
  title: string;
  subtitle: string;
  slices: PieSlice[];
  centerLabel: string;
  emptyText: string;
}> = ({ title, subtitle, slices, centerLabel, emptyText }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.count, 0);
  const nonZero = slices.filter((s) => s.count > 0);

  const cx = 76;
  const cy = 76;
  const r = 60;

  let cumulativeAngle = -Math.PI / 2;

  const arcPaths = nonZero.map((sl, idx) => {
    const fraction = sl.count / Math.max(total, 1);
    const angle = fraction * Math.PI * 2;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle = endAngle;

    if (fraction >= 0.9999) {
      return { sl, idx, fullCircle: true, d: '' };
    }

    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;
    const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(
      2
    )} ${y2.toFixed(2)} Z`;

    return { sl, idx, fullCircle: false, d };
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col">
      <div className="mb-3">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">{title}</h3>
        <p className="text-[11px] text-slate-500">{subtitle}</p>
      </div>

      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center text-xs text-slate-500 py-8">
          {emptyText}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-4 flex-1">
          <svg
            width="152"
            height="152"
            viewBox="0 0 152 152"
            className="shrink-0 select-none"
            role="img"
            aria-label={title}
          >
            {arcPaths.map(({ sl, idx, fullCircle, d }) =>
              fullCircle ? (
                <circle
                  key={sl.label}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={sl.color}
                  stroke="#ffffff"
                  strokeWidth="2"
                  opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.65}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer transition-opacity"
                />
              ) : (
                <path
                  key={sl.label}
                  d={d}
                  fill={sl.color}
                  stroke="#ffffff"
                  strokeWidth="2"
                  opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.65}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer transition-opacity"
                />
              )
            )}
            <circle cx={cx} cy={cy} r={26} fill="#ffffff" />
            <text
              x={cx}
              y={cy - 1}
              textAnchor="middle"
              className="fill-slate-900 text-[14px] font-extrabold tabular-nums"
            >
              {hoveredIdx !== null && nonZero[hoveredIdx]
                ? `${Math.round((nonZero[hoveredIdx].count / total) * 100)}%`
                : total}
            </text>
            <text
              x={cx}
              y={cy + 11}
              textAnchor="middle"
              className="fill-slate-500 text-[8.5px] font-bold uppercase"
            >
              {hoveredIdx !== null ? 'Share' : centerLabel}
            </text>
          </svg>

          <div className="flex-1 w-full space-y-1.5 text-xs">
            {nonZero.map((sl, idx) => {
              const pct = ((sl.count / total) * 100).toFixed(1);
              return (
                <div
                  key={sl.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`flex items-center justify-between gap-2 px-2 py-1 rounded-md transition-colors ${
                    hoveredIdx === idx ? 'bg-white shadow-2xs' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: sl.color }}
                    />
                    <span className="truncate text-slate-700 font-medium" title={sl.label}>
                      {sl.label}
                    </span>
                  </span>
                  <span className="tabular-nums font-bold text-slate-900 shrink-0">
                    {sl.count}{' '}
                    <span className="text-[11px] font-normal text-slate-500">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const LineStoryPanel: React.FC<LineStoryPanelProps> = ({
  records,
  selectedGauge,
  availableGauges,
  onSelectGauge,
}) => {
  const lineScoped = useMemo(
    () =>
      selectedGauge === 'ALL'
        ? records
        : records.filter((r) => r.masterGauge === selectedGauge),
    [records, selectedGauge]
  );

  const passUnits = useMemo(
    () => lineScoped.filter((r) => r.category === 'PASS'),
    [lineScoped]
  );
  const failUnits = useMemo(
    () => lineScoped.filter((r) => r.category === 'FAIL'),
    [lineScoped]
  );
  const reworkUnits = useMemo(
    () => lineScoped.filter((r) => r.category === 'REWORK'),
    [lineScoped]
  );

  // Reason Breakdown for Why It Failed Pie Chart
  const failureSlices = useMemo<PieSlice[]>(() => {
    const nonPass = lineScoped.filter((r) => r.category !== 'PASS');
    const counts = new Map<string, number>();
    for (const r of nonPass) {
      const reasons = r.detailReasons.length
        ? r.detailReasons
        : r.failureReason
          ? [r.failureReason]
          : ['Unknown Failure'];
      for (const rsn of reasons) {
        counts.set(rsn, (counts.get(rsn) || 0) + 1);
      }
    }
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const palette = ['#e11d48', '#f97316', '#eab308', '#8b5cf6', '#0ea5e9', '#64748b'];
    const top5 = sorted.slice(0, 5).map(([label, count], idx) => ({
      label,
      count,
      color: palette[idx],
    }));
    const otherSum = sorted.slice(5).reduce((s, [, c]) => s + c, 0);
    if (otherSum > 0) {
      top5.push({ label: 'Other Reasons', count: otherSum, color: palette[5] });
    }
    return top5;
  }, [lineScoped]);

  const outcomeSlices: PieSlice[] = [
    { label: 'Passed (First Pass)', count: passUnits.length, color: '#059669' },
    { label: 'Passed in Rework', count: reworkUnits.length, color: '#f59e0b' },
    { label: 'Failed', count: failUnits.length, color: '#e11d48' },
  ];

  const lineLabel = selectedGauge === 'ALL' ? 'All Lines Combined' : selectedGauge;
  const totalLine = lineScoped.length;
  const passPct = totalLine ? ((passUnits.length / totalLine) * 100).toFixed(1) : '0.0';
  const failPct = totalLine ? ((failUnits.length / totalLine) * 100).toFixed(1) : '0.0';
  const reworkPct = totalLine ? ((reworkUnits.length / totalLine) * 100).toFixed(1) : '0.0';
  const topCause = failureSlices[0];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
      {/* Header + Line Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Line Quality Story &amp; Final Output Analysis — {lineLabel}
          </h2>
          <p className="text-xs text-slate-500">
            Click a line to see how many passed, failed, why they failed, and reworked
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => onSelectGauge('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              selectedGauge === 'ALL'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Lines
          </button>
          {availableGauges.map((g) => (
            <button
              type="button"
              key={g}
              onClick={() => onSelectGauge(g)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                selectedGauge === g
                  ? 'bg-[#004A99] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Narrative Quality Story Banner */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-xs text-slate-800 space-y-3">
        <div className="leading-relaxed">
          <span className="font-bold text-[#004A99] uppercase tracking-wide mr-1.5">
            Line Story:
          </span>
          On <strong>{lineLabel}</strong>, <strong>{totalLine.toLocaleString()}</strong> unique
          instruments were tested:{' '}
          <strong className="text-emerald-700">
            {passUnits.length} passed ({passPct}%)
          </strong>
          ,{' '}
          <strong className="text-amber-700">
            {reworkUnits.length} were reworked and passed in rework ({reworkPct}%)
          </strong>
          , and{' '}
          <strong className="text-rose-700">
            {failUnits.length} failed ({failPct}%)
          </strong>
          .
          {topCause ? (
            <>
              {' '}
              The #1 reason for failure/rework was <strong>{topCause.label}</strong> (
              <strong>{topCause.count}</strong> occurrences).
            </>
          ) : (
            <> Zero defects or rework occurred on this selection.</>
          )}
        </div>

        {/* 5-Stage Final Output Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Total Tested</div>
            <div className="text-lg font-extrabold text-slate-900 tabular-nums">{totalLine}</div>
          </div>
          <div className="bg-white rounded-lg border border-emerald-200 px-3 py-2">
            <div className="text-[10px] font-bold text-emerald-700 uppercase flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Passed
            </div>
            <div className="text-lg font-extrabold text-emerald-700 tabular-nums">
              {passUnits.length}
            </div>
          </div>
          <div className="bg-white rounded-lg border border-amber-200 px-3 py-2">
            <div className="text-[10px] font-bold text-amber-700 uppercase flex items-center gap-1">
              <RefreshCw className="w-3 h-3" /> Reworked
            </div>
            <div className="text-lg font-extrabold text-amber-700 tabular-nums">
              {reworkUnits.length}
            </div>
          </div>
          <div className="bg-white rounded-lg border border-amber-200 px-3 py-2">
            <div className="text-[10px] font-bold text-emerald-700 uppercase">
              Passed in Rework
            </div>
            <div className="text-lg font-extrabold text-emerald-700 tabular-nums">
              {reworkUnits.length}
            </div>
          </div>
          <div className="bg-white rounded-lg border border-rose-200 px-3 py-2">
            <div className="text-[10px] font-bold text-rose-700 uppercase flex items-center gap-1">
              <XCircle className="w-3 h-3" /> Failed
            </div>
            <div className="text-lg font-extrabold text-rose-700 tabular-nums">
              {failUnits.length}
            </div>
          </div>
        </div>
      </div>

      {/* 2 Pie Charts: Outcome Disposition + Why It Failed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SvgPieChart
          title="Outcome Breakdown Pie Chart"
          subtitle="Passed vs. Passed in Rework vs. Failed"
          slices={outcomeSlices}
          centerLabel="Units"
          emptyText="No instruments tested for this selection."
        />
        <SvgPieChart
          title="Why It Failed Pie Chart"
          subtitle="Root-cause share across failed & reworked units"
          slices={failureSlices}
          centerLabel="Reasons"
          emptyText="0 failures — 100% clean run on this selection!"
        />
      </div>
    </div>
  );
};

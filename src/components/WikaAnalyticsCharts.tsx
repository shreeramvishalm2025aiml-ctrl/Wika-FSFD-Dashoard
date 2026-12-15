import React, { useState } from 'react';
import { InstrumentTestRecord } from '../data/calibrationData';

interface YieldDonutProps {
  pass: number;
  fail: number;
}

export const YieldDonutSvg: React.FC<YieldDonutProps> = ({ pass, fail }) => {
  const total = pass + fail;
  const passPct = total ? (pass / total) * 100 : 0;
  const radius = 62;
  const circ = 2 * Math.PI * radius;
  const passDash = (passPct / 100) * circ;
  const failDash = circ - passDash;

  return (
    <div className="flex flex-col items-center justify-center shrink-0">
      <svg width="168" height="168" viewBox="0 0 168 168" role="img" aria-label="Success vs Failure Yield">
        <circle cx="84" cy="84" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="20" />
        {total > 0 && (
          <>
            <circle
              cx="84"
              cy="84"
              r={radius}
              fill="none"
              stroke="#e11d48"
              strokeWidth="20"
              strokeDasharray={`${failDash} ${circ}`}
              strokeDashoffset={-passDash}
              transform="rotate(-90 84 84)"
            />
            <circle
              cx="84"
              cy="84"
              r={radius}
              fill="none"
              stroke="#059669"
              strokeWidth="20"
              strokeDasharray={`${passDash} ${circ}`}
              strokeDashoffset={0}
              transform="rotate(-90 84 84)"
            />
          </>
        )}
        <text
          x="84"
          y="80"
          textAnchor="middle"
          className="fill-slate-900 font-extrabold text-[22px] tabular-nums"
        >
          {passPct.toFixed(1)}%
        </text>
        <text
          x="84"
          y="99"
          textAnchor="middle"
          className="fill-slate-500 font-bold text-[10px] tracking-wider uppercase"
        >
          PASS YIELD
        </text>
      </svg>
      <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 mt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
          PASS: <span className="tabular-nums">{pass.toLocaleString()}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
          FAIL: <span className="tabular-nums">{fail.toLocaleString()}</span>
        </span>
      </div>
    </div>
  );
};

interface GaugeDialProps {
  gauge: string;
  pass: number;
  fail: number;
  totalVolume: number;
  isActive: boolean;
  onClick: () => void;
}

export const GaugeSpeedometerDial: React.FC<GaugeDialProps> = ({
  gauge,
  pass,
  fail,
  totalVolume,
  isActive,
  onClick,
}) => {
  const total = pass + fail;
  const yld = total ? (pass / total) * 100 : 0;
  const share = totalVolume ? ((total / totalVolume) * 100).toFixed(1) : '0.0';

  const r = 56;
  const cx = 80;
  const cy = 72;
  const halfCirc = Math.PI * r;
  const fillLen = (yld / 100) * halfCirc;
  const angleRad = Math.PI - (yld / 100) * Math.PI;
  const nx = cx + (r - 12) * Math.cos(angleRad);
  const ny = cy - (r - 12) * Math.sin(angleRad);
  const strokeColor = yld >= 80 ? '#059669' : yld >= 50 ? '#d97706' : '#e11d48';
  const arcPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;

  return (
    <button
      type="button"
      onClick={onClick}
      title={`Click to filter by ${gauge}`}
      className={`w-full text-left rounded-xl border p-4 transition-all cursor-pointer ${
        isActive
          ? 'bg-blue-50/70 border-blue-500 ring-2 ring-blue-100'
          : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-white'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-bold text-slate-900 truncate">{gauge}</span>
        <span className="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
          {share}% vol
        </span>
      </div>

      <svg className="w-full max-w-[170px] mx-auto block" viewBox="0 0 160 90">
        <path d={arcPath} fill="none" stroke="#e2e8f0" strokeWidth="13" strokeLinecap="round" />
        {yld > 0 && (
          <path
            d={arcPath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={`${fillLen} ${halfCirc}`}
          />
        )}
        <line
          x1={cx}
          y1={cy}
          x2={nx.toFixed(1)}
          y2={ny.toFixed(1)}
          stroke="#0f172a"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="4.5" fill="#0f172a" />
        <text
          x={cx}
          y={cy - 16}
          textAnchor="middle"
          fontSize="19"
          fontWeight="800"
          fill={strokeColor}
        >
          {yld.toFixed(1)}%
        </text>
        <text x="20" y="86" fontSize="9" fontWeight="600" fill="#94a3b8">
          0%
        </text>
        <text x={cx} y="86" textAnchor="middle" fontSize="9" fontWeight="700" fill="#64748b">
          YIELD
        </text>
        <text x="140" y="86" textAnchor="end" fontSize="9" fontWeight="600" fill="#94a3b8">
          100%
        </text>
      </svg>

      <div className="grid grid-cols-3 gap-2 pt-2 mt-1 border-t border-slate-200/80 text-center">
        <div>
          <div className="text-sm font-bold text-slate-900 tabular-nums">{total}</div>
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Unique</div>
        </div>
        <div>
          <div className="text-sm font-bold text-emerald-700 tabular-nums">{pass}</div>
          <div className="text-[10px] text-slate-500 uppercase font-semibold">PASS</div>
        </div>
        <div>
          <div className="text-sm font-bold text-rose-600 tabular-nums">{fail}</div>
          <div className="text-[10px] text-slate-500 uppercase font-semibold">FAIL</div>
        </div>
      </div>
    </button>
  );
};

export type ProcessParamKey =
  | 'rangeSettingFlowRateLpm'
  | 'rangeSettingPressureBar'
  | 'timeDelayElapsedSec'
  | 'timeDelayFlowRate30sLpm';

const PARAM_CONFIG: Record<ProcessParamKey, { short: string; label: string; unit: string }> = {
  rangeSettingFlowRateLpm: {
    short: 'Flow (LPM)',
    label: 'Range Setting Procedure Flow Rate (LPM)',
    unit: 'LPM',
  },
  rangeSettingPressureBar: {
    short: 'Press (bar)',
    label: 'Range Setting Procedure Pressure (bar)',
    unit: 'bar',
  },
  timeDelayElapsedSec: {
    short: 'TD Time (s)',
    label: 'Time Delay Procedure Elapsed Time (sec)',
    unit: 'sec',
  },
  timeDelayFlowRate30sLpm: {
    short: 'TD Flow 30s',
    label: 'Time Delay Procedure Flow Rate (LPM) - 30s',
    unit: 'LPM',
  },
};

export const ParameterHistogramChart: React.FC<{ records: InstrumentTestRecord[] }> = ({
  records,
}) => {
  const [selectedParam, setSelectedParam] = useState<ProcessParamKey>('rangeSettingFlowRateLpm');
  const [hoveredBin, setHoveredBin] = useState<number | null>(null);

  const meta = PARAM_CONFIG[selectedParam];

  const getVals = (outcome: 'SUCCESS' | 'FAILURE'): number[] =>
    records
      .filter((r) => r.overallResult === outcome)
      .map((r) => r[selectedParam])
      .filter((v): v is number => v !== null && Number.isFinite(v));

  const pVals = getVals('SUCCESS');
  const fVals = getVals('FAILURE');

  const summarize = (vals: number[]) =>
    vals.length
      ? {
          min: Math.min(...vals),
          avg: vals.reduce((a, b) => a + b, 0) / vals.length,
          max: Math.max(...vals),
          n: vals.length,
        }
      : null;

  const pStat = summarize(pVals);
  const fStat = summarize(fVals);
  const allVals = [...pVals, ...fVals];

  const fmt = (v: number, dec = 2) => v.toFixed(dec);

  const renderStatBox = (
    title: string,
    tone: 'pass' | 'fail',
    st: ReturnType<typeof summarize>
  ) => (
    <div
      className={`rounded-lg border p-3 ${
        tone === 'pass'
          ? 'bg-emerald-50/50 border-emerald-200'
          : 'bg-rose-50/50 border-rose-200'
      }`}
    >
      <div
        className={`text-[11px] font-bold uppercase tracking-wide ${
          tone === 'pass' ? 'text-emerald-800' : 'text-rose-800'
        }`}
      >
        {title} ({st ? st.n.toLocaleString() : 0} units)
      </div>
      {st ? (
        <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
          <div>
            <div className="text-[10px] text-slate-500">Min</div>
            <div className="font-bold text-slate-900 tabular-nums">{fmt(st.min)}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Mean</div>
            <div className="font-bold text-slate-900 tabular-nums">
              {fmt(st.avg)} {meta.unit}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Max</div>
            <div className="font-bold text-slate-900 tabular-nums">{fmt(st.max)}</div>
          </div>
        </div>
      ) : (
        <div className="text-xs text-slate-400 mt-2">No recorded values</div>
      )}
    </div>
  );

  // Build 12-bin Histogram
  const minV = allVals.length ? Math.min(...allVals) : 0;
  const maxV = allVals.length ? Math.max(...allVals) : 1;
  const span = maxV - minV || 1;
  const binCount = 12;
  const binW = span / binCount;

  const pBins = new Array(binCount).fill(0);
  const fBins = new Array(binCount).fill(0);
  const toBin = (v: number) => Math.min(binCount - 1, Math.max(0, Math.floor((v - minV) / binW)));
  for (const v of pVals) pBins[toBin(v)]++;
  for (const v of fVals) fBins[toBin(v)]++;

  const pPcts = pBins.map((c) => (pVals.length ? (c / pVals.length) * 100 : 0));
  const fPcts = fBins.map((c) => (fVals.length ? (c / fVals.length) * 100 : 0));
  const maxPct = Math.max(10, ...pPcts, ...fPcts);

  const W = 560;
  const H = 185;
  const padL = 38;
  const padR = 16;
  const padT = 36;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const colW = plotW / binCount;
  const scaleX = (v: number) => padL + ((v - minV) / span) * plotW;
  const scaleY = (pct: number) => padT + plotH - (pct / maxPct) * plotH;

  // Collision-free mean reference lines
  const meanLines: { x: number; color: string; label: string }[] = [];
  const fmtMean = (v: number) => (Math.abs(v) < 10 ? fmt(v, 2) : fmt(v, 1));
  if (pStat) meanLines.push({ x: scaleX(pStat.avg), color: '#059669', label: `PASS μ=${fmtMean(pStat.avg)}` });
  if (fStat) meanLines.push({ x: scaleX(fStat.avg), color: '#e11d48', label: `FAIL μ=${fmtMean(fStat.avg)}` });
  meanLines.sort((a, b) => a.x - b.x);
  const tooClose = meanLines.length === 2 && Math.abs(meanLines[1].x - meanLines[0].x) < 105;

  return (
    <div className="space-y-3">
      {/* Parameter Selector Pills */}
      <div className="inline-flex flex-wrap gap-1 bg-slate-100 p-1 rounded-lg">
        {(Object.keys(PARAM_CONFIG) as ProcessParamKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelectedParam(key)}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              selectedParam === key
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {PARAM_CONFIG[key].short}
          </button>
        ))}
      </div>

      {/* Min / Mean / Max Summary Boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {renderStatBox('PASS Distribution', 'pass', pStat)}
        {renderStatBox('FAIL Distribution', 'fail', fStat)}
      </div>

      {/* Overlaid Histogram */}
      {!allVals.length ? (
        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
          No parameter measurements in current selection.
        </div>
      ) : (
        <div className="bg-slate-50/60 border border-slate-200/80 rounded-xl p-3">
          <svg
            className="w-full h-44 select-none"
            viewBox={`0 0 ${W} ${H}`}
            aria-label={`Distribution Histogram for ${meta.label}`}
          >
            {[0, 0.5, 1].map((t) => {
              const y = padT + plotH * (1 - t);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray={t === 0 ? '' : '3 3'}
                  />
                  <text
                    x={padL - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-400 text-[9.5px] tabular-nums"
                  >
                    {Math.round(maxPct * t)}%
                  </text>
                </g>
              );
            })}

            {/* Paired Bars */}
            {Array.from({ length: binCount }, (_, i) => {
              const x0 = padL + i * colW;
              const bw = Math.max(4, (colW - 6) / 2);
              const pH = (pPcts[i] / maxPct) * plotH;
              const fH = (fPcts[i] / maxPct) * plotH;
              return (
                <g
                  key={i}
                  onMouseEnter={() => setHoveredBin(i)}
                  onMouseLeave={() => setHoveredBin(null)}
                  className="cursor-pointer"
                >
                  <rect x={x0} y={padT} width={colW} height={plotH} fill="transparent" />
                  {pBins[i] > 0 && (
                    <rect
                      x={x0 + 2}
                      y={padT + plotH - pH}
                      width={bw}
                      height={pH}
                      rx="2.5"
                      fill="#059669"
                      opacity={hoveredBin === i ? 1 : 0.82}
                    />
                  )}
                  {fBins[i] > 0 && (
                    <rect
                      x={x0 + 3 + bw}
                      y={padT + plotH - fH}
                      width={bw}
                      height={fH}
                      rx="2.5"
                      fill="#e11d48"
                      opacity={hoveredBin === i ? 1 : 0.85}
                    />
                  )}
                </g>
              );
            })}

            {/* Frequency Lines */}
            {pPcts.some((p) => p > 0) && (
              <polyline
                fill="none"
                stroke="#047857"
                strokeWidth="1.8"
                opacity="0.9"
                points={pPcts
                  .map((p, i) => `${(padL + (i + 0.5) * colW).toFixed(1)},${scaleY(p).toFixed(1)}`)
                  .join(' ')}
              />
            )}
            {fPcts.some((p) => p > 0) && (
              <polyline
                fill="none"
                stroke="#be123c"
                strokeWidth="1.8"
                opacity="0.9"
                points={fPcts
                  .map((p, i) => `${(padL + (i + 0.5) * colW).toFixed(1)},${scaleY(p).toFixed(1)}`)
                  .join(' ')}
              />
            )}

            {/* Mean Lines */}
            {meanLines.map((it, idx) => {
              let tx = it.x;
              let anchor: 'start' | 'middle' | 'end' = 'middle';
              let ty = padT - 9;

              if (tooClose) {
                if (idx === 0) {
                  if (it.x - padL >= 84) {
                    anchor = 'end';
                    tx = it.x - 5;
                  } else {
                    anchor = 'start';
                    tx = it.x + 5;
                    ty = padT - 22;
                  }
                } else {
                  if (W - padR - it.x >= 84) {
                    anchor = 'start';
                    tx = it.x + 5;
                  } else {
                    anchor = 'end';
                    tx = it.x - 5;
                    ty = padT - 22;
                  }
                }
              } else {
                tx = Math.min(W - padR - 42, Math.max(padL + 42, it.x));
              }

              return (
                <g key={it.label}>
                  <line
                    x1={it.x}
                    y1={padT - 4}
                    x2={it.x}
                    y2={padT + plotH}
                    stroke={it.color}
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor={anchor}
                    fontSize="10"
                    fontWeight="700"
                    fill={it.color}
                  >
                    {it.label}
                  </text>
                </g>
              );
            })}

            {/* X-Axis Ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const val = minV + span * t;
              const x = padL + plotW * t;
              const anchor = t === 0 ? 'start' : t === 1 ? 'end' : 'middle';
              return (
                <text
                  key={t}
                  x={x}
                  y={H - 8}
                  textAnchor={anchor}
                  className="fill-slate-500 text-[9.5px] tabular-nums"
                >
                  {fmt(val, 1)}
                  {t === 1 ? ` ${meta.unit}` : ''}
                </text>
              );
            })}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-1 text-[11px] text-slate-600">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> PASS % Share
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-600" /> FAIL % Share
              </span>
            </div>
            {hoveredBin !== null ? (
              <span className="font-semibold text-slate-900 tabular-nums">
                {fmt(minV + hoveredBin * binW, 1)}–{fmt(minV + (hoveredBin + 1) * binW, 1)}{' '}
                {meta.unit} · PASS: {pBins[hoveredBin]} ({pPcts[hoveredBin].toFixed(1)}%) · FAIL:{' '}
                {fBins[hoveredBin]} ({fPcts[hoveredBin].toFixed(1)}%)
              </span>
            ) : (
              <span className="text-slate-400">Hover bars for exact bin counts</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

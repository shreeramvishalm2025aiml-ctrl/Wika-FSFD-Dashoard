import React, { useState } from 'react';
import { HourlyOutputPoint, SpcPoint } from '../data/manufacturingData';

interface OeeRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  colorClass?: string;
}

export const OeeGaugeRing: React.FC<OeeRingProps> = ({
  value,
  size = 68,
  strokeWidth = 6,
  label,
  colorClass,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const autoColor =
    colorClass ??
    (clamped >= 85
      ? 'text-emerald-600'
      : clamped >= 75
        ? 'text-amber-500'
        : 'text-rose-600');

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-100"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${autoColor} transition-all duration-500`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-bold text-slate-900 tabular-nums leading-none">
          {clamped.toFixed(1)}%
        </span>
        {label && (
          <span className="text-[10px] font-medium text-slate-500 mt-0.5 uppercase tracking-wide">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};

interface HourlyChartProps {
  data: HourlyOutputPoint[];
  selectedLine: string;
}

export const HourlyProductionChart: React.FC<HourlyChartProps> = ({ data, selectedLine }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const getActualForLine = (pt: HourlyOutputPoint): number => {
    switch (selectedLine) {
      case 'LINE_1':
        return pt.line1;
      case 'LINE_2':
        return pt.line2;
      case 'LINE_3':
        return pt.line3;
      case 'LINE_4':
        return pt.line4;
      default:
        return pt.actual;
    }
  };

  const getTargetForLine = (pt: HourlyOutputPoint): number => {
    switch (selectedLine) {
      case 'LINE_1':
        return 115;
      case 'LINE_2':
        return 95;
      case 'LINE_3':
        return 76;
      case 'LINE_4':
        return 64;
      default:
        return pt.target;
    }
  };

  const maxVal = Math.max(
    ...data.map((d) => Math.max(getActualForLine(d), getTargetForLine(d))),
    10
  ) * 1.15;

  return (
    <div className="w-full">
      <div className="relative h-56 flex items-end gap-2 sm:gap-4 pt-6 pb-2 border-b border-slate-200">
        {data.map((pt, idx) => {
          const actual = getActualForLine(pt);
          const target = getTargetForLine(pt);
          const actualPct = (actual / maxVal) * 100;
          const targetPct = (target / maxVal) * 100;
          const metTarget = actual >= target;

          return (
            <div
              key={pt.hour}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
            >
              {/* Hover Tooltip */}
              {hoveredIdx === idx && (
                <div className="absolute -top-2 z-20 -translate-y-full bg-slate-900 text-white text-xs rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                  <div className="font-semibold">{pt.hour} Shift Output</div>
                  <div className="tabular-nums text-slate-200">
                    Actual: <span className="font-bold text-white">{actual}</span> / Target: {target}
                  </div>
                  <div className="tabular-nums text-rose-300 text-[11px]">Scrap: {pt.scrap} units</div>
                </div>
              )}

              {/* Target marker line */}
              <div
                style={{ bottom: `${targetPct}%` }}
                className="absolute left-0 right-0 border-t-2 border-dashed border-slate-400/80 z-10 pointer-events-none"
              />

              {/* Bar */}
              <div
                style={{ height: `${actualPct}%` }}
                className={`w-full max-w-[42px] rounded-t-md transition-all duration-300 ${
                  metTarget
                    ? 'bg-emerald-500 group-hover:bg-emerald-600'
                    : actual >= target * 0.88
                      ? 'bg-blue-600 group-hover:bg-blue-700'
                      : 'bg-amber-500 group-hover:bg-amber-600'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* X-Axis labels */}
      <div className="flex gap-2 sm:gap-4 mt-2">
        {data.map((pt) => (
          <div key={pt.hour} className="flex-1 text-center text-[11px] font-medium text-slate-500 tabular-nums">
            {pt.hour}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> At/Above Takt
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" /> Within 12%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Takt Lag
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-slate-400" /> Hourly Takt Target
        </span>
      </div>
    </div>
  );
};

interface SpcChartProps {
  points: SpcPoint[];
  ucl: number;
  cl: number;
  lcl: number;
}

export const SpcControlChart: React.FC<SpcChartProps> = ({ points, ucl, cl, lcl }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const width = 680;
  const height = 220;
  const padX = 44;
  const padY = 22;

  const minVal = -0.22;
  const maxVal = 0.28;

  const toX = (i: number) =>
    padX + (i / Math.max(points.length - 1, 1)) * (width - padX * 2);
  const toY = (v: number) =>
    padY + ((maxVal - v) / (maxVal - minVal)) * (height - padY * 2);

  const polyline = points.map((p, i) => `${toX(i)},${toY(p.value)}`).join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[520px] h-56 select-none">
        {/* Control Limit Bands */}
        <line x1={padX} y1={toY(ucl)} x2={width - padX} y2={toY(ucl)} stroke="#e11d48" strokeWidth="1.5" strokeDasharray="5 4" />
        <line x1={padX} y1={toY(cl)} x2={width - padX} y2={toY(cl)} stroke="#0f766e" strokeWidth="1.5" />
        <line x1={padX} y1={toY(lcl)} x2={width - padX} y2={toY(lcl)} stroke="#e11d48" strokeWidth="1.5" strokeDasharray="5 4" />

        {/* Limit Labels */}
        <text x={8} y={toY(ucl) + 4} className="fill-rose-600 text-[10px] font-semibold tabular-nums">
          UCL {ucl.toFixed(2)}
        </text>
        <text x={8} y={toY(cl) + 4} className="fill-teal-700 text-[10px] font-semibold tabular-nums">
          CL {cl.toFixed(2)}
        </text>
        <text x={8} y={toY(lcl) + 4} className="fill-rose-600 text-[10px] font-semibold tabular-nums">
          LCL {lcl.toFixed(2)}
        </text>

        {/* Data Line */}
        <polyline fill="none" stroke="#2563eb" strokeWidth="2.2" points={polyline} />

        {/* Sample Points */}
        {points.map((pt, i) => {
          const cx = toX(i);
          const cy = toY(pt.value);
          const isOoc = pt.outOfControl || pt.value > ucl || pt.value < lcl;
          const isActive = activeIdx === i;

          return (
            <g
              key={pt.sample}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(i)}
              onMouseLeave={() => setActiveIdx(null)}
            >
              {isOoc && (
                <circle cx={cx} cy={cy} r={10} className="fill-rose-500/20 animate-pulse" />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isActive ? 6 : 4.5}
                className={isOoc ? 'fill-rose-600 stroke-white stroke-2' : 'fill-blue-600 stroke-white stroke-2'}
              />
              <text
                x={cx}
                y={height - 4}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] tabular-nums"
              >
                {pt.sample}
              </text>
              {isActive && (
                <g transform={`translate(${Math.min(Math.max(cx - 55, 45), width - 135)}, ${Math.max(cy - 44, 6)})`}>
                  <rect width="120" height="34" rx="6" className="fill-slate-900" />
                  <text x="8" y="14" className="fill-white text-[10px] font-semibold">
                    {pt.sample}: {pt.value >= 0 ? '+' : ''}{pt.value.toFixed(2)} mbar
                  </text>
                  <text x="8" y="26" className="fill-slate-300 text-[9px]">
                    Range R: {pt.subgroupRange.toFixed(2)} {isOoc ? '· OOC!' : '· In Control'}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

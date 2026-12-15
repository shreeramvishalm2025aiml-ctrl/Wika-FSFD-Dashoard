import React from 'react';
import { Clock, Gauge, Layers, TrendingUp } from 'lucide-react';
import { HourlyOutputPoint, LineId, ProductionLine } from '../data/manufacturingData';
import { HourlyProductionChart, OeeGaugeRing } from './Charts';
import { statusBadgeStyle } from './OverviewView';

interface ProductionOeeViewProps {
  lines: ProductionLine[];
  hourlyOutput: HourlyOutputPoint[];
  selectedLine: LineId;
}

export const ProductionOeeView: React.FC<ProductionOeeViewProps> = ({
  lines,
  hourlyOutput,
  selectedLine,
}) => {
  const visible = selectedLine === 'ALL' ? lines : lines.filter((l) => l.id === selectedLine);

  const avgA = visible.reduce((s, l) => s + l.availability, 0) / Math.max(visible.length, 1);
  const avgP = visible.reduce((s, l) => s + l.performance, 0) / Math.max(visible.length, 1);
  const avgQ = visible.reduce((s, l) => s + l.quality, 0) / Math.max(visible.length, 1);
  const avgOee = visible.reduce((s, l) => s + l.oee, 0) / Math.max(visible.length, 1);

  return (
    <div className="space-y-6">
      {/* OEE Waterfall Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Overall OEE</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{avgOee.toFixed(1)}%</p>
            <p className="text-xs text-slate-500 mt-1">A × P × Q composite</p>
          </div>
          <OeeGaugeRing value={avgOee} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Availability</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{avgA.toFixed(1)}%</p>
            <p className="text-xs text-slate-500 mt-1">Uptime / Planned time</p>
          </div>
          <OeeGaugeRing value={avgA} colorClass="text-blue-600" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Performance</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{avgP.toFixed(1)}%</p>
            <p className="text-xs text-slate-500 mt-1">Actual vs Ideal cycle</p>
          </div>
          <OeeGaugeRing value={avgP} colorClass="text-indigo-600" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Quality Rate</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{avgQ.toFixed(1)}%</p>
            <p className="text-xs text-slate-500 mt-1">Good units / Total</p>
          </div>
          <OeeGaugeRing value={avgQ} colorClass="text-emerald-600" />
        </div>
      </div>

      {/* Hourly Output */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              Hourly Output vs. Takt Pacing
            </h2>
            <p className="text-xs text-slate-500">Real-time line output against shift target</p>
          </div>
        </div>
        <HourlyProductionChart data={hourlyOutput} selectedLine={selectedLine} />
      </div>

      {/* Line-by-Line Takt & SMED Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-600" />
              Line Efficiency, Takt Time &amp; SMED Changeover Matrix
            </h3>
            <p className="text-xs text-slate-500">
              Comparing actual cycle time against customer Takt Time (target SMED &lt; 15 min)
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <th className="py-3 px-4">Line</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Target / Actual</th>
                <th className="py-3 px-3 text-right">Takt (s)</th>
                <th className="py-3 px-3 text-right">Actual Cycle (s)</th>
                <th className="py-3 px-3 text-right">Avail %</th>
                <th className="py-3 px-3 text-right">Perf %</th>
                <th className="py-3 px-3 text-right">Qual %</th>
                <th className="py-3 px-3 text-right">OEE %</th>
                <th className="py-3 px-4 text-right">SMED Setup</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((line) => {
                const cycleBehind = line.actualCycleSec > line.taktTimeSec;
                return (
                  <tr key={line.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{line.name}</div>
                      <div className="text-[11px] text-slate-500">{line.productFamily}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusBadgeStyle(
                          line.status
                        )}`}
                      >
                        {line.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold">
                      {line.actualUnits} / {line.targetUnits}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Gauge className="w-3 h-3 text-slate-400" /> {line.taktTimeSec}s
                      </span>
                    </td>
                    <td
                      className={`py-3 px-3 text-right tabular-nums font-bold ${
                        cycleBehind ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {line.actualCycleSec.toFixed(1)}s
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{line.availability.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-right tabular-nums">{line.performance.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-right tabular-nums">{line.quality.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-right tabular-nums font-bold text-slate-900">
                      {line.oee.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          line.smedChangeoverMin <= 15 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <Clock className="w-3 h-3" /> {line.smedChangeoverMin} min
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

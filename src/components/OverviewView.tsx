import React, { useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageCheck,
  PauseOctagon,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  AndonEvent,
  AndonStatus,
  HourlyOutputPoint,
  LineId,
  ProductionLine,
  SPC_LIMITS,
  WorkOrder,
} from '../data/manufacturingData';
import { HourlyProductionChart, OeeGaugeRing } from './Charts';

interface OverviewViewProps {
  lines: ProductionLine[];
  hourlyOutput: HourlyOutputPoint[];
  andonEvents: AndonEvent[];
  workOrders: WorkOrder[];
  selectedLine: LineId;
  onAcknowledgeAndon: (id: string) => void;
  onToggleLineStop: (lineId: Exclude<LineId, 'ALL'>) => void;
  onNavigate: (tab: 'overview' | 'production' | 'machines' | 'quality' | 'inventory') => void;
}

export const statusBadgeStyle = (status: AndonStatus): string => {
  switch (status) {
    case 'RUNNING':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'CHANGEOVER':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'WARNING':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'STOPPED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
  }
};

export const OverviewView: React.FC<OverviewViewProps> = ({
  lines,
  hourlyOutput,
  andonEvents,
  workOrders,
  selectedLine,
  onAcknowledgeAndon,
  onToggleLineStop,
  onNavigate,
}) => {
  // Poka-Yoke Level 3: Hold-to-Confirm accidental-tap shield for Line Stop/Resume
  const [holdingLineId, setHoldingLineId] = useState<string | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  const visibleLines =
    selectedLine === 'ALL' ? lines : lines.filter((l) => l.id === selectedLine);

  const totalActual = visibleLines.reduce((acc, l) => acc + l.actualUnits, 0);
  const totalTarget = visibleLines.reduce((acc, l) => acc + l.targetUnits, 0);
  const totalScrap = visibleLines.reduce((acc, l) => acc + l.scrapUnits, 0);
  const avgOee =
    visibleLines.reduce((acc, l) => acc + l.oee, 0) / Math.max(visibleLines.length, 1);
  const fpy = totalActual > 0 ? ((totalActual - totalScrap) / totalActual) * 100 : SPC_LIMITS.fpy;

  const unackedAlerts = andonEvents.filter(
    (e) => !e.acknowledged && (selectedLine === 'ALL' || e.lineId === selectedLine)
  );

  const visibleOrders =
    selectedLine === 'ALL' ? workOrders : workOrders.filter((w) => w.lineId === selectedLine);
  const otifHealthy = visibleOrders.filter((w) => w.otifRisk === 'Low').length;
  const otifPct = visibleOrders.length ? (otifHealthy / visibleOrders.length) * 100 : 100;

  const startHold = (lineId: Exclude<LineId, 'ALL'>) => {
    setHoldingLineId(lineId);
    holdTimerRef.current = window.setTimeout(() => {
      onToggleLineStop(lineId);
      setHoldingLineId(null);
    }, 650);
  };

  const cancelHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingLineId(null);
  };

  return (
    <div className="space-y-6">
      {/* PQCDSM Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <button
          onClick={() => onNavigate('production')}
          className="text-left bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Plant OEE (World Class ≥85%)</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {avgOee.toFixed(1)}%
            </span>
            <span className="text-xs font-medium text-amber-600">-3.2% vs 85% goal</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${avgOee >= 85 ? 'bg-emerald-500' : 'bg-blue-600'}`}
              style={{ width: `${Math.min(100, avgOee)}%` }}
            />
          </div>
        </button>

        <button
          onClick={() => onNavigate('production')}
          className="text-left bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Shift Output vs Takt</span>
            <Zap className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {totalActual.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              / {totalTarget.toLocaleString()} units
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            Takt Adherence: <span className="font-semibold text-slate-900">{((totalActual / Math.max(totalTarget, 1)) * 100).toFixed(1)}%</span>
          </div>
        </button>

        <button
          onClick={() => onNavigate('quality')}
          className="text-left bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>First Pass Yield (FPY)</span>
            <ShieldCheck className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {fpy.toFixed(2)}%
            </span>
            <span className="text-xs font-medium text-emerald-600">Cpk {SPC_LIMITS.cpk}</span>
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            Scrap: <span className="font-semibold text-rose-600">{totalScrap} units</span> · {SPC_LIMITS.sigmaLevel}σ
          </div>
        </button>

        <button
          onClick={() => onNavigate('machines')}
          className="text-left bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Active Andon Signals</span>
            <AlertTriangle className={`w-4 h-4 ${unackedAlerts.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-2xl font-bold tabular-nums ${unackedAlerts.length > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
              {unackedAlerts.length}
            </span>
            <span className="text-xs font-medium text-slate-500">unacknowledged</span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            {lines.filter((l) => l.status === 'STOPPED').length} line stopped · Jidoka active
          </div>
        </button>

        <button
          onClick={() => onNavigate('inventory')}
          className="text-left bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Order OTIF Confidence</span>
            <PackageCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {otifPct.toFixed(0)}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({otifHealthy}/{visibleOrders.length} orders on track)
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            Kanban pull active on 3 SKUs
          </div>
        </button>
      </div>

      {/* Main Split: Hourly Output + Andon Jidoka Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Hourly Production Pacing vs. Takt Target
              </h2>
              <p className="text-xs text-slate-500">
                Heijunka flow balance across shift hours (hover bars for scrap & variance)
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
              <Clock className="w-3.5 h-3.5" /> Shift A · 06:00–14:00
            </span>
          </div>
          <HourlyProductionChart data={hourlyOutput} selectedLine={selectedLine} />
        </div>

        {/* Andon Visual Management Feed */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Gemba Andon & Jidoka Queue
              </h2>
              <p className="text-xs text-slate-500">
                1-click acknowledge · mapped to 8 Wastes
              </p>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
              {unackedAlerts.length} Open
            </span>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-72 pr-1">
            {andonEvents
              .filter((e) => selectedLine === 'ALL' || e.lineId === selectedLine)
              .map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    ev.acknowledged
                      ? 'bg-slate-50 border-slate-200 opacity-75'
                      : ev.severity === 'Critical'
                        ? 'bg-rose-50/60 border-rose-200'
                        : 'bg-amber-50/60 border-amber-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          ev.severity === 'Critical'
                            ? 'bg-rose-600'
                            : ev.severity === 'Warning'
                              ? 'bg-amber-500'
                              : 'bg-blue-500'
                        }`}
                      />
                      <span className="text-xs font-bold text-slate-900">{ev.machine}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">{ev.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{ev.message}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                      Waste: {ev.wasteType}
                    </span>
                    {ev.acknowledged ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ack ({ev.owner})
                      </span>
                    ) : (
                      <button
                        onClick={() => onAcknowledgeAndon(ev.id)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Live Production Line Cards with Poka-Yoke Hold-to-Stop */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Shop-Floor Line Status & Takt Balance
            </h2>
            <p className="text-xs text-slate-500">
              Poka-Yoke Control: Hold Stop/Resume button for 0.65s to prevent accidental line trips
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {visibleLines.map((line) => {
            const taktDelta = line.actualCycleSec - line.taktTimeSec;
            const isHolding = holdingLineId === line.id;
            const isStopped = line.status === 'STOPPED';

            return (
              <div
                key={line.id}
                className={`bg-white rounded-xl border p-4 shadow-xs flex flex-col justify-between ${
                  isStopped ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono font-semibold text-slate-500">
                        {line.code} · {line.supervisor}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                        {line.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">{line.productFamily}</p>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusBadgeStyle(
                        line.status
                      )}`}
                    >
                      {line.status}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-4">
                    <OeeGaugeRing value={line.oee} label="OEE" />
                    <div className="flex-1 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Output</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {line.actualUnits} / {line.targetUnits}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Takt / Cycle</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            taktDelta <= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {line.taktTimeSec}s / {line.actualCycleSec.toFixed(1)}s
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">SMED Setup</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {line.smedChangeoverMin} min
                        </span>
                      </div>
                    </div>
                  </div>

                  {line.activeAlert && (
                    <div className="mt-3 text-[11px] bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-2.5 py-1.5">
                      {line.activeAlert}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex gap-2 text-[11px] text-slate-500 tabular-nums">
                    <span>A:{line.availability.toFixed(0)}%</span>
                    <span>P:{line.performance.toFixed(0)}%</span>
                    <span>Q:{line.quality.toFixed(0)}%</span>
                  </div>

                  <button
                    onMouseDown={() => startHold(line.id)}
                    onMouseUp={cancelHold}
                    onMouseLeave={cancelHold}
                    onTouchStart={() => startHold(line.id)}
                    onTouchEnd={cancelHold}
                    title="Hold 0.65s to toggle Andon Line Stop (Poka-Yoke)"
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer select-none ${
                      isHolding
                        ? 'bg-slate-900 text-white border-slate-900 scale-95'
                        : isStopped
                          ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                          : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    <PauseOctagon className="w-3.5 h-3.5" />
                    {isHolding ? 'Holding...' : isStopped ? 'Hold: Resume' : 'Hold: Andon Stop'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

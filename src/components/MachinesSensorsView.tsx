import React, { useState } from 'react';
import { Activity, Cpu, Flame, Gauge, Wrench, Zap } from 'lucide-react';
import { DOWNTIME_PARETO, LineId, MachineAsset } from '../data/manufacturingData';
import { statusBadgeStyle } from './OverviewView';

interface MachinesSensorsViewProps {
  machines: MachineAsset[];
  selectedLine: LineId;
  onToggleFault: (machineId: string) => void;
}

export const MachinesSensorsView: React.FC<MachinesSensorsViewProps> = ({
  machines,
  selectedLine,
  onToggleFault,
}) => {
  const visible =
    selectedLine === 'ALL' ? machines : machines.filter((m) => m.lineId === selectedLine);
  const [selectedId, setSelectedId] = useState<string>(visible[0]?.id ?? machines[0].id);

  const activeMachine = visible.find((m) => m.id === selectedId) ?? visible[0] ?? machines[0];
  const totalDowntime = DOWNTIME_PARETO.reduce((s, d) => s + d.minutes, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* IIoT Equipment Grid */}
        <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visible.map((m) => {
            const tempRatio = m.tempC / m.tempLimitC;
            const vibRatio = m.vibrationMmS / m.vibrationLimitMmS;
            const isSelected = activeMachine?.id === m.id;

            return (
              <div
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                className={`bg-white rounded-xl border p-4 shadow-xs cursor-pointer transition-all ${
                  isSelected
                    ? 'border-blue-500 ring-2 ring-blue-100'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-semibold text-slate-500">
                      {m.id} · {m.lineName}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">{m.name}</h3>
                    <p className="text-xs text-slate-500">{m.type}</p>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusBadgeStyle(
                      m.status
                    )}`}
                  >
                    {m.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-4 text-xs">
                  <div className="bg-slate-50 rounded-lg p-2">
                    <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                      <Flame className="w-3 h-3 text-orange-500" /> Temp
                    </div>
                    <div
                      className={`font-bold tabular-nums mt-0.5 ${
                        tempRatio >= 0.92 ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {m.tempC.toFixed(1)} °C{' '}
                      <span className="text-[10px] font-normal text-slate-400">/ {m.tempLimitC}°C</span>
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                      <Activity className="w-3 h-3 text-indigo-500" /> Vibration
                    </div>
                    <div
                      className={`font-bold tabular-nums mt-0.5 ${
                        vibRatio >= 0.95 ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {m.vibrationMmS.toFixed(2)} mm/s
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                      <Gauge className="w-3 h-3 text-blue-500" /> Pressure
                    </div>
                    <div className="font-bold tabular-nums text-slate-900 mt-0.5">
                      {m.pressureBar.toFixed(2)} bar
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                      <Zap className="w-3 h-3 text-amber-500" /> Power
                    </div>
                    <div className="font-bold tabular-nums text-slate-900 mt-0.5">
                      {m.powerKw.toFixed(1)} kW
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>Util: {m.utilization.toFixed(1)}%</span>
                  <span>Downtime: {m.downtimeTodayMin}m</span>
                  <span>PM in {m.nextPmHours}h</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Panel: Selected Asset TPM Detail + Downtime Pareto */}
        <div className="space-y-6">
          {activeMachine && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-mono text-blue-600 font-semibold">
                    TPM ASSET INSPECTOR · {activeMachine.id}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {activeMachine.name}
                  </h3>
                </div>
                <Cpu className="w-5 h-5 text-slate-400" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="text-[11px] text-slate-500">MTBF</div>
                  <div className="text-sm font-bold text-slate-900 tabular-nums">
                    {activeMachine.mtbfHours}h
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="text-[11px] text-slate-500">MTTR</div>
                  <div className="text-sm font-bold text-slate-900 tabular-nums">
                    {activeMachine.mttrMin}m
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="text-[11px] text-slate-500">Next PM</div>
                  <div
                    className={`text-sm font-bold tabular-nums ${
                      activeMachine.nextPmHours <= 16 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {activeMachine.nextPmHours}h
                  </div>
                </div>
              </div>

              <div className="text-xs bg-slate-50 rounded-lg p-3 border border-slate-200">
                <span className="font-semibold text-slate-700">Last Event / Fault:</span>{' '}
                <span className="text-slate-600">{activeMachine.lastFaultReason}</span>
              </div>

              <button
                onClick={() => onToggleFault(activeMachine.id)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeMachine.status === 'STOPPED'
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                {activeMachine.status === 'STOPPED'
                  ? 'Clear Fault & Return to Service'
                  : 'Simulate Sensor Fault / Stoppage'}
              </button>
            </div>
          )}

          {/* Downtime Pareto */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">Shift Downtime Pareto (80/20)</h3>
            <p className="text-xs text-slate-500 mb-4">
              {totalDowntime} total downtime minutes across plant
            </p>
            <div className="space-y-3">
              {DOWNTIME_PARETO.map((d) => {
                const pct = (d.minutes / Math.max(totalDowntime, 1)) * 100;
                return (
                  <div key={d.reason} className="space-y-1">
                    <div className="flex justify-between text-xs gap-2">
                      <span className="font-medium text-slate-800">{d.reason}</span>
                      <span className="tabular-nums font-bold text-slate-900 shrink-0">
                        {d.minutes}m ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {d.category} · {d.occurrences} events
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Award, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  DEFECT_PARETO,
  DefectParetoItem,
  SPC_LIMITS,
  SPC_SERIES,
} from '../data/manufacturingData';
import { SpcControlChart } from './Charts';

export const QualitySpcView: React.FC = () => {
  const [defects, setDefects] = useState<DefectParetoItem[]>(DEFECT_PARETO);

  const advanceCapa = (code: string) => {
    setDefects((prev) =>
      prev.map((d) => {
        if (d.code !== code) return d;
        const nextStatus: DefectParetoItem['capaStatus'] =
          d.capaStatus === 'Open'
            ? 'Containment'
            : d.capaStatus === 'Containment'
              ? 'Verified'
              : 'Verified';
        return { ...d, capaStatus: nextStatus };
      })
    );
  };

  const totalDefects = defects.reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-6">
      {/* Six Sigma Capability KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase">First Pass Yield</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {SPC_LIMITS.fpy}%
          </div>
          <div className="text-xs text-slate-500 mt-1">Target ≥ 98.5%</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase">Process Capability Cp</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{SPC_LIMITS.cp}</div>
          <div className="text-xs text-emerald-600 mt-1">Capable (≥ 1.33)</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase">Centered Cpk</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{SPC_LIMITS.cpk}</div>
          <div className="text-xs text-emerald-600 mt-1">Centered within spec</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase">Sigma Level</div>
          <div className="text-2xl font-bold text-blue-700 tabular-nums mt-1 flex items-center gap-1.5">
            {SPC_LIMITS.sigmaLevel}σ <Award className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-xs text-slate-500 mt-1">Short-term capability</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 uppercase">DPMO</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {SPC_LIMITS.dpmo.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">Defects per million</div>
        </div>
      </div>

      {/* SPC Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              SPC X-Bar Control Chart — Calibration Zero/Span Drift (mbar)
            </h2>
            <p className="text-xs text-slate-500">
              Sample S09 (+0.24 mbar) breached UCL (+0.20) — automated Poka-Yoke tare containment applied
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldAlert className="w-3.5 h-3.5" /> 1 Out-of-Control Signal (S09)
          </span>
        </div>

        <SpcControlChart
          points={SPC_SERIES}
          ucl={SPC_LIMITS.ucl}
          cl={SPC_LIMITS.cl}
          lcl={SPC_LIMITS.lcl}
        />
      </div>

      {/* Defect Pareto & FMEA CAPA Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Defect Pareto, FMEA RPN &amp; Poka-Yoke CAPA Tracker
            </h3>
            <p className="text-xs text-slate-500">
              {totalDefects} total defects logged · Click CAPA action to advance containment → verified
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-3">Defect Mode</th>
                <th className="py-3 px-3 text-right">Count</th>
                <th className="py-3 px-3 text-right">Share</th>
                <th className="py-3 px-3 text-right">FMEA RPN</th>
                <th className="py-3 px-3">Poka-Yoke Control</th>
                <th className="py-3 px-4 text-right">CAPA Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {defects.map((d) => {
                const share = (d.count / Math.max(totalDefects, 1)) * 100;
                return (
                  <tr key={d.code} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{d.code}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{d.defect}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-bold">{d.count}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-slate-600">
                      {share.toFixed(0)}%
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      <span
                        className={`font-bold ${
                          d.rpn >= 140 ? 'text-rose-600' : d.rpn >= 100 ? 'text-amber-600' : 'text-slate-700'
                        }`}
                      >
                        {d.rpn}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        <ShieldCheck className="w-3 h-3 text-blue-600" /> {d.pokaYokeLevel}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => advanceCapa(d.code)}
                        disabled={d.capaStatus === 'Verified'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-colors ${
                          d.capaStatus === 'Verified'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : d.capaStatus === 'Containment'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer'
                              : 'bg-rose-600 text-white hover:bg-rose-700 cursor-pointer'
                        }`}
                      >
                        {d.capaStatus === 'Verified' && <CheckCircle2 className="w-3 h-3" />}
                        {d.capaStatus}
                      </button>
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

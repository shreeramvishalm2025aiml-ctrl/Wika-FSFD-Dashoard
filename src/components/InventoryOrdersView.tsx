import React, { useState } from 'react';
import { ArrowRight, Boxes, CheckCircle2, PackageCheck, Search, Truck } from 'lucide-react';
import {
  KanbanMaterial,
  LineId,
  WorkOrder,
} from '../data/manufacturingData';

interface InventoryOrdersViewProps {
  workOrders: WorkOrder[];
  materials: KanbanMaterial[];
  selectedLine: LineId;
  onAdvanceOrder: (id: string) => void;
  onTriggerKanbanPull: (sku: string) => void;
}

export const InventoryOrdersView: React.FC<InventoryOrdersViewProps> = ({
  workOrders,
  materials,
  selectedLine,
  onAdvanceOrder,
  onTriggerKanbanPull,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | WorkOrder['status']>('ALL');

  const visibleOrders = workOrders.filter((w) => {
    if (selectedLine !== 'ALL' && w.lineId !== selectedLine) return false;
    if (statusFilter !== 'ALL' && w.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      w.id.toLowerCase().includes(q) ||
      w.sku.toLowerCase().includes(q) ||
      w.customer.toLowerCase().includes(q) ||
      w.productName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Work Order Dispatch Board */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              Work Orders &amp; Dispatch Schedule
            </h2>
            <p className="text-xs text-slate-500">
              Track batch completion, OTIF delivery risk, and advance ready orders
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search WO, SKU, Customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | WorkOrder['status'])}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Queued">Queued</option>
              <option value="In Progress">In Progress</option>
              <option value="QC Hold">QC Hold</option>
              <option value="Ready to Dispatch">Ready to Dispatch</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <th className="py-3 px-4">Work Order</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Progress</th>
                <th className="py-3 px-3">Due</th>
                <th className="py-3 px-3">OTIF Risk</th>
                <th className="py-3 px-4 text-right">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleOrders.map((wo) => {
                const pct = (wo.qtyCompleted / Math.max(wo.qtyOrdered, 1)) * 100;
                return (
                  <tr key={wo.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{wo.id}</div>
                      <div className="text-[11px] text-slate-500">{wo.productName}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800">{wo.customer}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          wo.priority === 'AOG / Critical'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : wo.priority === 'Expedite'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {wo.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3 min-w-[150px]">
                      <div className="flex justify-between tabular-nums text-[11px] mb-1">
                        <span className="font-semibold text-slate-800">
                          {wo.qtyCompleted} / {wo.qtyOrdered}
                        </span>
                        <span className="text-slate-500">{pct.toFixed(0)}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{wo.dueTime}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-bold ${
                          wo.otifRisk === 'High'
                            ? 'text-rose-600'
                            : wo.otifRisk === 'Medium'
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                        }`}
                      >
                        {wo.otifRisk}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {wo.status === 'Ready to Dispatch' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                          <PackageCheck className="w-3.5 h-3.5" /> Ready to Dispatch
                        </span>
                      ) : (
                        <button
                          onClick={() => onAdvanceOrder(wo.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                        >
                          {wo.status} <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Kanban Pull Inventory */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Boxes className="w-4 h-4 text-indigo-600" />
              JIT Material Kanban Replenishment
            </h3>
            <p className="text-xs text-slate-500">
              Pull-based stock control — trigger replenishment when on-hand hits min buffer
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {materials.map((mat) => {
            const fillPct = (mat.onHand / Math.max(mat.maxStock, 1)) * 100;
            const isCritical = mat.kanbanState === 'Critical';
            const isPulled = mat.kanbanState === 'Pull Triggered';

            return (
              <div
                key={mat.sku}
                className={`rounded-xl border p-4 flex flex-col justify-between ${
                  isCritical
                    ? 'border-rose-300 bg-rose-50/40'
                    : isPulled
                      ? 'border-amber-200 bg-amber-50/30'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono text-slate-500">{mat.sku}</span>
                      <h4 className="text-sm font-bold text-slate-900">{mat.name}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">{mat.location}</p>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                        isCritical
                          ? 'bg-rose-100 text-rose-700 border-rose-200'
                          : isPulled
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {mat.kanbanState}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs tabular-nums mb-1">
                      <span className="font-bold text-slate-900">
                        {mat.onHand} {mat.unit}
                      </span>
                      <span className="text-slate-500">
                        Min {mat.minStock} · Max {mat.maxStock}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isCritical
                            ? 'bg-rose-600'
                            : isPulled
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, fillPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-600 tabular-nums">
                    Cover: <strong>{mat.daysOfCover}d</strong> (Lead {mat.supplierLeadDays}d)
                  </span>

                  {mat.kanbanState === 'Healthy' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Buffered
                    </span>
                  ) : mat.kanbanState === 'Pull Triggered' ? (
                    <span className="text-amber-700 font-semibold">Kanban In-Transit</span>
                  ) : (
                    <button
                      onClick={() => onTriggerKanbanPull(mat.sku)}
                      className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                    >
                      Trigger Kanban Pull
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

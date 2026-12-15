import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CsvUploadAuditReport } from '../data/calibrationData';

interface CsvImportDrawerProps {
  open: boolean;
  onClose: () => void;
  onUploadFiles: (files: File[], mode: 'merge' | 'replace') => Promise<CsvUploadAuditReport>;
  onClearAll: () => void;
  onRestoreDemoData: () => void;
}

export const CsvImportDrawer: React.FC<CsvImportDrawerProps> = ({
  open,
  onClose,
  onUploadFiles,
  onClearAll,
  onRestoreDemoData,
}) => {
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [auditReport, setAuditReport] = useState<CsvUploadAuditReport | null>(null);
  const [clearArmed, setClearArmed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  if (!open) return null;

  const handleFilesPicked = (list: FileList | null) => {
    if (!list) return;
    const csvs = Array.from(list).filter((f) => f.name.toLowerCase().endsWith('.csv'));
    setSelectedFiles(csvs);
    setErrorMsg(csvs.length ? null : 'Please select valid .csv file(s).');
  };

  const handleRunUpload = async () => {
    if (!selectedFiles.length) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const report = await onUploadFiles(selectedFiles, mode);
      setAuditReport(report);
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse CSV file(s).');
    } finally {
      setBusy(false);
    }
  };

  const handleClearClick = () => {
    if (!clearArmed) {
      setClearArmed(true);
      clearTimerRef.current = window.setTimeout(() => setClearArmed(false), 4000);
      return;
    }
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setClearArmed(false);
    setAuditReport(null);
    onClearAll();
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]" />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-r border-slate-200 flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-200">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">CSV Upload &amp; ID Checker</h2>
              <p className="text-xs text-slate-500">Zero duplicate Instrument IDs enforced</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 p-5 space-y-5 overflow-y-auto">
          {/* Import Mode */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Import Mode
            </label>
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('merge')}
                className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'merge'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Merge (Skip Dupes)
              </button>
              <button
                type="button"
                onClick={() => setMode('replace')}
                className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'replace'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Replace All
              </button>
            </div>
          </div>

          {/* Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFilesPicked(e.dataTransfer.files);
            }}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              dragOver
                ? 'border-blue-500 bg-blue-50/70'
                : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              multiple
              hidden
              onChange={(e) => handleFilesPicked(e.target.files)}
            />
            <Upload className="w-7 h-7 text-blue-600 mx-auto mb-2" />
            <div className="text-xs font-bold text-slate-900">Click to choose CSV file(s)</div>
            <div className="text-[11px] text-slate-500 mt-1">
              {selectedFiles.length
                ? `${selectedFiles.length} file(s): ${selectedFiles.map((f) => f.name).join(', ')}`
                : 'Supports FlowSwitch Logs, Failed Tests & WIKA Deduplicated Export CSVs'}
            </div>
          </div>

          <button
            type="button"
            disabled={!selectedFiles.length || busy}
            onClick={handleRunUpload}
            className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? 'Checking & Analyzing...' : 'Upload & Analyze CSVs'}
          </button>

          {errorMsg && (
            <div className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {auditReport && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Validation Complete ({auditReport.mode === 'replace' ? 'Fresh Batch' : 'Merged'})
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {auditReport.totalRowsScanned}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">
                    Rows Scanned
                  </div>
                </div>
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-base font-bold text-emerald-700 tabular-nums">
                    {auditReport.newUniqueAdded}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">
                    New Unique Added
                  </div>
                </div>
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-base font-bold text-amber-700 tabular-nums">
                    {auditReport.reworkedCount}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">
                    Reworked (Fail+Pass)
                  </div>
                </div>
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-base font-bold text-rose-700 tabular-nums">
                    {auditReport.duplicatesBlockedInFile + auditReport.duplicatesAlreadyInDb}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">
                    Dupes Blocked
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-700">
                {auditReport.duplicateIdsSample.length ? (
                  <>
                    Blocked IDs ({auditReport.duplicateIdsTotalUnique} unique repeats):{' '}
                    <span className="font-mono font-semibold">
                      {auditReport.duplicateIdsSample.join(', ')}
                    </span>
                    {auditReport.duplicateIdsTotalUnique > auditReport.duplicateIdsSample.length
                      ? ' ...'
                      : ''}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Clean upload: 0 duplicate IDs found.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Reset & Restore */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-800">Restore WIKA 360 Batch</div>
                <div className="text-[11px] text-slate-500">
                  Reload default deduplicated WIKA dataset
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuditReport(null);
                  onRestoreDemoData();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 bg-rose-50/60 border border-rose-200 rounded-xl p-3">
              <div>
                <div className="text-xs font-bold text-rose-900">Reset Records</div>
                <div className="text-[11px] text-rose-700">
                  Poka-Yoke: Click twice within 4s to confirm
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearClick}
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer shrink-0 ${
                  clearArmed
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-rose-700 border-rose-300 hover:bg-rose-50'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {clearArmed ? 'Confirm Clear' : 'Clear All'}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

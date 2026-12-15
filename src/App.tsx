import { useEffect, useMemo, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import {
  CsvUploadAuditReport,
  deduplicateInstruments,
  getDisplayShift,
  getRecordDate,
  getRecordTime,
  INITIAL_INSTRUMENT_RECORDS,
  InstrumentCategory,
  InstrumentTestRecord,
  processWikaCsvFiles,
  SHIFT_OPTIONS,
} from './data/calibrationData';
import { CalibrationOverviewView } from './components/CalibrationOverviewView';
import { CsvImportDrawer } from './components/CsvImportDrawer';

export type CategoryFilter = 'ALL' | InstrumentCategory;

export function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');
  const [selectedShift, setSelectedShift] = useState<string>('ALL');

  // CSV Import Drawer & Global Drag Overlay + Toast
  const [importDrawerOpen, setImportDrawerOpen] = useState(false);
  const [globalDragOver, setGlobalDragOver] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Primary WIKA Calibration & Flow-Switch Dataset (360 deduplicated instruments)
  const initialDedup = useMemo(
    () => deduplicateInstruments(INITIAL_INSTRUMENT_RECORDS),
    []
  );
  const [instrumentRecords, setInstrumentRecords] = useState<InstrumentTestRecord[]>(
    initialDedup.uniqueRecords
  );
  const [duplicatesBlocked, setDuplicatesBlocked] = useState<number>(
    initialDedup.duplicatesRemoved
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 5000);
  };

  // Ordered Shift Options (SHIFT 1 · Morning, SHIFT 2 · Evening, GENERAL SHIFT — zero N/A)
  const availableShifts = useMemo(() => {
    const present = new Set<string>(instrumentRecords.map((r) => getDisplayShift(r)));
    return SHIFT_OPTIONS.filter((opt) => present.has(opt));
  }, [instrumentRecords]);

  // Global Drag-and-Drop CSV Handler
  useEffect(() => {
    let dragDepth = 0;
    const onDragEnter = (e: DragEvent) => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) {
        dragDepth++;
        setGlobalDragOver(true);
      }
    };
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDragLeave = () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) setGlobalDragOver(false);
    };
    const onDrop = async (e: DragEvent) => {
      e.preventDefault();
      dragDepth = 0;
      setGlobalDragOver(false);
      const csvs = Array.from(e.dataTransfer?.files || []).filter((f) =>
        f.name.toLowerCase().endsWith('.csv')
      );
      if (csvs.length) {
        try {
          const res = await handleCsvUpload(csvs, 'merge');
          showToast(
            `Imported ${res.newUniqueAdded} unique IDs • ${
              res.duplicatesBlockedInFile + res.duplicatesAlreadyInDb
            } duplicates blocked`
          );
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Failed to parse CSV');
        }
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  });

  const handleCsvUpload = async (
    files: File[],
    mode: 'merge' | 'replace'
  ): Promise<CsvUploadAuditReport> => {
    const { records, report } = await processWikaCsvFiles(files, mode, instrumentRecords);
    setInstrumentRecords(records);
    setDuplicatesBlocked(
      (prev) =>
        (mode === 'replace' ? 0 : prev) +
        report.duplicatesBlockedInFile +
        report.duplicatesAlreadyInDb
    );
    showToast(
      `Added ${report.newUniqueAdded} unique • ${report.reworkedCount} reworked • ${
        report.duplicatesBlockedInFile + report.duplicatesAlreadyInDb
      } duplicates blocked`
    );
    return report;
  };

  const handleExportCsv = () => {
    const rowsToExport = instrumentRecords.filter((r) => {
      if (selectedShift !== 'ALL' && getDisplayShift(r) !== selectedShift) return false;
      if (selectedCategory !== 'ALL' && r.category !== selectedCategory) return false;
      return true;
    });

    const headers = [
      'Shift',
      'Instrument ID',
      'Master Gauge',
      'Range Setting Procedure Status',
      'Range Setting Procedure Flow Rate (LPM)',
      'Range Setting Procedure Pressure (bar)',
      'Time Delay Procedure Elapsed Time (sec)',
      'Time Delay Procedure Flow Rate (LPM) - 30s',
      'Category',
      'Tested At',
      'Failure Reason',
    ];
    const esc = (v: string | number | null | undefined) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const linesCsv = [headers.map(esc).join(',')];
    for (const r of rowsToExport) {
      linesCsv.push(
        [
          getDisplayShift(r),
          r.instrumentId,
          r.masterGauge,
          r.rangeSettingStatus,
          r.rangeSettingFlowRateLpm ?? '',
          r.rangeSettingPressureBar ?? '',
          r.timeDelayElapsedSec ?? '',
          r.timeDelayFlowRate30sLpm ?? '',
          r.category,
          `${getRecordDate(r)} ${getRecordTime(r)}`,
          r.detailReasons.join('; ') || '—',
        ]
          .map(esc)
          .join(',')
      );
    }
    const blob = new Blob([linesCsv.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WIKA_Unique_Instruments_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${rowsToExport.length} unique WIKA records to CSV`);
  };

  const handleAddInstrumentRecord = (rec: InstrumentTestRecord) => {
    setInstrumentRecords((prev) => {
      const normalized = rec.instrumentId.trim().toUpperCase();
      if (prev.some((existing) => existing.instrumentId.toUpperCase() === normalized)) {
        setDuplicatesBlocked((c) => c + 1);
        return prev;
      }
      return [{ ...rec, instrumentId: normalized }, ...prev];
    });
    showToast(`Saved unique Instrument ID ${rec.instrumentId}`);
  };

  const handleChangeCategory = (instrumentId: string, category: InstrumentCategory) => {
    setInstrumentRecords((prev) =>
      prev.map((r) =>
        r.instrumentId === instrumentId
          ? {
              ...r,
              category,
              overallResult: category === 'PASS' ? 'SUCCESS' : 'FAILURE',
            }
          : r
      )
    );
    showToast(`${instrumentId} categorized as ${category}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Global Drag-and-Drop CSV Overlay */}
      {globalDragOver && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-white rounded-2xl border-2 border-dashed border-blue-500 p-8 text-center max-w-md shadow-2xl">
            <Upload className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">
              Drop WIKA CSV File(s) to Analyze
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Auto-detects PASS Logs, Failed Tests &amp; Deduplicated Exports • Blocks Duplicate
              Instrument IDs
            </p>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg border border-slate-700">
          {toastMsg}
        </div>
      )}

      {/* CSV Upload & ID Checker Slide-Over Drawer */}
      <CsvImportDrawer
        open={importDrawerOpen}
        onClose={() => setImportDrawerOpen(false)}
        onUploadFiles={handleCsvUpload}
        onClearAll={() => {
          setInstrumentRecords([]);
          setDuplicatesBlocked(0);
          showToast('Instrument records cleared.');
        }}
        onRestoreDemoData={() => {
          const restored = deduplicateInstruments(INITIAL_INSTRUMENT_RECORDS);
          setInstrumentRecords(restored.uniqueRecords);
          setDuplicatesBlocked(restored.duplicatesRemoved);
          showToast(`Restored ${restored.uniqueRecords.length} unique WIKA records.`);
        }}
      />

      {/* Clean Top Navigation Header matching Reference Alignment */}
      <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/wika-logo.jpeg"
            alt="WIKA Logo"
            className="h-7 w-auto object-contain shrink-0"
          />
          <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
            Quality Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Separate ALL | PASS | FAIL | REWORK Category Pills */}
          <div
            role="radiogroup"
            aria-label="Categorize instruments by ALL, PASS, FAIL, REWORK"
            className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200/80"
          >
            {(['ALL', 'PASS', 'FAIL', 'REWORK'] as const).map((cat) => {
              const isActive = selectedCategory === cat;
              const activeCls =
                cat === 'PASS'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : cat === 'FAIL'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : cat === 'REWORK'
                      ? 'bg-amber-500 text-white shadow-2xs'
                      : 'bg-white text-slate-900 shadow-2xs';
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    isActive ? activeCls : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setImportDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#004A99]" />
            <span className="hidden sm:inline">Import CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#004A99] text-white hover:bg-[#003a7a] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
        <CalibrationOverviewView
          records={instrumentRecords}
          duplicatesRemoved={duplicatesBlocked}
          availableShifts={availableShifts}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          selectedShift={selectedShift}
          onSelectShift={setSelectedShift}
          onAddRecord={handleAddInstrumentRecord}
          onChangeCategory={handleChangeCategory}
        />
      </main>
    </div>
  );
}

export default App;

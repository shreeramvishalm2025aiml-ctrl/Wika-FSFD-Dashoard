import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';

interface CalendarFilterBarProps {
  availableYears: string[];
  dateCounts: Map<string, number>;
  selectedShift: string;
  selectedYear: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  onChangeYear: (year: string) => void;
  onChangeStartDate: (date: string) => void;
  onChangeEndDate: (date: string) => void;
  onChangeStartTime: (time: string) => void;
  onChangeEndTime: (time: string) => void;
  onClearAll: () => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

interface HourSlot {
  label: string;
  s: string;
  e: string;
}

const SHIFT_HOUR_GROUPS: {
  id: 'SHIFT 1 · Morning' | 'GENERAL SHIFT' | 'SHIFT 2 · Evening';
  tabLabel: string;
  timing: string;
  fullSlot: HourSlot;
  hourlySlots: HourSlot[];
}[] = [
  {
    id: 'SHIFT 1 · Morning',
    tabLabel: 'Shift 1 (A)',
    timing: '6:00 AM – 2:30 PM',
    fullSlot: { label: 'Full Shift 1 (06:00–14:30)', s: '06:00', e: '14:30' },
    hourlySlots: [
      { label: '06:00 – 07:00', s: '06:00', e: '07:00' },
      { label: '07:00 – 08:00', s: '07:00', e: '08:00' },
      { label: '08:00 – 09:00', s: '08:00', e: '09:00' },
      { label: '09:00 – 10:00', s: '09:00', e: '10:00' },
      { label: '10:00 – 11:00', s: '10:00', e: '11:00' },
      { label: '11:00 – 12:00', s: '11:00', e: '12:00' },
      { label: '12:00 – 13:00', s: '12:00', e: '13:00' },
      { label: '13:00 – 14:00', s: '13:00', e: '14:00' },
      { label: '14:00 – 14:30', s: '14:00', e: '14:30' },
    ],
  },
  {
    id: 'GENERAL SHIFT',
    tabLabel: 'General (G)',
    timing: '8:45 AM – 5:15 PM',
    fullSlot: { label: 'Full General (08:45–17:15)', s: '08:45', e: '17:15' },
    hourlySlots: [
      { label: '08:45 – 09:45', s: '08:45', e: '09:45' },
      { label: '09:45 – 10:45', s: '09:45', e: '10:45' },
      { label: '10:45 – 11:45', s: '10:45', e: '11:45' },
      { label: '11:45 – 12:45', s: '11:45', e: '12:45' },
      { label: '12:45 – 13:45', s: '12:45', e: '13:45' },
      { label: '13:45 – 14:45', s: '13:45', e: '14:45' },
      { label: '14:45 – 15:45', s: '14:45', e: '15:45' },
      { label: '15:45 – 16:45', s: '15:45', e: '16:45' },
      { label: '16:45 – 17:15', s: '16:45', e: '17:15' },
    ],
  },
  {
    id: 'SHIFT 2 · Evening',
    tabLabel: 'Shift 2 (B)',
    timing: '2:30 PM – 10:30 PM',
    fullSlot: { label: 'Full Shift 2 (14:30–22:30)', s: '14:30', e: '22:30' },
    hourlySlots: [
      { label: '14:30 – 15:30', s: '14:30', e: '15:30' },
      { label: '15:30 – 16:30', s: '15:30', e: '16:30' },
      { label: '16:30 – 17:30', s: '16:30', e: '17:30' },
      { label: '17:30 – 18:30', s: '17:30', e: '18:30' },
      { label: '18:30 – 19:30', s: '18:30', e: '19:30' },
      { label: '19:30 – 20:30', s: '19:30', e: '20:30' },
      { label: '20:30 – 21:30', s: '20:30', e: '21:30' },
      { label: '21:30 – 22:30', s: '21:30', e: '22:30' },
    ],
  },
];

export const CalendarFilterBar: React.FC<CalendarFilterBarProps> = ({
  availableYears,
  dateCounts,
  selectedShift,
  selectedYear,
  startDate,
  endDate,
  startTime,
  endTime,
  onChangeYear,
  onChangeStartDate,
  onChangeEndDate,
  onChangeStartTime,
  onChangeEndTime,
  onClearAll,
}) => {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [hoverDate, setHoverDate] = useState<string>('');
  const [timeOpen, setTimeOpen] = useState(false);
  const [activeHourShiftTab, setActiveHourShiftTab] = useState<
    'SHIFT 1 · Morning' | 'GENERAL SHIFT' | 'SHIFT 2 · Evening'
  >('SHIFT 1 · Morning');
  const calRef = useRef<HTMLDivElement | null>(null);
  const timeRef = useRef<HTMLDivElement | null>(null);

  // Sync hour tab to global shift filter when user selects a specific shift
  useEffect(() => {
    if (
      selectedShift === 'SHIFT 1 · Morning' ||
      selectedShift === 'GENERAL SHIFT' ||
      selectedShift === 'SHIFT 2 · Evening'
    ) {
      setActiveHourShiftTab(selectedShift);
    }
  }, [selectedShift]);

  const latestDate = useMemo(() => {
    const sorted = Array.from(dateCounts.keys()).sort();
    return sorted[sorted.length - 1] || '2026-12-08';
  }, [dateCounts]);

  const [viewYear, setViewYear] = useState<number>(() =>
    Number((endDate || startDate || latestDate).slice(0, 4))
  );
  const [viewMonth, setViewMonth] = useState<number>(
    () => Number((endDate || startDate || latestDate).slice(5, 7)) - 1
  );

  useEffect(() => {
    if (selectedYear !== 'ALL') {
      const yrNum = Number(selectedYear);
      if (!Number.isNaN(yrNum)) {
        setViewYear(yrNum);
        const inYear = Array.from(dateCounts.keys())
          .filter((d) => d.startsWith(selectedYear))
          .sort();
        if (inYear.length) {
          setViewMonth(Number(inYear[inYear.length - 1].slice(5, 7)) - 1);
        }
      }
    }
  }, [selectedYear, dateCounts]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (calRef.current && !calRef.current.contains(e.target as Node)) {
        setCalendarOpen(false);
        setHoverDate('');
      }
      if (timeRef.current && !timeRef.current.contains(e.target as Node)) {
        setTimeOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const formatShortDate = (iso: string) =>
    `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}`;

  const syncYearForRange = (from: string, to: string) => {
    if (from && to) {
      onChangeYear(from.slice(0, 4) === to.slice(0, 4) ? from.slice(0, 4) : 'ALL');
    } else if (from) {
      onChangeYear(from.slice(0, 4));
    } else if (to) {
      onChangeYear(to.slice(0, 4));
    }
  };

  const handleDayClick = (iso: string) => {
    if (!startDate || (startDate && endDate)) {
      onChangeStartDate(iso);
      onChangeEndDate('');
      syncYearForRange(iso, '');
    } else if (iso < startDate) {
      onChangeStartDate(iso);
      onChangeEndDate(startDate);
      syncYearForRange(iso, startDate);
      setHoverDate('');
      setCalendarOpen(false);
    } else {
      onChangeEndDate(iso);
      syncYearForRange(startDate, iso);
      setHoverDate('');
      setCalendarOpen(false);
    }
  };

  const hasDateRange = startDate !== '' || endDate !== '';
  const hasFilter =
    selectedYear !== 'ALL' || hasDateRange || startTime !== '' || endTime !== '';

  const formattedDisplayDate =
    startDate && endDate
      ? startDate === endDate
        ? formatShortDate(startDate)
        : `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`
      : startDate
        ? `From ${formatShortDate(startDate)}`
        : endDate
          ? `To ${formatShortDate(endDate)}`
          : 'From – To';

  const previewStart =
    startDate && !endDate && hoverDate
      ? hoverDate < startDate
        ? hoverDate
        : startDate
      : startDate;
  const previewEnd =
    startDate && !endDate && hoverDate
      ? hoverDate < startDate
        ? startDate
        : hoverDate
      : endDate;

  const timeLabel =
    startTime || endTime
      ? `${startTime || '00:00'}–${endTime || '23:59'}`
      : 'All Hours';

  const activeGroup =
    SHIFT_HOUR_GROUPS.find((g) => g.id === activeHourShiftTab) ?? SHIFT_HOUR_GROUPS[0];

  const applySlot = (s: string, e: string) => {
    onChangeStartTime(s);
    onChangeEndTime(e);
    setTimeOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 shrink-0">
      {/* Year Select */}
      <select
        aria-label="Filter by Year"
        value={selectedYear}
        onChange={(e) => {
          const yr = e.target.value;
          onChangeYear(yr);
          if (yr !== 'ALL') {
            if (startDate && !startDate.startsWith(yr)) onChangeStartDate('');
            if (endDate && !endDate.startsWith(yr)) onChangeEndDate('');
          }
        }}
        className="h-8 text-xs font-medium border border-slate-200 rounded-lg px-2.5 bg-white text-slate-700 hover:border-slate-300 focus:outline-none"
      >
        <option value="ALL">All Years</option>
        {availableYears.map((yr) => (
          <option key={yr} value={yr}>
            {yr}
          </option>
        ))}
      </select>

      {/* Compact Date Range Picker + Calendar Popover */}
      <div className="relative" ref={calRef}>
        <button
          type="button"
          onClick={() => setCalendarOpen((o) => !o)}
          className={`h-8 inline-flex items-center gap-2 text-xs font-medium border rounded-lg px-2.5 cursor-pointer transition-colors ${
            hasDateRange
              ? 'bg-blue-50 border-blue-300 text-[#004A99]'
              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5 text-slate-500" />
          <span className="tabular-nums">{formattedDisplayDate}</span>
        </button>

        {calendarOpen && (
          <div className="absolute right-0 top-full mt-2 z-40 w-80 bg-white rounded-xl border border-slate-200 shadow-xl p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-900">Select Date Range</span>
              <button
                type="button"
                onClick={() => {
                  onChangeStartDate('');
                  onChangeEndDate('');
                  setHoverDate('');
                }}
                className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                All Dates
              </button>
            </div>

            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-900">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1">
              {WEEKDAYS.map((wd) => (
                <div key={wd}>{wd}</div>
              ))}
            </div>

            <div
              className="grid grid-cols-7 gap-1"
              onMouseLeave={() => setHoverDate('')}
            >
              {calendarCells.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} />;
                const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
                  day
                ).padStart(2, '0')}`;
                const count = dateCounts.get(iso) || 0;
                const isStart = startDate === iso;
                const isEnd = endDate === iso;
                const isEndpoint = isStart || isEnd;
                const isInRange =
                  Boolean(previewStart && previewEnd) &&
                  iso > previewStart &&
                  iso < previewEnd;

                return (
                  <button
                    type="button"
                    key={iso}
                    onClick={() => handleDayClick(iso)}
                    onMouseEnter={() => {
                      if (startDate && !endDate) setHoverDate(iso);
                    }}
                    title={count > 0 ? `${iso}: ${count} instruments` : `${iso}: 0 tests`}
                    className={`h-8 rounded-lg text-xs font-semibold tabular-nums flex flex-col items-center justify-center cursor-pointer transition-colors ${
                      isEndpoint
                        ? 'bg-[#004A99] text-white'
                        : isInRange
                          ? 'bg-blue-100 text-[#004A99]'
                          : count > 0
                            ? 'bg-blue-50/70 text-slate-900 hover:bg-blue-100'
                            : 'text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <span>{day}</span>
                    {count > 0 && (
                      <span
                        className={`w-1 h-1 rounded-full mt-0.5 ${
                          isEndpoint ? 'bg-white' : 'bg-[#004A99]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Direct From / To Date Inputs */}
            <div className="mt-2.5 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  From Date
                </label>
                <input
                  aria-label="From date"
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChangeStartDate(val);
                    if (val && endDate && val > endDate) {
                      onChangeEndDate(val);
                      syncYearForRange(val, val);
                    } else {
                      syncYearForRange(val, endDate);
                    }
                    if (val) {
                      setViewYear(Number(val.slice(0, 4)));
                      setViewMonth(Number(val.slice(5, 7)) - 1);
                    }
                  }}
                  className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1 text-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  To Date
                </label>
                <input
                  aria-label="To date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChangeEndDate(val);
                    if (val && startDate && val < startDate) {
                      onChangeStartDate(val);
                      syncYearForRange(val, val);
                    } else {
                      syncYearForRange(startDate, val);
                    }
                    if (val) {
                      setViewYear(Number(val.slice(0, 4)));
                      setViewMonth(Number(val.slice(5, 7)) - 1);
                    }
                  }}
                  className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1 text-slate-700 tabular-nums"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Hour-Based Shift Time Picker Popover */}
      <div className="relative" ref={timeRef}>
        <button
          type="button"
          onClick={() => setTimeOpen((o) => !o)}
          className={`h-8 inline-flex items-center gap-1.5 text-xs font-medium border rounded-lg px-2.5 cursor-pointer transition-colors ${
            startTime || endTime
              ? 'bg-blue-50 border-blue-300 text-[#004A99]'
              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <span className="tabular-nums">{timeLabel}</span>
        </button>

        {timeOpen && (
          <div className="absolute right-0 top-full mt-2 z-40 w-80 bg-white rounded-xl border border-slate-200 shadow-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-900">Select Hour by Shift</div>
              <button
                type="button"
                onClick={() => applySlot('', '')}
                className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                All Hours
              </button>
            </div>

            {/* Shift Tabs inside All Hours popover */}
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
              {SHIFT_HOUR_GROUPS.map((grp) => {
                const active = activeHourShiftTab === grp.id;
                return (
                  <button
                    type="button"
                    key={grp.id}
                    onClick={() => setActiveHourShiftTab(grp.id)}
                    className={`py-1 px-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#004A99] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {grp.tabLabel}
                  </button>
                );
              })}
            </div>

            {/* Active Shift Timing + Full Shift Shortcut */}
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>{activeGroup.timing}</span>
              <button
                type="button"
                onClick={() => applySlot(activeGroup.fullSlot.s, activeGroup.fullSlot.e)}
                className="font-semibold text-[#004A99] hover:underline cursor-pointer"
              >
                {activeGroup.fullSlot.label}
              </button>
            </div>

            {/* Hour-by-Hour Slots (e.g. 08:00 - 09:00) */}
            <div className="grid grid-cols-2 gap-1.5">
              {activeGroup.hourlySlots.map((slot) => {
                const isSelected = startTime === slot.s && endTime === slot.e;
                return (
                  <button
                    type="button"
                    key={slot.label}
                    onClick={() => applySlot(slot.s, slot.e)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold tabular-nums border text-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#004A99] text-white border-[#004A99]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:border-blue-300'
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>

            {/* Custom From / To Time Override */}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Custom From
                </label>
                <input
                  aria-label="Start time"
                  type="time"
                  value={startTime}
                  onChange={(e) => onChangeStartTime(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg px-2 py-1 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Custom To
                </label>
                <input
                  aria-label="End time"
                  type="time"
                  value={endTime}
                  onChange={(e) => onChangeEndTime(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg px-2 py-1 tabular-nums"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {hasFilter && (
        <button
          type="button"
          onClick={onClearAll}
          title="Clear Year, Date & Time filters"
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

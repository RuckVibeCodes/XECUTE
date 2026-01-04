'use client';

import * as React from 'react';
import { useRef, useEffect, useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { X, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface WheelColumnProps {
  values: (string | number)[];
  value: string | number;
  onChange: (value: string | number) => void;
  label?: string;
}

function WheelColumn({ values, value, onChange, label }: WheelColumnProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemHeight = 44;
  const visibleItems = 5;
  const centerOffset = Math.floor(visibleItems / 2) * itemHeight;

  const scrollToValue = useCallback((val: string | number, smooth = false) => {
    const index = values.indexOf(val);
    if (index !== -1 && containerRef.current) {
      containerRef.current.scrollTo({
        top: index * itemHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    }
  }, [values, itemHeight]);

  useEffect(() => {
    scrollToValue(value);
  }, [value, scrollToValue]);

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    const scrollTop = containerRef.current.scrollTop;
    const index = Math.round(scrollTop / itemHeight);
    const clampedIndex = Math.max(0, Math.min(index, values.length - 1));
    if (values[clampedIndex] !== value) {
      onChange(values[clampedIndex]);
    }
  }, [values, value, onChange, itemHeight]);

  // Debounced scroll handler
  const scrollTimeoutRef = useRef<NodeJS.Timeout>();
  const onScroll = useCallback(() => {
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(handleScroll, 50);
  }, [handleScroll]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[220px] w-20 overflow-hidden">
        {/* Gradient overlays */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-gradient-to-b from-zinc-900 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-zinc-900 to-transparent" />

        {/* Selection highlight */}
        <div
          className="pointer-events-none absolute inset-x-0 z-5 border-y border-zinc-600"
          style={{ top: centerOffset, height: itemHeight }}
        />

        {/* Scrollable list */}
        <div
          ref={containerRef}
          className="h-full overflow-y-scroll scrollbar-hide snap-y snap-mandatory"
          onScroll={onScroll}
          style={{
            paddingTop: centerOffset,
            paddingBottom: centerOffset,
            scrollSnapType: 'y mandatory',
          }}
        >
          {values.map((v, i) => {
            const isSelected = v === value;
            return (
              <div
                key={i}
                className={cn(
                  'flex items-center justify-center transition-all snap-center',
                  isSelected ? 'text-white text-2xl font-semibold' : 'text-zinc-500 text-lg'
                )}
                style={{ height: itemHeight }}
                onClick={() => {
                  onChange(v);
                  scrollToValue(v, true);
                }}
              >
                {v}
              </div>
            );
          })}
        </div>
      </div>
      {label && (
        <span className="mt-1 text-sm text-zinc-400">{label}</span>
      )}
    </div>
  );
}

interface WheelPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  columns: {
    values: (string | number)[];
    value: string | number;
    onChange: (value: string | number) => void;
    label?: string;
  }[];
  onConfirm: () => void;
}

export function WheelPicker({
  open,
  onOpenChange,
  title,
  columns,
  onConfirm,
}: WheelPickerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80"
        onClick={() => onOpenChange(false)}
      />

      {/* Bottom Sheet */}
      <div className="fixed inset-x-0 bottom-0 z-50 bg-zinc-900 border-t border-zinc-800 rounded-t-xl px-6 pt-6 pb-24 animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-sm opacity-70 hover:opacity-100"
          >
            <X className="h-5 w-5 text-white" />
          </button>
        </div>

        <div className="flex justify-center gap-4 py-4">
          {columns.map((col, i) => (
            <WheelColumn
              key={i}
              values={col.values}
              value={col.value}
              onChange={col.onChange}
              label={col.label}
            />
          ))}
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800 h-12"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-sky-500 text-white hover:bg-sky-600 h-12"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}

// Helper to generate number ranges
export function generateRange(start: number, end: number, step = 1): number[] {
  const result: number[] = [];
  for (let i = start; i <= end; i += step) {
    result.push(i);
  }
  return result;
}

// Date Wheel Picker Component
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// Mini Calendar Component
function MiniCalendar({
  value,
  onChange,
  minDate,
}: {
  value: Date;
  onChange: (date: Date) => void;
  minDate?: Date;
}) {
  const [viewMonth, setViewMonth] = useState(value.getMonth());
  const [viewYear, setViewYear] = useState(value.getFullYear());

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const nextMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const isDateDisabled = (day: number) => {
    if (!minDate) return false;
    const date = new Date(viewYear, viewMonth, day);
    date.setHours(0, 0, 0, 0);
    const min = new Date(minDate);
    min.setHours(0, 0, 0, 0);
    return date < min;
  };

  const isSelected = (day: number) => {
    return (
      value.getDate() === day &&
      value.getMonth() === viewMonth &&
      value.getFullYear() === viewYear
    );
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      today.getDate() === day &&
      today.getMonth() === viewMonth &&
      today.getFullYear() === viewYear
    );
  };

  const selectDate = (day: number) => {
    if (!isDateDisabled(day)) {
      onChange(new Date(viewYear, viewMonth, day));
    }
  };

  // Generate calendar grid
  const days: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  return (
    <div className="w-full max-w-[300px] mx-auto">
      {/* Month/Year Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={(e) => prevMonth(e)}
          className="p-2 hover:bg-zinc-800 rounded-md active:bg-zinc-700"
          type="button"
        >
          <ChevronLeft className="h-5 w-5 text-zinc-400" />
        </button>
        <span className="text-white font-medium text-sm">
          {MONTHS[viewMonth]} {viewYear}
        </span>
        <button
          onClick={(e) => nextMonth(e)}
          className="p-2 hover:bg-zinc-800 rounded-md active:bg-zinc-700"
          type="button"
        >
          <ChevronRight className="h-5 w-5 text-zinc-400" />
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-center text-xs text-zinc-500 font-medium py-1 w-9 mx-auto"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day, i) => (
          <div key={i} className="flex items-center justify-center">
            {day ? (
              <button
                type="button"
                onClick={() => selectDate(day)}
                disabled={isDateDisabled(day)}
                className={cn(
                  'w-9 h-9 flex items-center justify-center rounded-full text-sm transition-colors',
                  isSelected(day)
                    ? 'bg-sky-500 text-white font-medium'
                    : isToday(day)
                    ? 'bg-zinc-700 text-white'
                    : isDateDisabled(day)
                    ? 'text-zinc-700 cursor-not-allowed'
                    : 'text-zinc-300 hover:bg-zinc-800'
                )}
              >
                {day}
              </button>
            ) : (
              <div className="w-9 h-9" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface DateWheelPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  value: Date;
  onChange: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
}

export function DateWheelPicker({
  open,
  onOpenChange,
  title,
  value,
  onChange,
  minDate,
  maxDate,
}: DateWheelPickerProps) {
  const [tempMonth, setTempMonth] = React.useState(value.getMonth());
  const [tempDay, setTempDay] = React.useState(value.getDate());
  const [tempYear, setTempYear] = React.useState(value.getFullYear());

  // Reset temp values when modal opens
  React.useEffect(() => {
    if (open) {
      setTempMonth(value.getMonth());
      setTempDay(value.getDate());
      setTempYear(value.getFullYear());
    }
  }, [open, value]);

  // Generate year range (current year to +2 years)
  const currentYear = new Date().getFullYear();
  const years = generateRange(currentYear, currentYear + 2);

  // Generate days based on selected month/year
  const daysInMonth = new Date(tempYear, tempMonth + 1, 0).getDate();
  const days = generateRange(1, daysInMonth);

  // Clamp day if month changes
  React.useEffect(() => {
    if (tempDay > daysInMonth) {
      setTempDay(daysInMonth);
    }
  }, [tempMonth, tempYear, daysInMonth, tempDay]);

  const handleConfirm = () => {
    const newDate = new Date(tempYear, tempMonth, tempDay);

    // Validate against min/max
    if (minDate && newDate < minDate) {
      onChange(minDate);
    } else if (maxDate && newDate > maxDate) {
      onChange(maxDate);
    } else {
      onChange(newDate);
    }
  };

  const [mounted, setMounted] = useState(false);
  const [viewMode, setViewMode] = useState<'wheel' | 'calendar'>('wheel');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset view mode when opening
  useEffect(() => {
    if (open) {
      setViewMode('wheel');
    }
  }, [open]);

  if (!mounted || !open) return null;

  const handleCalendarSelect = (date: Date) => {
    setTempMonth(date.getMonth());
    setTempDay(date.getDate());
    setTempYear(date.getFullYear());
  };

  const content = (
    <div className="fixed inset-0 z-[9999]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80"
        onClick={() => onOpenChange(false)}
      />

      {/* Bottom Sheet */}
      <div className="fixed inset-x-0 bottom-0 z-[10000] bg-zinc-900 border-t border-zinc-800 rounded-t-xl px-6 pt-6 pb-24">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'wheel' ? 'calendar' : 'wheel')}
              className={cn(
                "p-2 rounded-md transition-colors",
                viewMode === 'calendar' ? 'bg-sky-500/20 text-sky-400' : 'text-sky-400 hover:bg-sky-500/10'
              )}
              type="button"
            >
              <Calendar className="h-5 w-5" />
            </button>
            <button
              onClick={() => onOpenChange(false)}
              className="rounded-sm opacity-70 hover:opacity-100"
            >
              <X className="h-5 w-5 text-white" />
            </button>
          </div>
        </div>

        {viewMode === 'wheel' ? (
          <div className="flex justify-center gap-2 py-4">
            {/* Month */}
            <WheelColumn
              values={SHORT_MONTHS}
              value={SHORT_MONTHS[tempMonth]}
              onChange={(v) => setTempMonth(SHORT_MONTHS.indexOf(v as string))}
            />
            {/* Day */}
            <WheelColumn
              values={days}
              value={tempDay}
              onChange={(v) => setTempDay(v as number)}
            />
            {/* Year */}
            <WheelColumn
              values={years}
              value={tempYear}
              onChange={(v) => setTempYear(v as number)}
            />
          </div>
        ) : (
          <div className="py-4">
            <MiniCalendar
              value={new Date(tempYear, tempMonth, tempDay)}
              onChange={handleCalendarSelect}
              minDate={minDate}
            />
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800 h-12"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-sky-500 text-white hover:bg-sky-600 h-12"
            onClick={() => {
              handleConfirm();
              onOpenChange(false);
            }}
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

// Number Wheel Picker for single number value
interface NumberWheelPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

export function NumberWheelPicker({
  open,
  onOpenChange,
  title,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
}: NumberWheelPickerProps) {
  const [tempValue, setTempValue] = React.useState(value);

  // Reset temp value when modal opens
  React.useEffect(() => {
    if (open) {
      setTempValue(value);
    }
  }, [open, value]);

  const values = generateRange(min, max, step);

  const handleConfirm = () => {
    onChange(tempValue);
  };

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !open) return null;

  const content = (
    <div className="fixed inset-0 z-[9999]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80"
        onClick={() => onOpenChange(false)}
      />

      {/* Bottom Sheet */}
      <div className="fixed inset-x-0 bottom-0 z-[10000] bg-zinc-900 border-t border-zinc-800 rounded-t-xl px-6 pt-6 pb-24">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-sm opacity-70 hover:opacity-100"
          >
            <X className="h-5 w-5 text-white" />
          </button>
        </div>

        <div className="flex justify-center py-4">
          <WheelColumn
            values={values}
            value={tempValue}
            onChange={(v) => setTempValue(v as number)}
            label={unit}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800 h-12"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-sky-500 text-white hover:bg-sky-600 h-12"
            onClick={() => {
              handleConfirm();
              onOpenChange(false);
            }}
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

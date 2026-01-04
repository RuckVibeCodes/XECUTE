'use client';

import { cn } from '@/lib/utils';
import { Delete } from 'lucide-react';

interface NumPadProps {
  value: string;
  onChange: (value: string) => void;
  onDone: () => void;
  maxLength?: number;
  allowDecimal?: boolean;
  label?: string;
  unit?: string;
}

export function NumPad({
  value,
  onChange,
  onDone,
  maxLength = 4,
  allowDecimal = false,
  label,
  unit,
}: NumPadProps) {
  const handlePress = (digit: string) => {
    if (digit === '.') {
      if (!allowDecimal || value.includes('.')) return;
      onChange(value + digit);
      return;
    }

    if (value.length >= maxLength) return;

    // Don't allow leading zeros unless followed by decimal
    if (value === '0' && digit !== '.') {
      onChange(digit);
      return;
    }

    onChange(value + digit);
  };

  const handleDelete = () => {
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    onChange('');
  };

  const buttons = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    [allowDecimal ? '.' : '', '0', 'delete'],
  ];

  return (
    <div className="w-full max-w-xs mx-auto">
      {/* Display */}
      <div className="mb-6 text-center">
        {label && (
          <p className="text-sm text-zinc-500 mb-2">{label}</p>
        )}
        <div className="flex items-baseline justify-center gap-2">
          <span
            className={cn(
              "text-5xl font-light tabular-nums tracking-tight transition-all",
              value ? "text-white" : "text-zinc-600"
            )}
          >
            {value || '0'}
          </span>
          {unit && (
            <span className="text-xl text-zinc-500">{unit}</span>
          )}
        </div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-3">
        {buttons.flat().map((btn, index) => {
          if (btn === '') {
            return <div key={index} className="aspect-square" />;
          }

          if (btn === 'delete') {
            return (
              <button
                key={index}
                onClick={handleDelete}
                onDoubleClick={handleClear}
                className="aspect-square flex items-center justify-center rounded-full bg-zinc-800/50 text-zinc-400 active:bg-zinc-700 active:scale-95 transition-all"
              >
                <Delete className="h-6 w-6" />
              </button>
            );
          }

          return (
            <button
              key={index}
              onClick={() => handlePress(btn)}
              className="aspect-square flex items-center justify-center rounded-full bg-zinc-800 text-2xl font-light text-white active:bg-zinc-600 active:scale-95 transition-all"
            >
              {btn}
            </button>
          );
        })}
      </div>

      {/* Done button */}
      <button
        onClick={onDone}
        disabled={!value}
        className={cn(
          "w-full mt-6 py-4 rounded-2xl text-lg font-semibold transition-all",
          value
            ? "bg-sky-500 text-white active:bg-sky-400 active:scale-[0.98]"
            : "bg-zinc-800 text-zinc-600 cursor-not-allowed"
        )}
      >
        Done
      </button>
    </div>
  );
}

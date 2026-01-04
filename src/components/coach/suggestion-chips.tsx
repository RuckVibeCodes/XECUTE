'use client';

const SUGGESTIONS = [
  {
    label: 'Stuck at same weight',
    question: "I've been stuck at the same weight for 2 weeks. What should I do?",
  },
  {
    label: 'Party tonight',
    question: "I'm going to a party tonight. How should I handle eating?",
  },
  {
    label: 'Feeling unmotivated',
    question: "I'm feeling unmotivated to work out today. Any advice?",
  },
  {
    label: 'Post-workout meal',
    question: 'What should I eat after my workout?',
  },
  {
    label: 'Sleep issues',
    question: "I'm only getting 5-6 hours of sleep. Is that affecting my progress?",
  },
  {
    label: 'Eating out tips',
    question: 'Any tips for staying on track when eating at restaurants?',
  },
];

interface SuggestionChipsProps {
  onSelect: (question: string) => void;
}

export function SuggestionChips({ onSelect }: SuggestionChipsProps) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {SUGGESTIONS.map((suggestion, index) => (
        <button
          key={index}
          onClick={() => onSelect(suggestion.question)}
          className="rounded-full border border-zinc-700 bg-zinc-800/50 px-3 py-1.5 text-xs text-zinc-400 hover:border-violet-500/50 hover:bg-violet-500/10 hover:text-violet-400 transition-colors"
        >
          {suggestion.label}
        </button>
      ))}
    </div>
  );
}

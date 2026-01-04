'use client';

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { updateCheckinNote } from '@/lib/actions/checkins';
import { useDebounce } from '@/lib/hooks/use-debounce';

interface NoteInputProps {
  checkinId: string;
  initialNote: string | null;
  disabled?: boolean;
}

export function NoteInput({ checkinId, initialNote, disabled = false }: NoteInputProps) {
  const [note, setNote] = useState(initialNote || '');
  const debouncedNote = useDebounce(note, 500);

  useEffect(() => {
    if (debouncedNote !== initialNote) {
      updateCheckinNote(checkinId, debouncedNote);
    }
  }, [debouncedNote, checkinId, initialNote]);

  return (
    <Input
      type="text"
      placeholder="Add a note (optional)..."
      value={note}
      onChange={(e) => setNote(e.target.value)}
      disabled={disabled}
      className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600"
      maxLength={200}
    />
  );
}

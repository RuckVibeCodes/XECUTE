'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface LateWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  message: string;
}

export function LateWarningModal({
  isOpen,
  onClose,
  onConfirm,
  message,
}: LateWarningModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border-zinc-800 bg-zinc-900 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Late Completion</DialogTitle>
          <DialogDescription className="text-zinc-400">
            {message}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex gap-2 sm:justify-end">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-zinc-700 bg-transparent text-white hover:bg-zinc-800"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            className="bg-sky-500 text-white hover:bg-sky-600"
          >
            Complete Anyway
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

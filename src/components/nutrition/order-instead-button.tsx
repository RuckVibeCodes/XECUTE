'use client';

import { useState } from 'react';
import { MapPin, ChevronRight } from 'lucide-react';
import { OrderInsteadModal } from './order-instead-modal';

interface OrderInsteadButtonProps {
  date: string;
}

export function OrderInsteadButton({ date }: OrderInsteadButtonProps) {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="group flex w-full items-center justify-between rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 p-4 transition-all hover:border-emerald-500/50 hover:from-emerald-500/15 hover:to-teal-500/15"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-emerald-500/20 p-2">
            <MapPin className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="text-left">
            <p className="font-medium text-white">Order This Instead</p>
            <p className="text-xs text-zinc-400">
              Get smart picks for restaurants & gas stations
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-emerald-400 transition-transform group-hover:translate-x-0.5" />
      </button>

      {showModal && (
        <OrderInsteadModal date={date} onClose={() => setShowModal(false)} />
      )}
    </>
  );
}

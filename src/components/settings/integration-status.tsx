'use client';

import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';

interface IntegrationStatusProps {
  integration: string;
  status: 'success' | 'error';
}

export function IntegrationStatus({ integration, status }: IntegrationStatusProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const integrationName = integration === 'withings' ? 'Withings' : 'Health Connect';

  return (
    <div
      className={`rounded-lg border p-3 flex items-center gap-2 ${
        status === 'success'
          ? 'border-green-800/50 bg-green-900/20'
          : 'border-red-800/50 bg-red-900/20'
      }`}
    >
      {status === 'success' ? (
        <>
          <Check className="h-4 w-4 text-green-400" />
          <span className="text-sm text-green-400">
            {integrationName} connected successfully
          </span>
        </>
      ) : (
        <>
          <X className="h-4 w-4 text-red-400" />
          <span className="text-sm text-red-400">
            Failed to connect {integrationName}. Please try again.
          </span>
        </>
      )}
    </div>
  );
}

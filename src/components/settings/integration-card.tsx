'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Loader2, Check, RefreshCw } from 'lucide-react';
import {
  getWithingsAuthUrl,
  getTerraAuthUrl,
  disconnectIntegration,
  syncWithingsWeight,
  syncTerraData,
} from '@/lib/actions/integrations';

interface IntegrationCardProps {
  provider: 'withings' | 'terra';
  name: string;
  description: string;
  icon: string;
  isConnected: boolean;
  connectedProvider?: string | null;
  lastSync?: string | null;
}

export function IntegrationCard({
  provider,
  name,
  description,
  icon,
  isConnected,
  connectedProvider,
  lastSync,
}: IntegrationCardProps) {
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const url = provider === 'withings'
        ? await getWithingsAuthUrl()
        : await getTerraAuthUrl();

      if (url) {
        window.location.href = url;
      } else {
        console.error('Failed to get auth URL');
      }
    } catch (err) {
      console.error('Connect error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm(`Disconnect ${name}?`)) return;

    setLoading(true);
    try {
      await disconnectIntegration(provider);
      window.location.reload();
    } catch (err) {
      console.error('Disconnect error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      if (provider === 'withings') {
        const result = await syncWithingsWeight();
        if (result.success) {
          setSyncResult(`Synced ${result.count} weight entries`);
        } else {
          setSyncResult(result.error || 'Sync failed');
        }
      } else {
        const result = await syncTerraData();
        if (result.success) {
          setSyncResult(`Synced ${result.steps} steps, ${result.sleep} sleep entries`);
        } else {
          setSyncResult(result.error || 'Sync failed');
        }
      }
    } catch {
      setSyncResult('Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{icon}</span>
          <div>
            <h4 className="font-medium text-white">{name}</h4>
            <p className="text-sm text-zinc-500">{description}</p>
            {connectedProvider && (
              <p className="text-xs text-zinc-600 mt-1">
                via {connectedProvider}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <button
                onClick={handleSync}
                disabled={syncing}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-700 disabled:opacity-50 tap-scale"
              >
                {syncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </button>
              <button
                onClick={handleDisconnect}
                disabled={loading}
                className="rounded-lg border border-red-800/50 bg-red-900/20 px-3 py-1.5 text-sm text-red-400 hover:bg-red-900/30 disabled:opacity-50 btn-press"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Disconnect'}
              </button>
            </>
          ) : (
            <button
              onClick={handleConnect}
              disabled={loading}
              className="rounded-lg border border-sky-800/50 bg-sky-900/20 px-3 py-1.5 text-sm text-sky-400 hover:bg-sky-900/30 disabled:opacity-50 btn-press"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Connect'}
            </button>
          )}
        </div>
      </div>

      {/* Status */}
      {isConnected && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <Check className="h-3 w-3 text-green-500" />
          <span className="text-green-500">Connected</span>
          {lastSync && (
            <span className="text-zinc-600">
              • Last synced {format(new Date(lastSync), 'MMM d, h:mm a')}
            </span>
          )}
        </div>
      )}

      {/* Sync Result */}
      {syncResult && (
        <div className={`mt-2 text-xs ${syncResult.includes('failed') ? 'text-red-400' : 'text-zinc-400'}`}>
          {syncResult}
        </div>
      )}
    </div>
  );
}

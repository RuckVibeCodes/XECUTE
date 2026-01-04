'use client';

import { useState } from 'react';
import { PartnerInvite } from '@/lib/types';
import { createPartnerInvite, revokePartnerInvite } from '@/lib/actions/partners';
import { useToast } from '@/components/ui/toast-provider';
import {
  Users,
  Copy,
  Check,
  Trash2,
  Plus,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { format } from 'date-fns';

interface PartnerCardProps {
  invites: PartnerInvite[];
}

export function PartnerCard({ invites: initialInvites }: PartnerCardProps) {
  const { showToast } = useToast();
  const [invites, setInvites] = useState(initialInvites);
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [partnerName, setPartnerName] = useState('');

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCreateInvite = async () => {
    setIsCreating(true);
    try {
      const invite = await createPartnerInvite(partnerName || undefined);
      if (invite) {
        setInvites([invite, ...invites]);
        setShowForm(false);
        setPartnerName('');
        showToast('Invite link created');
      } else {
        showToast('Failed to create invite');
      }
    } catch (error) {
      console.error('Error creating invite:', error);
      showToast('Failed to create invite');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyLink = async (invite: PartnerInvite) => {
    const link = `${baseUrl}/partner/${invite.invite_code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(invite.id);
      showToast('Link copied to clipboard');
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Error copying link:', error);
      showToast('Failed to copy link');
    }
  };

  const handleRevoke = async (inviteId: string) => {
    const success = await revokePartnerInvite(inviteId);
    if (success) {
      setInvites(invites.filter((i) => i.id !== inviteId));
      showToast('Invite revoked');
    } else {
      showToast('Failed to revoke invite');
    }
  };

  const activeInvites = invites.filter((i) => i.status !== 'revoked');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Accountability Partner
        </h3>
        {activeInvites.length > 0 && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 tap-scale"
          >
            <Plus className="h-3 w-3" />
            Add
          </button>
        )}
      </div>

      {/* Empty state / Create form */}
      {activeInvites.length === 0 && !showForm && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/10">
              <Users className="h-6 w-6 text-sky-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">
                Add an Accountability Partner
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Share your progress with someone who&apos;ll keep you on track
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 btn-press"
            >
              <Plus className="h-4 w-4" />
              Create Invite Link
            </button>
          </div>
        </div>
      )}

      {/* Create invite form */}
      {showForm && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 space-y-3">
          <div>
            <label className="text-xs text-zinc-500">
              Partner&apos;s name (optional)
            </label>
            <input
              type="text"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder="e.g., Coach Mike, Gym Buddy"
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreateInvite}
              disabled={isCreating}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 disabled:opacity-50 btn-press"
            >
              {isCreating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Create Link
                </>
              )}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setPartnerName('');
              }}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-400 hover:bg-zinc-800 btn-press"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Active invites */}
      {activeInvites.length > 0 && (
        <div className="space-y-2">
          {activeInvites.map((invite) => (
            <div
              key={invite.id}
              className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/10">
                    <Users className="h-4 w-4 text-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {invite.partner_name || 'Partner'}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {invite.status === 'active' ? (
                        <span className="text-green-400">Active</span>
                      ) : (
                        'Pending'
                      )}{' '}
                      · Created {format(new Date(invite.created_at), 'MMM d')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleCopyLink(invite)}
                    className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white tap-scale"
                    title="Copy link"
                  >
                    {copiedId === invite.id ? (
                      <Check className="h-4 w-4 text-green-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <a
                    href={`/partner/${invite.invite_code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white tap-scale"
                    title="Preview"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    onClick={() => handleRevoke(invite.id)}
                    className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-red-400 tap-scale"
                    title="Revoke"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-zinc-600">
        Partners can see your daily execution score and send encouragement.
      </p>
    </div>
  );
}

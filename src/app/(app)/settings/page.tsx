import { redirect } from 'next/navigation';
import { differenceInDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { parseLocalDate } from '@/lib/utils';
import { AppHeader } from '@/components/layout/app-header';
import { getCurrentUser } from '@/lib/actions/auth';
import { getProgramWithBnns } from '@/lib/actions/programs';
import { getIntegrations } from '@/lib/actions/integrations';
import { getPartnerInvites } from '@/lib/actions/partners';
import { featureFlags } from '@/lib/feature-flags';
import { ProgramTemplate, DaySchedule } from '@/lib/types';
import { IntegrationCard } from '@/components/settings/integration-card';
import { IntegrationStatus } from '@/components/settings/integration-status';
import { ResetProgramButton } from '@/components/settings/reset-program-button';
import { ScheduleEditor } from '@/components/settings/schedule-editor';
import { PartnerCard } from '@/components/settings/partner-card';
import { NotificationSettings } from '@/components/settings/notification-settings';
import { getNotificationStatus } from '@/lib/actions/notifications';

type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

// Extended type to include waterGoalOz and stepGoal from program snapshot
type TemplateSnapshotWithExtras = ProgramTemplate & { waterGoalOz?: number; stepGoal?: number };

interface SettingsPageProps {
  searchParams: Promise<{ integration?: string; status?: string }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const params = await searchParams;
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  if (!user.onboarding_completed) {
    redirect('/onboarding');
  }

  const programData = await getProgramWithBnns();

  if (!programData) {
    redirect('/onboarding/program');
  }

  const { program } = programData;
  const template = program.template_snapshot as ProgramTemplate;

  // Calculate week number
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const startDate = parseLocalDate(program.start_date);
  const daysSinceStart = differenceInDays(zonedNow, startDate);
  const weekNumber = Math.min(Math.max(Math.floor(daysSinceStart / 7) + 1, 1), 12);

  const [integrations, partnerInvites, notificationStatus] = await Promise.all([
    getIntegrations(),
    getPartnerInvites(),
    getNotificationStatus(),
  ]);
  const withingsIntegration = integrations.find(i => i.provider === 'withings');
  const terraIntegration = integrations.find(i => i.provider === 'terra');

  return (
    <>
      <AppHeader weekNumber={weekNumber} totalWeeks={template.duration_weeks} />

      <main className="mx-auto max-w-md space-y-6 p-4 pb-24">
        {/* Header */}
        <div>
          <h2 className="text-xl font-bold text-white">Settings</h2>
          <p className="text-sm text-zinc-400">Manage your integrations and preferences</p>
        </div>

        {/* Status Message */}
        {params.integration && params.status && (
          <IntegrationStatus
            integration={params.integration}
            status={params.status as 'success' | 'error'}
          />
        )}

        {/* Schedule & Goals Editor */}
        <ScheduleEditor
          initialSchedule={template.schedule as Record<DayKey, DaySchedule>}
          initialWaterGoal={(template as TemplateSnapshotWithExtras).waterGoalOz || 100}
          initialStepGoal={(template as TemplateSnapshotWithExtras).stepGoal || 10000}
        />

        {/* Notifications */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Notifications
          </h3>
          <NotificationSettings
            initialSubscribed={notificationStatus.isSubscribed}
            vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY}
          />
        </div>

        {/* Integrations */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Integrations
          </h3>

          {/* Withings */}
          {featureFlags.withings && (
            <IntegrationCard
              provider="withings"
              name="Withings"
              description="Sync weight from your Withings scale"
              icon="⚖️"
              isConnected={!!withingsIntegration}
              lastSync={withingsIntegration?.updated_at}
            />
          )}

          {/* Terra */}
          {featureFlags.terra && (
            <IntegrationCard
              provider="terra"
              name="Health Connect"
              description="Sync steps and sleep from your wearable"
              icon="⌚"
              isConnected={!!terraIntegration}
              connectedProvider={terraIntegration?.access_token}
              lastSync={terraIntegration?.updated_at}
            />
          )}

          {!featureFlags.withings && !featureFlags.terra && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 text-center">
              <p className="text-sm text-zinc-500">No integrations available</p>
            </div>
          )}
        </div>

        {/* Accountability Partner */}
        <PartnerCard invites={partnerInvites} />

        {/* User Info */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Account
          </h3>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Email</span>
              <span className="text-white">{user.email}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Timezone</span>
              <span className="text-white">{user.timezone}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Current Weight</span>
              <span className="text-white">{user.current_weight_lbs} lbs</span>
            </div>
            {user.target_weight_lbs && (
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Target Weight</span>
                <span className="text-white">{user.target_weight_lbs} lbs</span>
              </div>
            )}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Danger Zone
          </h3>
          <ResetProgramButton />
        </div>
      </main>
    </>
  );
}

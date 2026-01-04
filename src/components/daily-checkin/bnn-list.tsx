import { CheckinItemWithBnn, ProgramTemplate, NutritionProgress } from '@/lib/types';
import { BnnItem } from './bnn-item';

// Extended type to include waterGoalOz and stepGoal from program snapshot
type TemplateSnapshotWithExtras = ProgramTemplate & { waterGoalOz?: number; stepGoal?: number };

interface BnnListProps {
  items: CheckinItemWithBnn[];
  templateSnapshot: ProgramTemplate;
  disabled?: boolean;
  nutritionProgress?: NutritionProgress | null;
}

export function BnnList({ items, templateSnapshot, disabled = false, nutritionProgress }: BnnListProps) {
  // Sort items by BNN sort order
  const sortedItems = [...items].sort(
    (a, b) => (a.bnn?.sort_order || 0) - (b.bnn?.sort_order || 0)
  );

  // Get water and step goals from template snapshot
  const extendedTemplate = templateSnapshot as TemplateSnapshotWithExtras;
  const waterGoalOz = extendedTemplate.waterGoalOz || 100;
  const stepGoal = extendedTemplate.stepGoal || 10000;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Today&apos;s Non-Negotiables
      </h3>
      <div className="space-y-2">
        {sortedItems.map((item, index) => {
          // Find the template BNN for late warning
          const templateBnn = templateSnapshot.bnns.find(
            (b) => b.name === item.bnn?.name
          );

          // Add subtitle for Hydration and Steps BNNs
          const isHydration = item.bnn?.name === 'Hydration Target Hit';
          const isSteps = item.bnn?.name === 'Steps/Cardio';
          const isProtein = item.bnn?.name === 'Protein Target Hit';
          const subtitle = isHydration
            ? `${waterGoalOz}oz`
            : isSteps
            ? `${stepGoal.toLocaleString()} steps`
            : undefined;

          // Get protein progress for the Protein Target Hit BNN
          const proteinProgress = isProtein && nutritionProgress
            ? {
                current: nutritionProgress.protein.current,
                target: nutritionProgress.protein.target,
                unit: 'g',
              }
            : undefined;

          // Stagger class for animation (1-indexed)
          const staggerClass = `stagger-${Math.min(index + 1, 8)}`;

          return (
            <div key={item.id} className={`animate-fade-in-up ${staggerClass}`}>
              <BnnItem
                id={item.id}
                name={item.bnn?.name || 'Unknown'}
                points={item.bnn?.points || 0}
                completed={item.completed}
                wasLate={item.was_late}
                mustCompleteBefore={item.bnn?.must_complete_before || null}
                lateWarning={templateBnn?.late_warning}
                subtitle={subtitle}
                disabled={disabled}
                progress={proteinProgress}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function calculateDailyScore(
  checkinItems: { completed: boolean; points: number }[]
): number {
  const earnedPoints = checkinItems
    .filter((item) => item.completed)
    .reduce((sum, item) => sum + item.points, 0);

  const totalPoints = checkinItems.reduce((sum, item) => sum + item.points, 0);

  return totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
}

export function calculateWeeklyExecution(dailyScores: number[]): number {
  if (dailyScores.length === 0) return 0;
  const sum = dailyScores.reduce((a, b) => a + b, 0);
  return Math.round(sum / dailyScores.length);
}

export function getLateWorkoutInsight(lateCount: number): string | null {
  if (lateCount === 0) return null;
  if (lateCount === 1) return 'One late workout this week. Not a pattern yet.';
  if (lateCount <= 3)
    return `${lateCount} late workouts. Consider setting an earlier alarm.`;
  return `${lateCount} late workouts. Morning training is slipping—audit your evenings.`;
}

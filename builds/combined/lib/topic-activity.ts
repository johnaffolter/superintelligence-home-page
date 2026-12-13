const DAY_MS = 86_400_000;
export const TOPIC_ACTIVITY_DAYS = 30;

export type TopicActivity = { id: string; label: string; recent: number; previous: number };

export function topicActivityWindow(now: Date) {
  return {
    through: now.toISOString(),
    recentFrom: new Date(now.getTime() - TOPIC_ACTIVITY_DAYS * DAY_MS).toISOString(),
    previousFrom: new Date(now.getTime() - 2 * TOPIC_ACTIVITY_DAYS * DAY_MS).toISOString(),
  };
}

export function activeTopics(activity: readonly TopicActivity[], limit = 3) {
  return activity.filter(({ recent }) => recent > 0).map((row) => ({ ...row, change: row.recent - row.previous }))
    .sort((a, b) => b.recent - a.recent || b.change - a.change || a.label.localeCompare(b.label)).slice(0, limit);
}

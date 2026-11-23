import { supabase } from '@/lib/supabase';

export type ActivityType =
  | 'course_saved'
  | 'course_removed'
  | 'stage_completed'
  | 'stage_uncompleted'
  | 'milestone_completed'
  | 'milestone_uncompleted'
  | 'resume_analyzed'
  | 'mentor_chat'
  | 'roadmap_generated'
  | 'skill_gap_analyzed'
  | 'mock_interview_completed'
  | 'learning_session'
  | 'goal_created'
  | 'goal_completed';

/** Fire-and-forget: logging an activity must never break the user's action. */
export function logActivity(type: ActivityType): void {
  supabase
    .from('activity_log')
    .insert({ activity_type: type })
    .then(({ error }) => {
      if (error) console.error('activity log failed', error);
    });
}

export async function fetchWeeklyGoal(userId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('weekly_goals')
    .select('target_actions')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error('Could not load weekly goal');
  return data?.target_actions ?? null;
}

export async function saveWeeklyGoal(userId: string, target: number): Promise<void> {
  const clamped = Math.min(50, Math.max(1, Math.round(target)));
  const { error } = await supabase
    .from('weekly_goals')
    .upsert({ user_id: userId, target_actions: clamped, updated_at: new Date().toISOString() });
  if (error) throw new Error('Could not save weekly goal');
}

/** Daily counts for the last `days` days, oldest first, zero-filled. */
export async function fetchActivityCounts(userId: string, days = 42): Promise<{ date: string; count: number }[]> {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const { data, error } = await supabase
    .from('activity_log')
    .select('created_at')
    .eq('user_id', userId)
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: true });
  if (error) throw new Error('Could not load activity');

  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const row of data ?? []) {
    const key = (row.created_at as string).slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return Array.from(buckets.entries()).map(([date, count]) => ({ date, count }));
}

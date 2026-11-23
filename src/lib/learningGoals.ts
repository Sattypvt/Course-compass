import { supabase } from '@/lib/supabase';
import { LearningGoal } from '@/types';

export async function fetchLearningGoals(userId: string): Promise<LearningGoal[]> {
  const { data, error } = await supabase
    .from('learning_goals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error('Could not load learning goals');
  return (data ?? []) as LearningGoal[];
}

export async function createLearningGoal(
  title: string,
  category: LearningGoal['category'],
  targetDate: string | null
): Promise<LearningGoal | null> {
  const { data, error } = await supabase
    .from('learning_goals')
    .insert({ title, category, target_date: targetDate })
    .select('*')
    .single();
  if (error) throw new Error('Could not create goal');
  return data as LearningGoal;
}

export async function updateLearningGoalStatus(
  goalId: string,
  status: LearningGoal['status']
): Promise<void> {
  const { error } = await supabase
    .from('learning_goals')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', goalId);
  if (error) throw new Error('Could not update goal');
}

export async function deleteLearningGoal(goalId: string): Promise<void> {
  const { error } = await supabase.from('learning_goals').delete().eq('id', goalId);
  if (error) throw new Error('Could not delete goal');
}

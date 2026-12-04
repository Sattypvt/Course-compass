import { SkillAssessment, SkillGapResponse } from '@/types';
import { supabase } from '@/lib/supabase';
import { callEdgeFunction, edgeFunctionError } from '@/lib/edgeClient';

export async function analyzeSkillGap(targetCareer: string, currentSkills: string[]): Promise<SkillGapResponse> {
  const response = await callEdgeFunction('ai-skill-gap', { target_career: targetCareer, current_skills: currentSkills });

  if (!response.ok) {
    throw new Error(await edgeFunctionError(response, 'Request failed'));
  }

  const data = await response.json();
  if (!data || typeof data.assessment_id !== 'string') {
    throw new Error('Unexpected AI response shape');
  }
  return data as SkillGapResponse;
}

export async function fetchSkillAssessments(userId: string): Promise<SkillAssessment[]> {
  const { data, error } = await supabase
    .from('skill_assessments')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10);
  if (error) throw new Error('Could not load skill assessments');
  return (data ?? []) as SkillAssessment[];
}

export async function deleteSkillAssessment(id: string): Promise<void> {
  const { error } = await supabase.from('skill_assessments').delete().eq('id', id);
  if (error) throw new Error('Could not delete assessment');
}

import { ResumeAnalysis } from '@/types';
import { supabase as supabaseClient } from '@/lib/supabase';
import { edgeFunctionError } from '@/lib/edgeClient';
import { callEdgeFunction } from '@/lib/edgeClient';

export async function analyzeResume(file: File, targetRole: string): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  form.append('target_role', targetRole);

  const response = await callEdgeFunction('ai-resume', form);
  if (!response.ok) {
    throw new Error(await edgeFunctionError(response, 'Request failed'));
  }
  const data = await response.json();
  if (!data || typeof data.analysis_id !== 'string') {
    throw new Error('Unexpected AI response shape');
  }
  return data.analysis_id;
}

export async function fetchResumeAnalyses(userId: string): Promise<ResumeAnalysis[]> {
  const { data, error } = await supabaseClient
    .from('resume_analyses')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw new Error('Could not load resume analyses');
  return (data ?? []) as ResumeAnalysis[];
}

export async function deleteResumeAnalysis(id: string, filePath: string): Promise<void> {
  const { error } = await supabaseClient.from('resume_analyses').delete().eq('id', id);
  if (error) throw new Error('Could not delete analysis');
  // Remove the stored PDF; storage policies scope this to the owner's folder.
  await supabaseClient.storage.from('resumes').remove([filePath]);
}

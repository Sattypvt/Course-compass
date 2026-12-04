import type { LearningSession, LearningExplanationResponse, LearningQuizResponse, LearningQuiz } from '@/types';
import { supabase } from '@/lib/supabase';
import { callEdgeFunction, edgeFunctionError } from '@/lib/edgeClient';

export async function explainConcept(
  topic: string,
  level: 'beginner' | 'intermediate' | 'advanced'
): Promise<LearningExplanationResponse> {
  const response = await callEdgeFunction('ai-learning-assistant', { action: 'explain', topic, level });

  if (!response.ok) {
    throw new Error(await edgeFunctionError(response, 'Request failed'));
  }

  const data = await response.json();
  if (!data || typeof data.session_id !== 'string') {
    throw new Error('Unexpected AI response shape');
  }
  return data as LearningExplanationResponse;
}

export async function generateQuiz(sessionId: string): Promise<LearningQuizResponse> {
  const response = await callEdgeFunction('ai-learning-assistant', { action: 'generate_quiz', session_id: sessionId });

  if (!response.ok) {
    throw new Error(await edgeFunctionError(response, 'Request failed'));
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.quizzes)) {
    throw new Error('Unexpected AI response shape');
  }
  return data as LearningQuizResponse;
}

export async function fetchLearningSessions(): Promise<LearningSession[]> {
  const { data, error } = await supabase
    .from('learning_sessions')
    .select('*, quizzes:learning_quizzes(*)')
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw new Error('Could not load learning sessions');
  return (data ?? []) as LearningSession[];
}

export async function deleteLearningSession(sessionId: string): Promise<void> {
  const { error } = await supabase.from('learning_sessions').delete().eq('id', sessionId);
  if (error) throw new Error('Could not delete session');
}

export async function fetchSessionQuizzes(sessionId: string): Promise<LearningQuiz[]> {
  const { data, error } = await supabase
    .from('learning_quizzes')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });
  if (error) throw new Error('Could not load quizzes');
  return (data ?? []) as LearningQuiz[];
}

import { ChatConversation, ChatMessage } from '@/types';
import { supabase } from '@/lib/supabase';
import { callEdgeFunction, edgeFunctionError } from '@/lib/edgeClient';

const DAILY_MENTOR_LIMIT = 50;

interface MentorResponse {
  conversation_id: string;
  conversation_title: string | null;
  reply: string;
  source: 'ai';
}

export async function sendMentorMessage(conversationId: string | null, message: string): Promise<MentorResponse> {
  const response = await callEdgeFunction('ai-mentor', { conversation_id: conversationId, message });

  if (!response.ok) {
    throw new Error(await edgeFunctionError(response, 'Request failed'));
  }

  const data = await response.json();
  if (!data || typeof data.reply !== 'string' || typeof data.conversation_id !== 'string') {
    throw new Error('Unexpected AI response shape');
  }
  return data as MentorResponse;
}

export async function fetchConversations(): Promise<ChatConversation[]> {
  const { data, error } = await supabase
    .from('chat_conversations')
    .select('id, title, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(30);
  if (error) throw new Error('Could not load conversations');
  return (data ?? []) as ChatConversation[];
}

export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw new Error('Could not load conversations');
  return (data ?? []) as ChatMessage[];
}

export async function deleteConversation(conversationId: string): Promise<void> {
  const { error } = await supabase.from('chat_conversations').delete().eq('id', conversationId);
  if (error) throw new Error('Could not delete conversation');
}

export const MENTOR_DAILY_LIMIT = DAILY_MENTOR_LIMIT;

import type { ChatMessage, SheetData } from '../types';
import { supabase } from './supabaseClient';

export const AI_SAMPLE_ROWS = 40;

export async function requestGemini(sheet: SheetData, prompt: string, history: ChatMessage[], signal: AbortSignal): Promise<unknown> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in to ask custom questions, or try a sample prompt.');
  const context = sheet.imageData ? { image: sheet.imageData } : {
    columns: sheet.columns.map((name) => String(name).slice(0, 200)),
    rowCount: sheet.rows.length,
    rows: sheet.rows.slice(0, AI_SAMPLE_ROWS).map((row) => sheet.columns.map((_, col) => {
      const value = row[col]?.value ?? '';
      return typeof value === 'string' ? value.slice(0, 80) : value;
    })),
  };
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    signal,
    body: JSON.stringify({
      ...context,
      prompt,
      history: history.slice(-6).map(({ role, text }) => ({ role, text: text.slice(0, 1200) })),
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'The assistant service is unavailable.');
  return data;
}

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { AI_SAMPLE_ROWS, requestGemini } from '../services/geminiService';
import { localRequest, runAnalysis, validateChanges, type Analysis, type CellChange } from '../utils/sheetTools';
import type { ChatMessage, SheetData } from '../types';

interface Props {
  sheet: SheetData;
  demo: boolean;
  onReview: (source: SheetData, changes: CellChange[]) => boolean;
  onShowRows: (label: string, rows: number[]) => void;
}

interface Message extends ChatMessage {
  result?: Analysis;
  source?: SheetData;
}

const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 8 });

export default function ChatPanel({ sheet, demo, onReview, onShowRows }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || controller.current) return;
    const source = sheet;
    const request = new AbortController();
    controller.current = request;
    const send = (role: Message['role'], text: string, result?: Analysis) =>
      setMessages((previous) => [...previous, { id: crypto.randomUUID(), role, text, result, source, timestamp: new Date() }]);
    send('user', question);
    setPrompt('');
    setBusy(true);
    try {
      const local = !source.imageData && localRequest(source, question);
      if (local && local.type === 'analysis') {
        send('model', '', local.analysis);
      } else if (local && local.type === 'changes') {
        review(local.changes);
      } else if (demo) {
        send('model', 'Try one of the prompts below or sign in to ask a custom question.');
      } else {
        const raw = await requestGemini(source, question, messages, request.signal);
        if (request.signal.aborted) return;
        if (!raw || typeof raw !== 'object') throw new Error('The assistant returned an unsupported response.');
        const response = raw as Record<string, unknown>;
        if (response.type === 'analysis' && !source.imageData) {
          send('model', '', runAnalysis(source, response));
        } else if (response.type === 'changes' && !source.imageData) {
          const changes = validateChanges(source, response.changes);
          if (changes.some(({ row }) => row >= AI_SAMPLE_ROWS)) throw new Error('The suggested edits are outside the rows sent for review.');
          review(changes);
        } else if (response.type === 'answer' && typeof response.text === 'string') {
          send('model', response.text.slice(0, 10000));
        } else {
          throw new Error('The assistant returned an unsupported response.');
        }
      }
    } catch (error) {
      if (!request.signal.aborted) send('model', error instanceof Error ? error.message : 'The request could not be completed.');
    } finally {
      if (!request.signal.aborted) setBusy(false);
      controller.current = null;
    }

    function review(changes: CellChange[]) {
      if (!changes.length) send('model', 'No cells need changing.');
      else if (onReview(source, changes)) send('model', 'Your proposed edits are ready in Review.');
      else send('model', 'The sheet changed or another proposal is open. Finish reviewing it and send the request again.');
    }
  }

  const group = sheet.columns.find((name) => /region|category|department/i.test(name));
  const measure = sheet.columns.find((name) => /revenue|amount|price|sales/i.test(name));
  const prompts = sheet.imageData ? ['Describe this image'] : [
    ...(group ? ['Standardize ' + group + ' labels'] : []),
    ...(group && measure ? ['Total ' + measure + ' by ' + group] : []),
    'Count rows',
  ];

  return (
    <section className="assistant-chat">
      <div className="messages" aria-live="polite">
        {!messages.length && (
          <div className="chat-intro">
            <Sparkles size={20} />
            <h2>{sheet.imageData ? 'Ask about your image' : 'Ask about your data'}</h2>
            <p>{sheet.imageData ? 'Asking a question sends this image to the assistant service.' : 'Calculations use the full sheet. Custom requests send a sample of up to 40 rows to the assistant service.'}</p>
          </div>
        )}
        {messages.map(({ id, role, text, result, source }) => (
          <article key={id} className={'message ' + role}>
            {result ? <>
              <strong>{result.title}</strong>
              <div className="result-list">
                {result.groups.map((group) => (
                  <button key={group.name} disabled={source !== sheet || !group.rows.length} onClick={() => onShowRows(group.name, group.rows)}>
                    <span>{group.name}</span><b>{numberFormat.format(group.value)}</b>
                  </button>
                ))}
              </div>
              <div className="result-footer">
                <span>{result.rows.length} source rows{result.omitted ? ' · ' + result.omitted + ' skipped' : ''}</span>
                <button disabled={source !== sheet || !result.rows.length} onClick={() => onShowRows(result.title, result.rows)}>Show rows</button>
              </div>
              {source !== sheet && <small>Run again for the current version.</small>}
            </> : text}
          </article>
        ))}
        {busy && <p className="working">Preparing a response…</p>}
        <div ref={end} />
      </div>
      <div className="chat-controls">
        <div className="suggestions">{prompts.map((item) => <button key={item} disabled={busy} onClick={() => void ask(item)}>{item}</button>)}</div>
        <form onSubmit={(event: FormEvent) => { event.preventDefault(); void ask(prompt); }}>
          <input aria-label="Ask about this file" placeholder="Ask about this file…" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={2000} />
          <button className="submit-prompt" type="submit" aria-label="Send message" disabled={busy || !prompt.trim()}><ArrowUp size={18} /></button>
        </form>
      </div>
    </section>
  );
}

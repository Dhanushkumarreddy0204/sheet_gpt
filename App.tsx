import { useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { BadgeCheck, ChartNoAxesColumnIncreasing, PanelRightClose, PanelRightOpen, Sparkles } from 'lucide-react';
import ChatPanel from './components/ChatPanel';
import EmptyState from './components/EmptyState';
import LoginView from './components/LoginView';
import ReviewView from './components/ReviewView';
import Sidebar from './components/Sidebar';
import SpreadsheetView, { type RowFocus } from './components/SpreadsheetView';
import UploadView from './components/UploadView';
import { supabase } from './services/supabaseClient';
import { listFiles, saveFile } from './services/workspaceStorage';
import { applyChanges, findIssues, makeSample, type CellChange } from './utils/sheetTools';
import type { SheetData } from './types';

type Panel = 'Ask' | 'Issues' | 'Review';

function Workspace({ account, demo, onExit }: { account: string; demo: boolean; onExit: () => void }) {
  const [view, setView] = useState<'dashboard' | 'upload' | 'editor'>('dashboard');
  const [sheet, setSheet] = useState<SheetData | null>(null);
  const current = useRef<SheetData | null>(null);
  const [saved, setSaved] = useState<SheetData | null>(null);
  const [recent, setRecent] = useState<Awaited<ReturnType<typeof listFiles>>>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<Panel>('Issues');
  const [panelOpen, setPanelOpen] = useState(true);
  const [focus, setFocus] = useState<RowFocus | null>(null);
  const [proposal, setProposal] = useState<CellChange[]>([]);
  const pending = useRef<CellChange[]>([]);
  const [undo, setUndo] = useState<SheetData | null>(null);

  const dirty = sheet !== null && sheet !== saved;
  const issues = useMemo(() => sheet && !sheet.imageData ? findIssues(sheet) : [], [sheet]);
  const issueCount = issues.filter((issue) => issue.rows.length).length;

  useEffect(() => {
    let active = true;
    listFiles(account).then((files) => { if (active) setRecent(files); })
      .catch(() => { if (active) setError('Recent files could not be read in this browser.'); })
      .finally(() => { if (active) setRecentLoading(false); });
    return () => { active = false; };
  }, [account]);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  function setCurrent(data: SheetData) {
    current.current = data;
    setSheet(data);
  }

  function setChanges(changes: CellChange[]) {
    pending.current = changes;
    setProposal(changes);
  }

  function openSheet(data: SheetData, fromRecent = false) {
    if ((current.current && current.current !== saved || pending.current.length) && !window.confirm('Open another file and discard the unsaved work in this editor?')) return;
    setCurrent(data);
    setSaved(fromRecent ? data : null);
    setUndo(null);
    setChanges([]);
    setFocus(null);
    setError('');
    setPanel(data.imageData ? 'Ask' : 'Issues');
    setPanelOpen(true);
    setView('editor');
  }

  function update(data: SheetData) {
    if (pending.current.length) return;
    setCurrent(data);
    setUndo(null);
  }

  function review(source: SheetData, changes: CellChange[]) {
    if (current.current !== source || pending.current.length) return false;
    setChanges(changes);
    setFocus(null);
    setPanel('Review');
    setPanelOpen(true);
    return true;
  }

  function approve() {
    if (!current.current || !pending.current.length) return;
    setUndo(current.current);
    setCurrent(applyChanges(current.current, pending.current));
    setChanges([]);
    setFocus(null);
  }

  function undoChanges() {
    if (!undo || pending.current.length) return;
    setCurrent(undo);
    setUndo(null);
    setFocus(null);
  }

  async function save() {
    const file = current.current;
    if (!file || pending.current.length || saving) return;
    setSaving(true);
    setError('');
    try {
      await saveFile(account, file);
      if (current.current?.id === file.id) setSaved(file);
      try {
        setRecent(await listFiles(account));
      } catch {
        setError('The file was saved, but recent files could not be refreshed.');
      }
    } catch {
      setError('The browser could not save this file. Download a copy to keep your changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="workspace">
      <Sidebar view={view} hasFile={!!sheet} demo={demo} onNavigate={setView} onExit={() => {
        if (!dirty && !proposal.length || window.confirm('Leave the workspace and discard unsaved work?')) onExit();
      }} />
      <main className="workspace-main">
        {error && <p className="workspace-error" role="alert">{error}</p>}
        {view === 'dashboard' && <EmptyState demo={demo} files={recent} loading={recentLoading} onUpload={() => setView('upload')}
          onSample={() => openSheet(makeSample())} onOpen={(file) => openSheet(file, true)} />}
        {view === 'upload' && <UploadView onBack={() => setView(sheet ? "editor" : "dashboard")} onFileReady={(file) => openSheet(file)} />}
        {sheet && <div className="editor" hidden={view !== 'editor'}>
          <div className="editor-top">
            <span>Workspace <b>/</b> Editor</span>
            <button className="button secondary" aria-expanded={panelOpen} onClick={() => setPanelOpen(!panelOpen)}>
              {panelOpen ? <PanelRightClose size={17} /> : <PanelRightOpen size={17} />} Assistant
            </button>
          </div>
          <div className="editor-body">
            <SpreadsheetView key={sheet.id} data={sheet} changes={proposal} focus={focus} saving={saving} canUndo={!!undo}
              status={saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved on this device'}
              onSave={() => void save()} onUndo={undoChanges} onClearFocus={() => setFocus(null)} onDataUpdate={update} />
            <aside className="assistant" aria-label="Sheet assistant" hidden={!panelOpen}>
              <div className="assistant-header"><Sparkles size={18} /> <strong>Sheet Assistant</strong></div>
              <nav className="assistant-tabs" aria-label="Assistant views">
                {(sheet.imageData ? ['Ask'] as const : ['Ask', 'Issues', 'Review'] as const).map((item) => <button key={item}
                  aria-pressed={panel === item} className={panel === item ? 'active' : ''}
                  onClick={() => setPanel(item)}>
                  {item}{item === 'Issues' && issueCount > 0 && <span>{issueCount}</span>}
                  {item === 'Review' && proposal.length > 0 && <span>{proposal.length}</span>}
                </button>)}
              </nav>
              <div className="panel-content" hidden={panel !== 'Ask'}>
                <ChatPanel key={sheet.id} sheet={sheet} demo={demo} onReview={review} onShowRows={(label, rows) => setFocus({ label, rows })} />
              </div>
              {panel === 'Issues' && <div className="panel-content panel-scroll">
                <div className="panel-intro"><span className="icon-badge"><ChartNoAxesColumnIncreasing size={18} /></span>
                  <h2>Data health</h2><p>{issueCount ? 'Review the rows flagged by these checks.' : 'No blank cells, repeated rows, or inconsistent labels were detected.'}</p></div>
                <div className="issue-list">{issues.map((issue) => <article key={issue.title} className="issue-card">
                  <div><strong>{issue.title}</strong><span className={issue.rows.length ? 'issue-count' : 'issue-ok'}>{issue.rows.length || <BadgeCheck size={17} />}</span></div>
                  <p>{issue.description}</p>
                  {!!issue.rows.length && <button onClick={() => setFocus({ label: issue.title, rows: issue.rows })}>Show rows</button>}
                </article>)}</div>
              </div>}
              {panel === 'Review' && <div className="panel-content">
                <ReviewView sheet={sheet} changes={proposal} onApprove={approve} onDiscard={() => { setChanges([]); setFocus(null); }}
                  onSelect={(row) => setFocus({ label: 'Proposed edits · row ' + (row + 1), rows: [row] })} />
              </div>}
            </aside>
          </div>
        </div>}
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, updated) => {
      setSession(updated);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div className="startup" role="status">Opening Sheet Workspace…</div>;
  if (session || demo) {
    const account = session?.user.id ?? 'demo';
    return <Workspace key={account} account={account} demo={!session} onExit={() => {
      if (session) void supabase.auth.signOut({ scope: 'local' });
      else setDemo(false);
    }} />;
  }
  return <LoginView onDemo={() => setDemo(true)} />;
}




import { type LucideIcon, FileSpreadsheet, FolderOpen, LayoutDashboard, LogOut, UploadCloud } from 'lucide-react';

type View = 'dashboard' | 'upload' | 'editor';

interface Props {
  view: View;
  hasFile: boolean;
  demo: boolean;
  onNavigate: (view: View) => void;
  onExit: () => void;
}

export default function Sidebar({ view, hasFile, demo, onNavigate, onExit }: Props) {
  const nav: { id: View; label: string; icon: LucideIcon }[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'upload', label: 'Import file', icon: UploadCloud },
    ...(hasFile ? [{ id: 'editor' as const, label: 'Open editor', icon: FolderOpen }] : []),
  ];
  return (
    <aside className="workspace-nav">
      <button className="brand" onClick={() => onNavigate('dashboard')} aria-label="Sheet Workspace home">
        <span><FileSpreadsheet size={19} /></span><b>Sheet Workspace</b>
      </button>
      <nav aria-label="Workspace navigation">
        {nav.map(({ id, label, icon: Icon }) => <button key={id} aria-label={label} title={label} aria-current={view === id ? 'page' : undefined}
          className={view === id ? 'active' : ''} onClick={() => onNavigate(id)}>
          <Icon size={18} /><span>{label}</span>
        </button>)}
      </nav>
      <button className="exit" title={demo ? 'Exit demo' : 'Sign out'} aria-label={demo ? 'Exit demo' : 'Sign out'} onClick={onExit}>
        <LogOut size={18} /><span>{demo ? 'Exit demo' : 'Sign out'}</span>
      </button>
    </aside>
  );
}


import { ArrowRight, FileSpreadsheet, FolderOpen, UploadCloud } from 'lucide-react';
import type { SheetData } from '../types';

interface Props {
  demo: boolean;
  files: { sheet: SheetData; savedAt: string }[];
  loading: boolean;
  onUpload: () => void;
  onSample: () => void;
  onOpen: (file: SheetData) => void;
}

const preview = [
  ['1001', 'North', '1,240'],
  ['1002', 'south → South', '2,100'],
  ['1003', 'West', '980'],
  ['1004', 'SOUTH → South', '1,520'],
];

export default function EmptyState({ demo, files, loading, onUpload, onSample, onOpen }: Props) {
  return (
    <div className="home">
      <section className="home-hero">
        <div>
          <h1>Clean up your data.<br />Review every change.</h1>
          <p>Open a spreadsheet, find data quality issues, and ask questions with answers you can trace back to the source rows.</p>
          <div className="home-actions">
            <button className="button primary" onClick={onUpload}><UploadCloud size={18} /> Open a file</button>
            <button className="button secondary" onClick={onSample}>Try a sample <ArrowRight size={16} /></button>
          </div>
          {demo && <small>Demo includes local calculations and sample edits. Sign in to ask custom questions.</small>}
        </div>
        <div className="sample-preview" aria-hidden="true">
          <div className="sample-heading"><FileSpreadsheet size={18} /><span>Sample Sales</span></div>
          <table><thead><tr><th>Order</th><th>Region</th><th>Revenue</th></tr></thead>
            <tbody>{preview.map(([order, region, revenue]) => <tr key={order}><td>{order}</td><td className={region.includes('→') ? 'proposed-cell' : ''}>{region}</td><td>{revenue}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="recent">
        <header><h2>Recent files</h2><span>Saved on this device</span></header>
        {loading ? <p>Loading recent files…</p> : !files.length ? <div className="recent-empty"><FolderOpen size={23} /><p>Saved files will appear here.</p></div> :
          <ul>{files.map(({ sheet, savedAt }) => <li key={sheet.id}>
            <button onClick={() => onOpen(sheet)}><span className="icon-badge"><FileSpreadsheet size={18} /></span><strong>{sheet.name}</strong>
              <time dateTime={savedAt}>{new Date(savedAt).toLocaleDateString()}</time><ArrowRight size={16} /></button>
          </li>)}</ul>}
      </section>
    </div>
  );
}

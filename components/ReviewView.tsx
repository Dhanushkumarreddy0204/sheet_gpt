import { ArrowRight, Check, Sparkles } from 'lucide-react';
import type { SheetData } from '../types';
import type { CellChange } from '../utils/sheetTools';

interface Props {
  sheet: SheetData;
  changes: CellChange[];
  onApprove: () => void;
  onDiscard: () => void;
  onSelect: (row: number) => void;
}

export default function ReviewView({ sheet, changes, onApprove, onDiscard, onSelect }: Props) {
  const rows = new Set(changes.map(({ row }) => row)).size;
  return (
    <div className="panel-scroll review-pane">
      <div className="panel-intro">
        <span className="icon-badge gold"><Sparkles size={18} /></span>
        <h2>{changes.length ? 'Review proposed edits' : 'No pending changes'}</h2>
        <p>{changes.length ? changes.length + ' cells across ' + rows + (rows === 1 ? ' row' : ' rows') : 'Proposed edits will appear here before they change the sheet.'}</p>
      </div>
      {!!changes.length && <>
        <div className="review-actions">
          <button className="button primary" onClick={onApprove}><Check size={16} /> Apply changes</button>
          <button className="button secondary" onClick={onDiscard}>Discard</button>
        </div>
        <div className="change-list">
          {changes.map(({ row, col, before, after }) => (
            <button key={row + ':' + col} className="change-card" onClick={() => onSelect(row)}>
              <small>Row {row + 1} · {sheet.columns[col]}</small>
              <span><del>{before === '' ? '(blank)' : before}</del><ArrowRight size={13} /><strong>{after === '' ? '(blank)' : after}</strong></span>
            </button>
          ))}
        </div>
      </>}
    </div>
  );
}

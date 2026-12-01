import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Plus, Save, Trash2, Undo2, X } from 'lucide-react';
import type { SheetData } from '../types';
import type { CellChange } from '../utils/sheetTools';
import ImageEditor from './ImageEditor';

export interface RowFocus {
  label: string;
  rows: number[];
}

interface Props {
  data: SheetData;
  changes: CellChange[];
  focus: RowFocus | null;
  status: string;
  saving: boolean;
  canUndo: boolean;
  onSave: () => void;
  onUndo: () => void;
  onClearFocus: () => void;
  onDataUpdate: (data: SheetData) => void;
}

const pageSize = 100;

export default function SpreadsheetView({
  data, changes, focus, status, saving, canUndo, onSave, onUndo, onClearFocus, onDataUpdate,
}: Props) {
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const locked = changes.length > 0;
  const indices = useMemo(() => focus ? [...new Set(focus.rows)].filter((row) => data.rows[row]).sort((a, b) => a - b) :
    data.rows.map((_, index) => index), [focus, data.rows]);
  const pages = Math.max(1, Math.ceil(indices.length / pageSize));
  const activePage = Math.min(page, pages - 1);
  const proposals = useMemo(() => new Map(changes.map((change) => [change.row + ':' + change.col, change])), [changes]);
  useEffect(() => { setPage(0); }, [data.id, focus]);

  const update = (partial: Partial<SheetData>) => {
    if (!locked) onDataUpdate({ ...data, ...partial, lastModified: new Date().toISOString() });
  };

  function editCell(row: number, col: number, value: string) {
    const rows = [...data.rows];
    rows[row] = [...rows[row]];
    rows[row][col] = { row, col, value };
    update({ rows });
  }

  function addRow() {
    const row = data.rows.length;
    update({ rows: [...data.rows, data.columns.map((_, col) => ({ row, col, value: '' }))] });
    onClearFocus();
    setPage(Math.floor(row / pageSize));
  }

  function addColumn() {
    const col = data.columns.length;
    update({
      columns: [...data.columns, 'Column ' + (col + 1)],
      rows: data.rows.map((line, row) => [...line, { row, col, value: '' }]),
    });
  }

  function removeRow(index: number) {
    update({ rows: data.rows.filter((_, row) => row !== index).map((line, row) =>
      line.map((cell) => ({ ...cell, row }))) });
    onClearFocus();
  }

  async function download() {
    setError('');
    setExporting(true);
    try {
      if (data.imageData) {
        const link = document.createElement('a');
        link.href = data.imageData;
        link.download = data.imageData.startsWith('data:image/jpeg;') ? data.name.replace(/\.[^.]+$/, '') + '.jpg' : data.name;
        link.click();
      } else {
        const XLSX = await import('xlsx');
        const worksheet = XLSX.utils.aoa_to_sheet([data.columns, ...data.rows.map((row) => row.map(({ value }) => value))]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
        XLSX.writeFile(workbook, data.name.replace(/\.[^.]+$/, '') + '_updated.xlsx');
      }
    } catch {
      setError('The file could not be downloaded.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="sheet">
      <header className="sheet-toolbar">
        <div>
          <h1 title={data.name}>{data.name}</h1>
          <p>{data.imageData ? 'Image' : data.rows.length + ' rows · ' + data.columns.length + ' columns'} <span>·</span> <span role="status">{status}</span></p>
        </div>
        <div className="toolbar-actions">
          <button className="button secondary" disabled={!canUndo || locked} onClick={onUndo}><Undo2 size={16} /> Undo</button>
          <button className="button secondary" disabled={saving || locked} onClick={onSave}><Save size={16} /> Save</button>
          <button className="button primary" disabled={exporting} onClick={() => void download()}><Download size={16} /> Download</button>
        </div>
      </header>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      {data.imageData ? <div className="image-workspace"><ImageEditor imageData={data.imageData} onSave={(imageData) => update({ imageData })} /></div> : <>
        <div className="sheet-strip">
          {focus ? <div className="source-filter"><span>{focus.label} · {indices.length} rows</span><button onClick={onClearFocus} aria-label="Clear row filter"><X size={16} /></button></div>
            : <span>{locked ? 'Preview mode · Gold cells contain proposed changes' : 'Sheet 1'}</span>}
          <div className="toolbar-actions">
            <button className="button quiet" disabled={locked || !data.columns.length} onClick={addRow}><Plus size={15} /> Row</button>
            <button className="button quiet" disabled={locked} onClick={addColumn}><Plus size={15} /> Column</button>
          </div>
        </div>
        <div className="grid-wrapper">
          <table className="sheet-grid">
            <thead><tr>
              <th scope="col" className="row-number">#</th>
              {data.columns.map((name, col) => <th scope="col" key={col}><input value={name} aria-label={'Column ' + (col + 1) + ' header'} readOnly={locked}
                onChange={(event) => update({ columns: data.columns.map((item, index) => index === col ? event.target.value : item) })} /></th>)}
              <th scope="col" className="row-action"><span className="sr-only">Actions</span></th>
            </tr></thead>
            <tbody>
              {indices.slice(activePage * pageSize, (activePage + 1) * pageSize).map((row) => (
                <tr key={row}>
                  <th scope="row" className="row-number">{row + 1}</th>
                  {data.columns.map((column, col) => {
                    const change = proposals.get(row + ':' + col);
                    const value = data.rows[row][col]?.value ?? '';
                    return <td key={col} className={change ? 'proposed-cell' : undefined}>
                      {change ? <div className="cell-diff"><del>{value === '' ? '(blank)' : value}</del><b>{change.after === '' ? '(blank)' : change.after}</b></div>
                        : <input value={value} aria-label={column + ', row ' + (row + 1)} readOnly={locked}
                          onChange={(event) => editCell(row, col, event.target.value)} />}
                    </td>;
                  })}
                  <td className="row-action"><button disabled={locked} aria-label={'Delete row ' + (row + 1)} onClick={() => removeRow(row)}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!indices.length && <p className="empty-grid">There are no rows to show.</p>}
        </div>
        {pages > 1 && <footer className="sheet-pagination">
          <button aria-label="Previous rows" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}><ArrowLeft size={16} /></button>
          <span>Page {activePage + 1} of {pages}</span>
          <button aria-label="Next rows" disabled={activePage + 1 === pages} onClick={() => setPage(activePage + 1)}><ArrowRight size={16} /></button>
        </footer>}
      </>}
    </div>
  );
}

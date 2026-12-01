import { useRef, useState } from 'react';
import { ArrowLeft, FileSpreadsheet, UploadCloud } from 'lucide-react';
import Papa from 'papaparse';
import type { Cell, SheetData } from '../types';

interface Props {
  onBack: () => void;
  onFileReady: (data: SheetData) => void;
}

function parseRecords(input: unknown): { columns: string[]; rows: Cell[][] } {
  if (!Array.isArray(input) || input.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
    throw new Error('The file must contain an array of records.');
  }
  const columns = [...new Set(input.flatMap((item) => Object.keys(item)))];
  return {
    columns,
    rows: input.map((record, row) => columns.map((name, col) => {
      const value = Object.hasOwn(record, name) ? record[name] : '';
      return { row, col, value: typeof value === 'number' ? value : value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '') };
    })),
  };
}

export default function UploadView({ onBack, onFileReady }: Props) {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const processing = useRef(false);

  async function open(file: File) {
    if (processing.current) return;
    processing.current = true;
    setBusy(true);
    setError('');
    try {
      const sheet: SheetData = {
        id: crypto.randomUUID(), name: file.name, columns: [], rows: [], lastModified: new Date().toISOString(),
      };
      const name = file.name.toLowerCase();
      if (name.endsWith('.csv') || file.type === 'text/csv') {
        const result = Papa.parse(await file.text(), { header: true, skipEmptyLines: true });
        if (result.errors.some((item) => item.type !== 'Delimiter')) throw new Error('Check the CSV headers and row lengths.');
        const parsed = parseRecords(result.data);
        Object.assign(sheet, parsed, { columns: result.meta.fields ?? parsed.columns });
      } else if (/\.(xlsx|xls)$/.test(name) || /sheet|excel/.test(file.type)) {
        const XLSX = await import('xlsx');
        const book = XLSX.read(await file.arrayBuffer());
        if (!book.SheetNames.length) throw new Error('The workbook has no worksheets.');
        const [header, ...lines] = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[book.SheetNames[0]], { header: 1 });
        if (!header) throw new Error('The first worksheet is empty.');
        const width = lines.reduce((max, row) => Math.max(max, row.length), header.length);
        sheet.columns = Array.from({ length: width }, (_, col) => String(header[col] ?? 'Column ' + (col + 1)));
        sheet.rows = lines.map((line, row) => sheet.columns.map((_, col) => ({
          row, col, value: typeof line[col] === 'number' ? line[col] : String(line[col] ?? ''),
        })));
      } else if (name.endsWith('.json') || file.type === 'application/json') {
        Object.assign(sheet, parseRecords(JSON.parse(await file.text())));
      } else if (file.type.startsWith('image/')) {
        sheet.imageData = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('The image could not be read.'));
          reader.readAsDataURL(file);
        });
      } else {
        throw new Error('Choose a CSV, Excel, JSON, or image file.');
      }
      onFileReady(sheet);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The file could not be opened.');
    } finally {
      processing.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="import-view">
      <button className="button secondary" onClick={onBack} disabled={busy}><ArrowLeft size={16} /> Back</button>
      <h1>Open a file</h1>
      <p>CSV, Excel, JSON, or an image. Files are read in your browser.</p>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      <div className={'drop-target' + (dragging ? ' dragging' : '')}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) void open(file);
        }}>
        <span className="icon-badge gold"><FileSpreadsheet size={20} /></span>
        <h2>{busy ? 'Opening your file…' : 'Drag a file here'}</h2>
        <button className="button primary" disabled={busy} onClick={() => input.current?.click()}><UploadCloud size={17} /> Browse files</button>
        <input ref={input} type="file" hidden accept=".csv,.xls,.xlsx,.json,image/*" onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void open(file);
        }} />
      </div>
    </section>
  );
}

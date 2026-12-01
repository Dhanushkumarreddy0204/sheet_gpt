import type { SheetData } from '../types';

interface SavedFile {
  key: [string, string];
  sheet: SheetData;
  savedAt: string;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sheetgpt-workspace', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('files', { keyPath: 'key' });

    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('files', mode);
      const request = run(transaction.objectStore('files'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('File storage was interrupted.'));
    });
  } finally {
    db.close();
  }
}

export async function saveFile(workspace: string, sheet: SheetData): Promise<void> {
  const file: SavedFile = { key: [workspace, sheet.id], sheet, savedAt: new Date().toISOString() };
  await transact('readwrite', (store) => store.put(file));
}

export async function listFiles(workspace: string): Promise<SavedFile[]> {
  const keyRange = IDBKeyRange.bound([workspace, ''], [workspace, []], false, true);
  const files = await transact<SavedFile[]>('readonly', (store) => store.getAll(keyRange));
  return files.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}


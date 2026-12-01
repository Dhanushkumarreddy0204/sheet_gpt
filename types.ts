export type ViewState = 'login' | 'dashboard' | 'upload';

export interface User {
  id: string;
  email: string;
}

export interface Cell {
  row: number;
  col: number;
  value: string | number;
  isModified?: boolean;
  originalValue?: string | number;
}

export interface SheetData {
  id: string; // Database ID
  name: string;
  columns: string[];
  rows: Cell[][];
  lastModified: string;
  fileId?: string; // Reference to file table
  imageData?: string; // Base64 string for image files
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isThinking?: boolean;
  fileId?: string;
}

export interface FileItem {
  id: string;
  name: string;
  size: string;
  type: string;
  date: string;
}

export interface AppState {
    user: User | null;
    currentFile: SheetData | null;
    files: FileItem[];
}
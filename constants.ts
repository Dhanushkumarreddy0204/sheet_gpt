import { FileItem, SheetData } from "./types";

export const MOCK_FILES: FileItem[] = [
  { id: '1', name: 'Q3_Financial_Projections.xlsx', size: '2.4 MB', type: 'Spreadsheet', date: '2 mins ago' },
  { id: '2', name: 'Customer_Acquisition_2024.csv', size: '856 KB', type: 'CSV', date: '1 hour ago' },
  { id: '3', name: 'Employee_Churn_Analysis.xlsx', size: '1.2 MB', type: 'Spreadsheet', date: 'Yesterday' },
  { id: '4', name: 'Marketing_Budget_Allocation.xlsx', size: '3.1 MB', type: 'Spreadsheet', date: '2 days ago' },
];

export const MOCK_SHEET_DATA: SheetData = {
  id: 'sheet-1',
  name: 'Q3 Financial Projections',
  lastModified: 'Just now',
  columns: ['Metric', 'Jan 2024', 'Feb 2024', 'Mar 2024', 'Q1 Total', 'Growth %'],
  rows: [
    [
      { row: 0, col: 0, value: 'Revenue' },
      { row: 0, col: 1, value: '$125,000' },
      { row: 0, col: 2, value: '$132,000' },
      { row: 0, col: 3, value: '$145,000' },
      { row: 0, col: 4, value: '$402,000' },
      { row: 0, col: 5, value: '+15%' },
    ],
    [
      { row: 1, col: 0, value: 'COGS' },
      { row: 1, col: 1, value: '$45,000' },
      { row: 1, col: 2, value: '$48,000' },
      { row: 1, col: 3, value: '$52,000' },
      { row: 1, col: 4, value: '$145,000' },
      { row: 1, col: 5, value: '+8%' },
    ],
    [
      { row: 2, col: 0, value: 'Gross Profit' },
      { row: 2, col: 1, value: '$80,000' },
      { row: 2, col: 2, value: '$84,000' },
      { row: 2, col: 3, value: '$93,000' },
      { row: 2, col: 4, value: '$257,000' },
      { row: 2, col: 5, value: '+18%' },
    ],
    [
      { row: 3, col: 0, value: 'OpEx' },
      { row: 3, col: 1, value: '$30,000' },
      { row: 3, col: 2, value: '$32,000' },
      { row: 3, col: 3, value: '$35,000' },
      { row: 3, col: 4, value: '$97,000' },
      { row: 3, col: 5, value: '+12%' },
    ],
    [
      { row: 4, col: 0, value: 'Net Income' },
      { row: 4, col: 1, value: '$50,000' },
      { row: 4, col: 2, value: '$52,000' },
      { row: 4, col: 3, value: '$58,000' },
      { row: 4, col: 4, value: '$160,000' },
      { row: 4, col: 5, value: '+22%' },
    ],
  ]
};
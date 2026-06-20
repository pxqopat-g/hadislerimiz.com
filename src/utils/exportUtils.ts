import { saveAs } from 'file-saver';
import Papa from 'papaparse';

export function exportToCSV<T>(data: T[], filename: string) {
  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, `${filename}.csv`);
}

export function exportToJSON<T>(data: T[], filename: string) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  saveAs(blob, `${filename}.json`);
}

export function exportToTXT<T>(data: T[], filename: string) {
  const text = data.map(item => Object.values(item).join('\t')).join('\n');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
  saveAs(blob, `${filename}.txt`);
}
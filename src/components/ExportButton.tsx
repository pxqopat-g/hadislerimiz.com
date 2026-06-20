import React from 'react';
import { Download } from 'lucide-react';

interface ExportButtonProps {
  onExport: () => void;
  format: string;
}

export function ExportButton({ onExport, format }: ExportButtonProps) {
  return (
    <button
      onClick={onExport}
      className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
    >
      <Download className="w-4 h-4" />
      {format.toUpperCase()}
    </button>
  );
}
import React, { useEffect, useState } from 'react';
import { BookOpen, RefreshCw, Upload, DatabaseBackup } from 'lucide-react';
import { getQuranImportStatus, runQuranImport, runQuranRestore, type QuranImportStatus } from '../../services/adminService';

const STAGING_LABELS: Record<string, string> = {
  quran_text: 'Arapça (quran_text)',
  tr_diyanet: 'Diyanet meal (tr_diyanet)',
  tr_yazir: 'Elmalılı meal (tr_yazir)',
};

export function QuranImportManager() {
  const [status, setStatus] = useState<QuranImportStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setStatus(await getQuranImportStatus());
    } catch {
      setError('Durum bilgisi alınamadı.');
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleImport = async () => {
    if (!confirm('Staging tablolardan Kur\'an verisi import edilsin mi?')) return;
    setImporting(true);
    setLogs([]);
    setError(null);
    try {
      const result = await runQuranImport();
      setLogs(result.logs);
      setStatus(result.status ?? (await getQuranImportStatus()));
    } catch (e) {
      const err = e as { logs?: string[]; message?: string };
      if (err.logs?.length) setLogs(err.logs);
      setError(err.message ?? 'Import başarısız.');
    } finally {
      setImporting(false);
    }
  };

  const handleRestore = async () => {
    if (!confirm("114 sure ve tüm ayetler api.alquran.cloud üzerinden geri yüklensin mi? Bu işlem birkaç dakika sürebilir.")) return;
    setRestoring(true);
    setLogs([]);
    setError(null);
    try {
      const result = await runQuranRestore();
      setLogs(result.logs);
      setStatus(result.status ?? (await getQuranImportStatus()));
    } catch (e) {
      const err = e as { logs?: string[]; message?: string };
      if (err.logs?.length) setLogs(err.logs);
      setError(err.message ?? 'Geri yükleme başarısız.');
    } finally {
      setRestoring(false);
    }
  };

  if (loading) {
    return <p className="text-gray-500 text-sm">Yükleniyor...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow p-6 border border-amber-100">
        <div className="flex items-start gap-3 mb-4">
          <BookOpen className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Kur'an Veri Importu</h2>
            <p className="text-sm text-gray-600 mt-1">
              phpMyAdmin&apos;de import ettiğiniz staging tablolarından (<code className="text-xs bg-gray-100 px-1 rounded">quran_text</code>,{' '}
              <code className="text-xs bg-gray-100 px-1 rounded">tr_diyanet</code>,{' '}
              <code className="text-xs bg-gray-100 px-1 rounded">tr_yazir</code>) normalize tablolara aktarır.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>
        )}

        {status && (
          <div className="grid sm:grid-cols-2 gap-4 mb-6 text-sm">
            <div className="rounded-lg bg-amber-50 p-4 space-y-1">
              <p><strong>Sure:</strong> {status.surah_count} / 114</p>
              <p><strong>Ayet:</strong> {status.verse_count}</p>
              <p><strong>Meal tanımı:</strong> {status.translation_count}</p>
              <p><strong>Meal satırı:</strong> {status.verse_translation_count}</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-4 space-y-2">
              <p className="font-medium text-gray-800">Staging tablolar</p>
              {Object.entries(status.staging).map(([key, val]) => (
                <p key={key} className={val.exists ? 'text-green-700' : 'text-gray-500'}>
                  {STAGING_LABELS[key] ?? key}:{' '}
                  {val.exists ? `${val.rows.toLocaleString('tr-TR')} satır` : 'yok'}
                </p>
              ))}
            </div>
          </div>
        )}

        {!status?.has_translations_schema && (
          <p className="text-amber-800 text-sm mb-4 bg-amber-50 p-3 rounded-lg">
            <code>007_quran_translations.sql</code> migration henüz çalıştırılmamış görünüyor.
          </p>
        )}

        {status && status.surah_count < 114 && (
          <p className="text-amber-800 text-sm mb-4 bg-amber-50 p-3 rounded-lg">
            Import için <strong>114 sure</strong> kaydı gerekli (şu an {status.surah_count}).
            Staging tablolarınız yoksa veya eksikse <strong>Kur&apos;an Verisini Geri Yükle</strong> butonunu kullanın.
          </p>
        )}

        {status && status.verse_count < 6000 && status.surah_count >= 114 && (
          <p className="text-amber-800 text-sm mb-4 bg-amber-50 p-3 rounded-lg">
            Sure kayıtları mevcut ancak ayet sayısı düşük ({status.verse_count}). Ayetleri geri yüklemek için restore kullanın.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRestore}
            disabled={restoring || importing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <DatabaseBackup className="w-4 h-4" />
            {restoring ? 'Geri yükleniyor...' : "Kur'an Verisini Geri Yükle"}
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={importing || restoring || !status?.can_import}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload className="w-4 h-4" />
            {importing ? 'Import ediliyor...' : 'Staging Import'}
          </button>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading || importing || restoring}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 text-sm hover:bg-gray-50"
          >
            <RefreshCw className="w-4 h-4" />
            Yenile
          </button>
        </div>
      </div>

      {logs.length > 0 && (
        <div className="bg-gray-900 text-green-400 rounded-xl p-4 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
          {logs.join('\n')}
        </div>
      )}
    </div>
  );
}

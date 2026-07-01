import React, { useEffect, useState } from 'react';
import { AlertTriangle, Play, RefreshCw, Terminal, Wrench } from 'lucide-react';
import {
  getMaintenanceStatus,
  runMaintenanceTask,
  type MaintenanceStatus,
  type MaintenanceTask,
} from '../../services/adminService';

const DANGER_STYLES: Record<string, string> = {
  low: 'bg-green-50 text-green-800 border-green-200',
  medium: 'bg-amber-50 text-amber-800 border-amber-200',
  high: 'bg-red-50 text-red-800 border-red-200',
};

const DANGER_LABELS: Record<string, string> = {
  low: 'Düşük risk',
  medium: 'Orta risk',
  high: 'Yüksek risk',
};

function TaskCard({
  task,
  running,
  onRun,
}: {
  task: MaintenanceTask;
  running: boolean;
  onRun: (task: MaintenanceTask, options: Record<string, boolean>) => void;
}) {
  const [applyDb, setApplyDb] = useState(true);
  const [updateContent, setUpdateContent] = useState(false);
  const [dryRun, setDryRun] = useState(false);

  const handleRun = () => {
    const options: Record<string, boolean> = {};
    if (task.id === 'sync-from-ks') {
      options.apply_db = applyDb;
      options.update_content = updateContent;
    }
    if (task.id === 'cleanup-empty-tags') {
      options.dry_run = dryRun;
    }
    onRun(task, options);
  };

  return (
    <div className="rounded-xl border border-amber-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{task.name}</h3>
          <p className="text-sm text-gray-600 mt-1">{task.description}</p>
        </div>
        <span
          className={`text-xs font-medium px-2.5 py-1 rounded-full border ${DANGER_STYLES[task.danger] ?? DANGER_STYLES.medium}`}
        >
          {DANGER_LABELS[task.danger] ?? task.danger}
        </span>
      </div>

      <p className="text-xs text-gray-500 font-mono mb-4">
        CLI: <code className="bg-gray-100 px-1 rounded">{task.script}</code>
      </p>

      {task.id === 'sync-from-ks' && task.ks_path && (
        <p className="text-xs text-gray-600 mb-3">
          ks.txt: <code className="bg-gray-100 px-1 rounded break-all">{task.ks_path}</code>
        </p>
      )}

      {task.id === 'sync-from-ks' && (
        <div className="flex flex-wrap gap-4 mb-4 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={applyDb}
              onChange={(e) => setApplyDb(e.target.checked)}
              className="theme-checkbox"
            />
            MySQL&apos;e uygula
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={updateContent}
              onChange={(e) => setUpdateContent(e.target.checked)}
              className="theme-checkbox"
            />
            Hadis metnini de güncelle
          </label>
        </div>
      )}

      {task.id === 'cleanup-empty-tags' && (
        <div className="flex flex-wrap gap-4 mb-4 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
              className="theme-checkbox"
            />
            Önizleme (silmeden)
          </label>
        </div>
      )}

      {!task.can_run && task.blocked_reason && (
        <div className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 rounded-lg p-3 mb-4">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{task.blocked_reason}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleRun}
        disabled={running || !task.can_run}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Play className="w-4 h-4" />
        {running ? 'Çalışıyor...' : 'Çalıştır'}
      </button>
    </div>
  );
}

export function MaintenanceManager() {
  const [status, setStatus] = useState<MaintenanceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<Record<string, unknown> | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setStatus(await getMaintenanceStatus());
    } catch {
      setError('Bakım durumu alınamadı.');
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRun = async (task: MaintenanceTask, options: Record<string, boolean>) => {
    const confirmMessages: Record<string, string> = {
      'generate-sitemap': 'Sitemap ve robots.txt üretilsin mi?',
      'rebuild-narrator-links': 'Nakleden etiket bağlantıları yeniden oluşturulsun mu?',
      'fix-narrator-honorifics': 'Nakleden unvanları düzeltilsin mi?',
      'cleanup-empty-tags': options.dry_run
        ? 'Boş nakleden ve kaynaklar listelensin mi? (silme yapılmayacak)'
        : 'Hadis bağlantısı olmayan boş nakleden ve kaynak etiketleri silinsin mi?',
      'sync-from-ks': options.apply_db
        ? 'ks.txt senkronu çalıştırılsın ve MySQL güncellensin mi?'
        : 'ks.txt senkronu yalnızca export dosyalarına yazılsın mı?',
    };

    if (!confirm(confirmMessages[task.id] ?? `"${task.name}" çalıştırılsın mı?`)) {
      return;
    }

    setRunningTaskId(task.id);
    setLogs([]);
    setError(null);
    setLastSummary(null);

    try {
      const result = await runMaintenanceTask(task.id, options);
      setLogs(result.logs);
      setLastSummary(result.summary);
      if (result.status) {
        setStatus(result.status);
      } else {
        await load();
      }
    } catch (e) {
      const err = e as { logs?: string[]; message?: string };
      if (err.logs?.length) setLogs(err.logs);
      setError(err.message ?? 'İşlem başarısız.');
    } finally {
      setRunningTaskId(null);
    }
  };

  if (loading) {
    return <p className="text-gray-500 text-sm">Yükleniyor...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow p-6 border border-amber-100">
        <div className="flex items-start gap-3 mb-4">
          <Wrench className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Bakım İşlemleri</h2>
            <p className="text-sm text-gray-600 mt-1">
              Sunucudaki <code className="text-xs bg-gray-100 px-1 rounded">api/database/</code> CLI
              scriptlerinin panel üzerinden çalıştırılması. Uzun süren işlemlerde sayfayı kapatmayın.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>
        )}

        {status?.environment && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4 text-sm">
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-gray-500 text-xs">Export hadis</p>
              <p className="font-medium">{status.environment.hadith_export_count.toLocaleString('tr-TR')}</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-gray-500 text-xs">Export etiket</p>
              <p className="font-medium">{status.environment.tag_export_count.toLocaleString('tr-TR')}</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-gray-500 text-xs">ks.txt</p>
              <p className={`font-medium ${status.environment.ks_txt_exists ? 'text-green-700' : 'text-amber-700'}`}>
                {status.environment.ks_txt_exists ? 'Mevcut' : 'Bulunamadı'}
              </p>
            </div>
            {status.environment.empty_tags_preview && (
              <div className="rounded-lg bg-gray-50 p-3 sm:col-span-2 lg:col-span-3">
                <p className="text-gray-500 text-xs">Temizlenebilir boş etiketler</p>
                <p className="font-medium text-sm">
                  {status.environment.empty_tags_preview.narrators.toLocaleString('tr-TR')} nakleden ·{' '}
                  {status.environment.empty_tags_preview.books.toLocaleString('tr-TR')} kitap ·{' '}
                  {status.environment.empty_tags_preview.collections.toLocaleString('tr-TR')} koleksiyon
                </p>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading || runningTaskId !== null}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 text-sm hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4" />
          Yenile
        </button>
      </div>

      <div className="grid gap-4">
        {status?.tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            running={runningTaskId === task.id}
            onRun={handleRun}
          />
        ))}
      </div>

      {lastSummary && Object.keys(lastSummary).length > 0 && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm">
          <p className="font-medium text-amber-900 mb-2">Sonuç özeti</p>
          <pre className="text-xs text-amber-800 whitespace-pre-wrap font-mono">
            {JSON.stringify(lastSummary, null, 2)}
          </pre>
        </div>
      )}

      {logs.length > 0 && (
        <div className="bg-gray-900 text-green-400 rounded-xl p-4 font-mono text-xs overflow-x-auto">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <Terminal className="w-4 h-4" />
            Çıktı
          </div>
          <pre className="whitespace-pre-wrap">{logs.join('\n')}</pre>
        </div>
      )}
    </div>
  );
}

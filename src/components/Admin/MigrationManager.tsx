import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, Play, RefreshCw, Terminal } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  getMigrationsStatus,
  runMigration,
  type MigrationsStatus,
  type SchemaMigration,
} from '../../services/adminService';

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('tr-TR');
}

function MigrationRow({
  migration,
  running,
  canRun,
  onRun,
}: {
  migration: SchemaMigration;
  running: boolean;
  canRun: boolean;
  onRun: (filename: string) => void;
}) {
  return (
    <tr className="border-t border-gray-100">
      <td className="px-4 py-3 font-mono text-sm text-gray-800">{migration.filename}</td>
      <td className="px-4 py-3">
        {migration.applied ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Çalıştırıldı
          </span>
        ) : (
          <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
            Bekliyor
          </span>
        )}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">
        {formatDate(migration.applied_at)}
      </td>
      <td className="px-4 py-3 text-right">
        {!migration.applied && (
          <button
            type="button"
            disabled={!canRun || running}
            onClick={() => onRun(migration.filename)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-600 text-white hover:bg-amber-500 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? 'Çalışıyor…' : 'Çalıştır'}
          </button>
        )}
      </td>
    </tr>
  );
}

export function MigrationManager() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  const [status, setStatus] = useState<MigrationsStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningFile, setRunningFile] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      setStatus(await getMigrationsStatus());
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRun = async (filename: string) => {
    if (!isSuperAdmin) return;
    if (!window.confirm(`"${filename}" migration dosyasını çalıştırmak istediğinize emin misiniz?`)) {
      return;
    }

    setRunningFile(filename);
    setLogs([]);

    const result = await runMigration(filename);
    setLogs(result.logs);
    if (result.migrations.length > 0) {
      setStatus((prev) =>
        prev ? { ...prev, migrations: result.migrations } : { migrations: result.migrations, migrations_dir: 'api/database/migrations' }
      );
    } else {
      await load();
    }
    setRunningFile(null);
  };

  const pendingCount = status?.migrations.filter((m) => !m.applied).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-900 space-y-1">
          <p className="font-medium">Yalnızca api/database/migrations/ dosyaları</p>
          <p>
            Bu sayfa serbest SQL çalıştırmaz; whitelist&apos;teki migration dosyalarını tek tek uygular.
            Çalıştırma yetkisi yalnızca <strong>süper admin</strong> kullanıcılardadır.
          </p>
          {!isSuperAdmin && (
            <p className="text-amber-800">
              Hesabınız admin olsa bile migration çalıştıramazsınız; listeyi görüntüleyebilirsiniz.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={load}
          disabled={loading || runningFile !== null}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Yenile
        </button>
        {status && (
          <span className="text-sm text-gray-600">
            <Database className="w-4 h-4 inline mr-1 text-amber-600" />
            {status.migrations_dir} — {pendingCount} bekleyen
          </span>
        )}
      </div>

      {loading ? (
        <p className="text-gray-500 text-sm">Migration listesi yükleniyor…</p>
      ) : !status ? (
        <p className="text-red-600 text-sm">Migration listesi yüklenemedi.</p>
      ) : (
        <div className="bg-white border border-amber-100 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-left min-w-[640px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-xs font-medium text-gray-600 uppercase">Dosya</th>
                <th className="px-4 py-3 text-xs font-medium text-gray-600 uppercase">Durum</th>
                <th className="px-4 py-3 text-xs font-medium text-gray-600 uppercase">Tarih</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {status.migrations.map((migration) => (
                <MigrationRow
                  key={migration.filename}
                  migration={migration}
                  running={runningFile === migration.filename}
                  canRun={isSuperAdmin === true}
                  onRun={handleRun}
                />
              ))}
            </tbody>
          </table>
          {status.migrations.length === 0 && (
            <p className="px-4 py-8 text-center text-gray-500 text-sm">Migration dosyası bulunamadı.</p>
          )}
        </div>
      )}

      {logs.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-gray-900 text-gray-100 p-4">
          <div className="flex items-center gap-2 text-sm font-medium mb-3">
            <Terminal className="w-4 h-4" />
            Çıktı
          </div>
          <pre className="text-xs whitespace-pre-wrap font-mono leading-relaxed max-h-64 overflow-y-auto">
            {logs.join('\n')}
          </pre>
        </div>
      )}
    </div>
  );
}

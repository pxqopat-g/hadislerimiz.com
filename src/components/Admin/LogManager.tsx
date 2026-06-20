import React, { useEffect, useState } from 'react';
import { getSystemLogs, updateSystemLog } from '../../services/adminService';
import type { SystemLog } from '../../types/api';

export function LogManager() {
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [status, setStatus] = useState('unresolved');

  const load = async () => {
    const data = (await getSystemLogs(status || undefined)) as SystemLog[];
    setLogs(data);
  };

  useEffect(() => {
    load();
  }, [status]);

  return (
    <div className="space-y-4">
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="border rounded px-3 py-2">
        <option value="">Tümü</option>
        <option value="unresolved">Çözülmemiş</option>
        <option value="resolved">Çözülmüş</option>
      </select>

      <div className="space-y-3">
        {logs.map((log) => (
          <div key={log.id} className="bg-white rounded-xl shadow p-4 text-sm">
            <div className="flex justify-between mb-2">
              <span className="font-medium text-red-700">{log.error_message}</span>
              <span className="text-xs text-gray-500">{log.status}</span>
            </div>
            {log.url && <p className="text-gray-500 mb-1">URL: {log.url}</p>}
            {log.error_stack && (
              <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto mb-2">{log.error_stack}</pre>
            )}
            {log.status === 'unresolved' && (
              <button
                onClick={() => updateSystemLog(log.id, { status: 'resolved' }).then(load)}
                className="bg-green-600 text-white px-3 py-1 rounded text-xs"
              >
                Çözüldü olarak işaretle
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

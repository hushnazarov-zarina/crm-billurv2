import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

interface AuditLog {
  id: string;
  event_type: string;
  user_id: string | null;
  username: string | null;
  resource_type: string | null;
  resource_id: string | null;
  action: string | null;
  before_value: any;
  after_value: any;
  metadata: any;
  ip_address: string | null;
  user_agent: string | null;
  at: string;
}

interface EventTypeStat {
  event_type: string;
  count: number;
}

export default function AuditPage() {
  const [eventTypeFilter, setEventTypeFilter] = useState('');
  const [resourceTypeFilter, setResourceTypeFilter] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: types } = useQuery<EventTypeStat[]>({
    queryKey: ['audit', 'event-types'],
    queryFn: () => api.get('/api/audit/event-types')
  });

  const { data, isLoading } = useQuery<AuditLog[]>({
    queryKey: ['audit', eventTypeFilter, resourceTypeFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (eventTypeFilter)    qs.set('event_type', eventTypeFilter);
      if (resourceTypeFilter) qs.set('resource_type', resourceTypeFilter);
      qs.set('limit', '200');
      return api.get(`/api/audit?${qs.toString()}`);
    }
  });

  return (
    <div className="p-6">
      <h1 className="text-xl font-extrabold mb-4">📜 Audit log</h1>

      <div className="card mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="label">Event turi</label>
            <select className="input text-sm" value={eventTypeFilter}
                    onChange={e => setEventTypeFilter(e.target.value)}>
              <option value="">Barchasi</option>
              {types?.map(t => (
                <option key={t.event_type} value={t.event_type}>
                  {t.event_type} ({t.count})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Resource turi</label>
            <input className="input text-sm" value={resourceTypeFilter}
                   onChange={e => setResourceTypeFilter(e.target.value)}
                   placeholder="masalan: order, client, worker" />
          </div>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Audit log topilmadi</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Event</th>
                <th className="text-left py-2 px-2">User</th>
                <th className="text-left py-2 px-2">Resource</th>
                <th className="text-left py-2 px-2">Action</th>
                <th className="text-left py-2 px-2">IP</th>
                <th className="py-2 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.map(a => (
                <FragmentRow key={a.id} log={a}
                             open={expanded === a.id}
                             onToggle={() => setExpanded(expanded === a.id ? null : a.id)} />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function FragmentRow({
  log, open, onToggle,
}: { log: AuditLog; open: boolean; onToggle: () => void }) {
  const hasDetails = log.before_value || log.after_value || log.metadata;
  return (
    <>
      <tr className="border-b border-slate-100 hover:bg-slate-50">
        <td className="py-2 px-2 text-xs text-slate-500 whitespace-nowrap font-mono">
          {new Date(log.at).toLocaleString('uz-UZ', { hour12: false })}
        </td>
        <td className="py-2 px-2 text-xs">
          <span className="badge bg-blue-100 text-blue-800">{log.event_type}</span>
        </td>
        <td className="py-2 px-2 text-xs">{log.username || '—'}</td>
        <td className="py-2 px-2 text-xs">
          {log.resource_type && <div className="text-slate-700">{log.resource_type}</div>}
          {log.resource_id && (
            <div className="font-mono text-slate-400 text-[10px]">{log.resource_id}</div>
          )}
        </td>
        <td className="py-2 px-2 text-xs">{log.action || '—'}</td>
        <td className="py-2 px-2 text-xs text-slate-500 font-mono">{log.ip_address || '—'}</td>
        <td className="py-2 px-2 text-xs text-right">
          {hasDetails && (
            <button onClick={onToggle} className="text-blue-600 hover:text-blue-800">
              {open ? '▼' : '▶'}
            </button>
          )}
        </td>
      </tr>
      {open && hasDetails && (
        <tr className="bg-slate-50">
          <td colSpan={7} className="py-3 px-4">
            <div className="space-y-2 text-xs">
              {log.before_value && (
                <div>
                  <div className="font-bold text-red-700 mb-1">Oldin:</div>
                  <pre className="bg-white p-2 rounded border border-slate-200 overflow-x-auto">
                    {JSON.stringify(log.before_value, null, 2)}
                  </pre>
                </div>
              )}
              {log.after_value && (
                <div>
                  <div className="font-bold text-green-700 mb-1">Keyin:</div>
                  <pre className="bg-white p-2 rounded border border-slate-200 overflow-x-auto">
                    {JSON.stringify(log.after_value, null, 2)}
                  </pre>
                </div>
              )}
              {log.metadata && (
                <div>
                  <div className="font-bold text-slate-700 mb-1">Metadata:</div>
                  <pre className="bg-white p-2 rounded border border-slate-200 overflow-x-auto">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

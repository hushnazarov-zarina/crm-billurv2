import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

interface Box {
  uid: string;
  box_num: string;
  zakaz: string;
  order_id: string | null;
  order_code: string | null;
  type: string;
  kg: number;
  status: string;
  model: string | null;
  color: string | null;
  sizes: any;
  created_by_name: string | null;
  created_at: string;
  created_date: string | null;
}

interface StatStat {
  status: string;
  count: number;
  total_kg: number;
}

const STATUS_LABELS: Record<string, string> = {
  packed: "Bog'landi", warehouse: 'Omborda', shipping: "Yo'lda", shipped: 'Yetkazildi'
};
const STATUS_COLORS: Record<string, string> = {
  packed:    'bg-amber-100 text-amber-800',
  warehouse: 'bg-blue-100 text-blue-800',
  shipping:  'bg-purple-100 text-purple-800',
  shipped:   'bg-green-100 text-green-800'
};

export default function BoxesPage() {
  const [statusFilter, setStatusFilter] = useState('packed');

  const { data: stats } = useQuery<StatStat[]>({
    queryKey: ['boxes', 'stats'],
    queryFn: () => api.get('/api/boxes/_stats/by-status'),
    refetchInterval: 30000
  });

  const { data, isLoading } = useQuery<Box[]>({
    queryKey: ['boxes', statusFilter],
    queryFn: () => api.get(`/api/boxes${statusFilter ? `?status=${statusFilter}` : ''}`)
  });

  return (
    <div className="p-6">
      <h1 className="text-xl font-extrabold mb-4">📦 BoxApp</h1>

      {stats && stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          {stats.map(s => (
            <button
              key={s.status}
              onClick={() => setStatusFilter(s.status)}
              className={
                'card text-left transition border-l-4 ' +
                (statusFilter === s.status ? 'border-primary ring-2 ring-primary/20' : 'border-slate-300')
              }
            >
              <div className="text-xs text-slate-500 uppercase font-semibold">
                {STATUS_LABELS[s.status] || s.status}
              </div>
              <div className="text-2xl font-extrabold mt-1">{s.count}</div>
              <div className="text-xs text-slate-500 mt-1">
                {Number(s.total_kg).toFixed(1)} kg
              </div>
            </button>
          ))}
          <button
            onClick={() => setStatusFilter('')}
            className={
              'card text-left transition border-l-4 ' +
              (statusFilter === '' ? 'border-primary ring-2 ring-primary/20' : 'border-slate-300')
            }
          >
            <div className="text-xs text-slate-500 uppercase font-semibold">Barchasi</div>
            <div className="text-2xl font-extrabold mt-1">
              {stats.reduce((a, b) => a + b.count, 0)}
            </div>
          </button>
        </div>
      )}

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Box yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">UID</th>
                <th className="text-left py-2 px-2">Zakaz / №</th>
                <th className="text-left py-2 px-2">Tur</th>
                <th className="text-left py-2 px-2">Model · Rang</th>
                <th className="text-right py-2 px-2">Vazn</th>
                <th className="text-center py-2 px-2">Status</th>
                <th className="text-left py-2 px-2">Yaratdi</th>
                <th className="text-left py-2 px-2">Sana</th>
              </tr>
            </thead>
            <tbody>
              {data.map(b => (
                <tr key={b.uid} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2 px-2 font-mono text-xs">{b.uid}</td>
                  <td className="py-2 px-2 text-xs">
                    <div className="font-mono font-semibold">{b.zakaz}</div>
                    <div className="text-slate-500">№ {b.box_num}</div>
                  </td>
                  <td className="py-2 px-2">
                    <span className={
                      'badge ' +
                      (b.type === 'mix' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-700')
                    }>{b.type}</span>
                  </td>
                  <td className="py-2 px-2 text-xs">
                    <span className="font-mono">{b.model || '—'}</span>
                    {b.color && <span className="text-slate-500"> · {b.color}</span>}
                  </td>
                  <td className="py-2 px-2 text-right font-mono">{Number(b.kg || 0).toFixed(2)}</td>
                  <td className="py-2 px-2 text-center">
                    <span className={'badge ' + (STATUS_COLORS[b.status] || 'bg-slate-100')}>
                      {STATUS_LABELS[b.status] || b.status}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-xs text-slate-600">{b.created_by_name || '—'}</td>
                  <td className="py-2 px-2 text-xs text-slate-500">
                    {b.created_date || new Date(b.created_at).toLocaleDateString('uz-UZ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

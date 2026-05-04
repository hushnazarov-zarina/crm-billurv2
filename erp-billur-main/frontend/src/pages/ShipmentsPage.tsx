import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface Shipment {
  id: string;
  truck_info: string | null;
  note: string | null;
  status: string;
  box_uids: string[];
  box_count: number;
  client_id: string | null;
  client_name: string | null;
  client_code: string | null;
  created_by_name: string | null;
  created_at: string;
  closed_at: string | null;
}

export default function ShipmentsPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('open');

  const { data, isLoading } = useQuery<Shipment[]>({
    queryKey: ['shipments', statusFilter],
    queryFn: () => api.get(`/api/shipments${statusFilter ? `?status=${statusFilter}` : ''}`)
  });

  const closeMut = useMutation({
    mutationFn: (id: string) => api.post(`/api/shipments/${id}/close`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipments'] })
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold">🚛 Shipmentlar</h1>
        <select className="input max-w-xs text-sm"
                value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Barcha</option>
          <option value="open">Ochiq</option>
          <option value="closed">Yopilgan</option>
        </select>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Shipment yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">ID</th>
                <th className="text-left py-2 px-2">Klient</th>
                <th className="text-left py-2 px-2">Mashina</th>
                <th className="text-right py-2 px-2">Boxes</th>
                <th className="text-left py-2 px-2">Ochildi</th>
                <th className="text-left py-2 px-2">Yopildi</th>
                <th className="text-center py-2 px-2">Status</th>
                <th className="text-right py-2 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.map(s => (
                <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2 px-2 font-mono text-xs font-semibold">{s.id}</td>
                  <td className="py-2 px-2 text-xs">{s.client_name || '—'}</td>
                  <td className="py-2 px-2 text-xs text-slate-600">{s.truck_info || '—'}</td>
                  <td className="py-2 px-2 text-right font-mono font-bold">{s.box_count}</td>
                  <td className="py-2 px-2 text-xs text-slate-500">
                    {new Date(s.created_at).toLocaleString('uz-UZ', { hour12: false })}
                  </td>
                  <td className="py-2 px-2 text-xs text-slate-500">
                    {s.closed_at
                      ? new Date(s.closed_at).toLocaleString('uz-UZ', { hour12: false })
                      : '—'}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <span className={
                      'badge ' +
                      (s.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800')
                    }>{s.status}</span>
                  </td>
                  <td className="py-2 px-2 text-right">
                    {s.status === 'open' && hasPermission('box.update') && (
                      <button
                        onClick={() => {
                          if (confirm(`Shipment "${s.id}" yopilsinmi? ${s.box_count} ta box "shipped" bo'ladi.`)) {
                            closeMut.mutate(s.id);
                          }
                        }}
                        className="btn btn-primary text-xs"
                        disabled={closeMut.isPending}
                      >🔒 Yopish</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-slate-500 mt-4">
        Yangi shipment ochish — backend POST <code className="bg-slate-100 px-1 rounded">/api/shipments</code>{' '}
        bilan (id, client_id, box_uids[]). UI form keyingi versiyada qo'shiladi.
      </p>
    </div>
  );
}

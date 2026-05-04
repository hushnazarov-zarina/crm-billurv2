import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface SurplusItem {
  id: string;
  source_order_id: string | null;
  source_order_code: string | null;
  client_id: string | null;
  client_name: string | null;
  client_code: string | null;
  model_id: string;
  model_code: string;
  model_name: string;
  color_id: string;
  color_name: string;
  size_id: string;
  size_code: string;
  qty: number;
  reason: string | null;
  has_top: boolean | null;
  has_bottom: boolean | null;
  status: string;
  arrived_at: string;
  notes: string | null;
  created_at: string;
}

interface Client {
  id: string;
  code: string;
  name: string;
}

const STATUS_LABELS: Record<string, string> = {
  in_warehouse: 'Omborda',
  reserved:     'Buyurtilgan',
  sold:         'Sotilgan',
  discarded:    "Yo'q qilingan"
};

const STATUS_COLORS: Record<string, string> = {
  in_warehouse: 'bg-green-100 text-green-800',
  reserved:     'bg-amber-100 text-amber-800',
  sold:         'bg-slate-100 text-slate-500',
  discarded:    'bg-red-100 text-red-700'
};

export default function SurplusPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('in_warehouse');
  const [selling, setSelling] = useState<SurplusItem | null>(null);

  const { data, isLoading } = useQuery<SurplusItem[]>({
    queryKey: ['surplus', statusFilter],
    queryFn: () => api.get(`/api/surplus${statusFilter ? `?status=${statusFilter}` : ''}`)
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold">🎁 Izlishka</h1>
        <select
          className="input max-w-xs text-sm"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">Barcha statuslar</option>
          <option value="in_warehouse">Omborda</option>
          <option value="reserved">Buyurtilgan</option>
          <option value="sold">Sotilgan</option>
          <option value="discarded">Yo'q qilingan</option>
        </select>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Izlishka yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Sana</th>
                <th className="text-left py-2 px-2">Mahsulot</th>
                <th className="text-right py-2 px-2">Soni</th>
                <th className="text-left py-2 px-2">Sabab</th>
                <th className="text-left py-2 px-2">Manba</th>
                <th className="text-left py-2 px-2">Klient</th>
                <th className="text-center py-2 px-2">Status</th>
                <th className="text-right py-2 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.map(s => (
                <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2 px-2 text-xs text-slate-600">{s.arrived_at}</td>
                  <td className="py-2 px-2 text-xs">
                    <span className="font-mono">{s.model_code}</span>
                    <span className="text-slate-500"> · {s.color_name} · {s.size_code}</span>
                    {(s.has_top !== null || s.has_bottom !== null) && (
                      <span className="ml-2 text-xs text-slate-400">
                        {s.has_top && '👕'}{s.has_bottom && '👖'}
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-bold">{s.qty}</td>
                  <td className="py-2 px-2 text-xs text-slate-600">{s.reason || '—'}</td>
                  <td className="py-2 px-2 font-mono text-xs">{s.source_order_code || '—'}</td>
                  <td className="py-2 px-2 text-xs">{s.client_name || '—'}</td>
                  <td className="py-2 px-2 text-center">
                    <span className={'badge ' + (STATUS_COLORS[s.status] || 'bg-slate-100')}>
                      {STATUS_LABELS[s.status] || s.status}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right">
                    {s.status === 'in_warehouse' && hasPermission('surplus.sell') && (
                      <button
                        onClick={() => setSelling(s)}
                        className="text-xs text-blue-600 hover:text-blue-800"
                      >💰 Sotish</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selling && (
        <SellModal
          item={selling}
          onClose={() => setSelling(null)}
          onSold={() => qc.invalidateQueries({ queryKey: ['surplus'] })}
        />
      )}
    </div>
  );
}

function SellModal({
  item, onClose, onSold,
}: { item: SurplusItem; onClose: () => void; onSold: () => void }) {
  const [qty, setQty] = useState(item.qty.toString());
  const [clientId, setClientId] = useState(item.client_id || '');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const { data: clients } = useQuery<Client[]>({
    queryKey: ['clients'],
    queryFn: () => api.get('/api/clients')
  });

  const mut = useMutation({
    mutationFn: () => api.post(`/api/surplus/${item.id}/sell`, {
      sale_qty: parseInt(qty, 10),
      client_id: clientId || null,
      sale_price_uzs: price ? parseFloat(price) : null,
      notes: notes || null
    }),
    onSuccess: () => { onSold(); onClose(); },
    onError: (e: any) => setError(e.message)
  });

  const total = price && qty ? Number(price) * Number(qty) : 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">Izlishka sotish</h2>
        <p className="text-sm text-slate-600 mb-4">
          {item.model_code} · {item.color_name} · {item.size_code} · {item.qty} dona mavjud
        </p>
        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
        <div className="space-y-3">
          <div>
            <label className="label">Soni *</label>
            <input
              type="number" className="input" min={1} max={item.qty}
              value={qty} onChange={e => setQty(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Klient</label>
            <select className="input" value={clientId} onChange={e => setClientId(e.target.value)}>
              <option value="">— tanlanmagan —</option>
              {clients?.map(c => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Birlik narxi (UZS)</label>
            <input
              type="number" className="input" min={0}
              value={price} onChange={e => setPrice(e.target.value)}
              placeholder="masalan 25000"
            />
            {total > 0 && (
              <div className="text-xs text-slate-600 mt-1">
                Jami: <strong className="font-mono">
                  {total.toLocaleString('en')} UZS
                </strong>
              </div>
            )}
          </div>
          <div>
            <label className="label">Izoh</label>
            <textarea className="input" rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              onClick={() => mut.mutate()}
              disabled={!qty || Number(qty) < 1 || Number(qty) > item.qty || mut.isPending}
              className="btn btn-primary flex-1"
            >💰 Sotildi</button>
            <button onClick={onClose} className="btn btn-ghost">Bekor</button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface PrintJob {
  id: string;
  client_id: string | null;
  client_name: string | null;
  client_code: string | null;
  order_id: string | null;
  order_code: string | null;
  print_type: string | null;
  design_url: string | null;
  qty: number;
  printed_qty: number;
  rejected_qty: number;
  unit_price_uzs: number | null;
  status: string;
  deadline: string | null;
  notes: string | null;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending:     'bg-slate-100 text-slate-700',
  in_progress: 'bg-amber-100 text-amber-800',
  completed:   'bg-green-100 text-green-800',
  cancelled:   'bg-red-100 text-red-700'
};

export default function PrintPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<PrintJob | null>(null);

  const { data, isLoading } = useQuery<PrintJob[]>({
    queryKey: ['print'],
    queryFn: () => api.get('/api/print')
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold">🖨️ Print buyurtmalari</h1>
        {hasPermission('print.create') && (
          <button onClick={() => setShowAdd(true)} className="btn btn-primary">+ Yangi print</button>
        )}
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Print buyurtma yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Sana</th>
                <th className="text-left py-2 px-2">Klient/Zakaz</th>
                <th className="text-left py-2 px-2">Tur</th>
                <th className="text-right py-2 px-2">Soni</th>
                <th className="text-right py-2 px-2">Bajarildi</th>
                <th className="text-right py-2 px-2">Brak</th>
                <th className="text-right py-2 px-2">Birlik narxi</th>
                <th className="text-center py-2 px-2">Status</th>
                <th className="text-right py-2 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.map(j => (
                <tr key={j.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2 px-2 text-xs text-slate-500">
                    {new Date(j.created_at).toLocaleDateString('uz-UZ')}
                  </td>
                  <td className="py-2 px-2 text-xs">
                    {j.client_name && <div className="text-slate-700">{j.client_name}</div>}
                    {j.order_code && <div className="font-mono text-slate-400">{j.order_code}</div>}
                  </td>
                  <td className="py-2 px-2 text-slate-600">{j.print_type || '—'}</td>
                  <td className="py-2 px-2 text-right font-mono">{j.qty}</td>
                  <td className="py-2 px-2 text-right font-mono text-green-700">{j.printed_qty}</td>
                  <td className="py-2 px-2 text-right font-mono text-red-700">{j.rejected_qty}</td>
                  <td className="py-2 px-2 text-right font-mono text-xs">
                    {j.unit_price_uzs ? Number(j.unit_price_uzs).toLocaleString('en') : '—'}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <span className={'badge ' + (STATUS_COLORS[j.status] || 'bg-slate-100')}>
                      {j.status}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right">
                    {hasPermission('print.update') && j.status !== 'completed' && (
                      <button
                        onClick={() => setEditing(j)}
                        className="text-xs text-slate-600 hover:text-slate-900"
                      >✏️</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && (
        <AddJobModal onClose={() => setShowAdd(false)}
                     onSaved={() => qc.invalidateQueries({ queryKey: ['print'] })} />
      )}
      {editing && (
        <EditJobModal job={editing}
                      onClose={() => setEditing(null)}
                      onSaved={() => qc.invalidateQueries({ queryKey: ['print'] })} />
      )}
    </div>
  );
}

function AddJobModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    print_type: '', qty: '100', unit_price_uzs: '', deadline: '', notes: ''
  });
  const [error, setError] = useState('');

  const mut = useMutation({
    mutationFn: () => api.post('/api/print', {
      print_type: form.print_type || null,
      qty: parseInt(form.qty, 10),
      unit_price_uzs: form.unit_price_uzs ? parseFloat(form.unit_price_uzs) : null,
      deadline: form.deadline || null,
      notes: form.notes || null
    }),
    onSuccess: () => { onSaved(); onClose(); },
    onError: (e: any) => setError(e.message)
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-4">Yangi print buyurtma</h2>
        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
        <div className="space-y-3">
          <div>
            <label className="label">Print turi</label>
            <input className="input" value={form.print_type}
                   onChange={e => setForm({ ...form, print_type: e.target.value })}
                   placeholder="dtf / silikon / sublim ..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Soni *</label>
              <input type="number" min={1} className="input" value={form.qty}
                     onChange={e => setForm({ ...form, qty: e.target.value })} />
            </div>
            <div>
              <label className="label">Birlik narxi (UZS)</label>
              <input type="number" min={0} className="input" value={form.unit_price_uzs}
                     onChange={e => setForm({ ...form, unit_price_uzs: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Deadline</label>
            <input type="date" className="input" value={form.deadline}
                   onChange={e => setForm({ ...form, deadline: e.target.value })} />
          </div>
          <div>
            <label className="label">Eslatma</label>
            <textarea className="input" rows={2} value={form.notes}
                      onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => mut.mutate()}
                    disabled={!form.qty || mut.isPending}
                    className="btn btn-primary flex-1">✓ Saqlash</button>
            <button onClick={onClose} className="btn btn-ghost">Bekor</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditJobModal({
  job, onClose, onSaved,
}: { job: PrintJob; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    printed_qty:  job.printed_qty.toString(),
    rejected_qty: job.rejected_qty.toString(),
    status:       job.status,
    notes:        job.notes ?? ''
  });
  const [error, setError] = useState('');

  const mut = useMutation({
    mutationFn: () => api.put(`/api/print/${job.id}`, {
      printed_qty:  parseInt(form.printed_qty, 10),
      rejected_qty: parseInt(form.rejected_qty, 10),
      status:       form.status,
      notes:        form.notes
    }),
    onSuccess: () => { onSaved(); onClose(); },
    onError: (e: any) => setError(e.message)
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">Print buyurtmani tahrirlash</h2>
        <p className="text-sm text-slate-600 mb-4">Buyurtma: {job.qty} dona</p>
        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Bajarildi</label>
              <input type="number" min={0} className="input" value={form.printed_qty}
                     onChange={e => setForm({ ...form, printed_qty: e.target.value })} />
            </div>
            <div>
              <label className="label">Brak</label>
              <input type="number" min={0} className="input" value={form.rejected_qty}
                     onChange={e => setForm({ ...form, rejected_qty: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="label">Eslatma</label>
            <textarea className="input" rows={2} value={form.notes}
                      onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => mut.mutate()}
                    disabled={mut.isPending}
                    className="btn btn-primary flex-1">✓ Saqlash</button>
            <button onClick={onClose} className="btn btn-ghost">Bekor</button>
          </div>
        </div>
      </div>
    </div>
  );
}

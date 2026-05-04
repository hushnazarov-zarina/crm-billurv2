import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface Worker {
  id: string;
  employee_code: string;
  full_name: string;
  phone: string | null;
  position: string;
  default_stage: string | null;
  default_stage_name: string | null;
  hire_date: string | null;
  is_active: boolean;
  notes: string | null;
  scans_7d: number;
  last_scan_at: string | null;
  has_active_qr: boolean;
}

interface Stage { id: string; name_uz: string; sort_order: number; }

const POSITIONS: { id: string; label: string }[] = [
  { id: 'cutting',   label: 'Bichuvchi' },
  { id: 'printing',  label: 'Printchi' },
  { id: 'sewing',    label: 'Tikuvchi' },
  { id: 'quality',   label: 'QC mutaxassisi' },
  { id: 'ironing',   label: 'Dazmolchi' },
  { id: 'packing',   label: 'Upakovkachi' },
  { id: 'boxing',    label: 'BoxApp operator' },
  { id: 'warehouse', label: 'Omborchi' },
  { id: 'other',     label: 'Boshqa' }
];

const POSITION_LABEL: Record<string, string> =
  Object.fromEntries(POSITIONS.map(p => [p.id, p.label]));

export default function WorkersPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Worker | null>(null);
  const [showQr, setShowQr] = useState<Worker | null>(null);

  const { data, isLoading } = useQuery<Worker[]>({
    queryKey: ['workers'],
    queryFn: () => api.get('/api/workers')
  });

  const delMut = useMutation({
    mutationFn: (id: string) => api.del(`/api/workers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workers'] })
  });

  const active = data?.filter(w => w.is_active).length ?? 0;
  const inactive = (data?.length ?? 0) - active;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-extrabold">👷 Ishchilar</h1>
          {data && (
            <p className="text-xs text-slate-500 mt-1">
              Jami {data.length} ta · Aktiv {active} · Faol emas {inactive}
            </p>
          )}
        </div>
        {hasPermission('workers.create') && (
          <button onClick={() => setShowAdd(true)} className="btn btn-primary">
            + Yangi ishchi
          </button>
        )}
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Ishchi yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Tabel</th>
                <th className="text-left py-2 px-2">F.I.O.</th>
                <th className="text-left py-2 px-2">Lavozim</th>
                <th className="text-left py-2 px-2">Bosqich</th>
                <th className="text-center py-2 px-2">7 kun</th>
                <th className="text-center py-2 px-2">QR</th>
                <th className="text-center py-2 px-2">Status</th>
                <th className="text-right py-2 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.map(w => (
                <tr key={w.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-2 font-mono text-xs font-semibold">{w.employee_code}</td>
                  <td className="py-3 px-2">
                    <div className="font-semibold">{w.full_name}</div>
                    {w.phone && <div className="text-xs text-slate-400">{w.phone}</div>}
                  </td>
                  <td className="py-3 px-2">
                    <span className="badge bg-slate-100 text-slate-700">
                      {POSITION_LABEL[w.position] || w.position}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-slate-600 text-xs">
                    {w.default_stage_name || <span className="text-slate-300">—</span>}
                  </td>
                  <td className="py-3 px-2 text-center font-mono text-xs">
                    {w.scans_7d > 0 ? w.scans_7d : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {w.has_active_qr
                      ? <span className="badge bg-green-100 text-green-800">✓</span>
                      : <span className="badge bg-slate-100 text-slate-500">yo'q</span>}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {w.is_active ? (
                      <span className="badge bg-green-100 text-green-800">Aktiv</span>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-500">Faol emas</span>
                    )}
                  </td>
                  <td className="py-3 px-2 text-right whitespace-nowrap">
                    {hasPermission('qr.generate') && w.is_active && (
                      <button
                        onClick={() => setShowQr(w)}
                        className="text-xs text-blue-600 hover:text-blue-800 mr-3"
                      >📲 QR</button>
                    )}
                    {hasPermission('workers.update') && (
                      <button
                        onClick={() => setEditing(w)}
                        className="text-xs text-slate-600 hover:text-slate-900 mr-3"
                      >✏️</button>
                    )}
                    {hasPermission('workers.delete') && (
                      <button
                        onClick={() => {
                          if (confirm(`"${w.full_name}" o'chirilsinmi? QR ham bekor qilinadi.`)) {
                            delMut.mutate(w.id);
                          }
                        }}
                        className="text-xs text-red-600 hover:text-red-800"
                      >🗑</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && (
        <WorkerModal
          mode="create"
          onClose={() => setShowAdd(false)}
          onSaved={() => qc.invalidateQueries({ queryKey: ['workers'] })}
        />
      )}
      {editing && (
        <WorkerModal
          mode="edit"
          worker={editing}
          onClose={() => setEditing(null)}
          onSaved={() => qc.invalidateQueries({ queryKey: ['workers'] })}
        />
      )}
      {showQr && (
        <QrModal
          worker={showQr}
          onClose={() => setShowQr(null)}
          onGenerated={() => qc.invalidateQueries({ queryKey: ['workers'] })}
        />
      )}
    </div>
  );
}

// ── Create / edit modal ──────────────────────────────────────────────────
interface ModalProps {
  mode: 'create' | 'edit';
  worker?: Worker;
  onClose: () => void;
  onSaved: () => void;
}

function WorkerModal({ mode, worker, onClose, onSaved }: ModalProps) {
  const [form, setForm] = useState({
    employee_code: worker?.employee_code ?? '',
    full_name:     worker?.full_name ?? '',
    phone:         worker?.phone ?? '',
    position:      worker?.position ?? 'sewing',
    default_stage: worker?.default_stage ?? '',
    hire_date:     worker?.hire_date ?? '',
    notes:         worker?.notes ?? '',
    is_active:     worker?.is_active ?? true
  });
  const [error, setError] = useState('');

  const { data: stages } = useQuery<Stage[]>({
    queryKey: ['stages'],
    queryFn: () => api.get('/api/master/stages')
  });

  const mut = useMutation({
    mutationFn: (data: any) => mode === 'create'
      ? api.post('/api/workers', data)
      : api.put(`/api/workers/${worker!.id}`, data),
    onSuccess: () => { onSaved(); onClose(); },
    onError: (e: any) => setError(e.message)
  });

  const submit = () => {
    const payload: any = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim() || null,
      position: form.position,
      default_stage: form.default_stage || null,
      hire_date: form.hire_date || null,
      notes: form.notes.trim() || null
    };
    if (mode === 'create') payload.employee_code = form.employee_code.trim();
    if (mode === 'edit')   payload.is_active = form.is_active;
    mut.mutate(payload);
  };

  const valid = form.full_name.trim() && form.position &&
                (mode === 'edit' || form.employee_code.trim());

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-4">
          {mode === 'create' ? 'Yangi ishchi' : `Tahrir: ${worker!.full_name}`}
        </h2>
        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
        <div className="space-y-3">
          <div>
            <label className="label">Tabel raqami *</label>
            <input
              className="input font-mono"
              value={form.employee_code}
              onChange={e => setForm({ ...form, employee_code: e.target.value.toUpperCase() })}
              placeholder="W001"
              disabled={mode === 'edit'}
            />
            {mode === 'edit' && (
              <div className="text-xs text-slate-400 mt-1">Tabel raqamini o'zgartirib bo'lmaydi</div>
            )}
          </div>
          <div>
            <label className="label">F.I.O. *</label>
            <input
              className="input"
              value={form.full_name}
              onChange={e => setForm({ ...form, full_name: e.target.value })}
              placeholder="Ali Valiyev"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Telefon</label>
              <input
                className="input"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="+998 ..."
              />
            </div>
            <div>
              <label className="label">Ish boshlagan</label>
              <input
                type="date"
                className="input"
                value={form.hire_date}
                onChange={e => setForm({ ...form, hire_date: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">Lavozim *</label>
            <select
              className="input"
              value={form.position}
              onChange={e => setForm({ ...form, position: e.target.value })}
            >
              {POSITIONS.map(p => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Doimiy bosqich</label>
            <select
              className="input"
              value={form.default_stage}
              onChange={e => setForm({ ...form, default_stage: e.target.value })}
            >
              <option value="">— tanlanmagan —</option>
              {stages?.map(s => (
                <option key={s.id} value={s.id}>{s.name_uz}</option>
              ))}
            </select>
            <div className="text-xs text-slate-400 mt-1">
              Boshqa bosqichda scan bo'lsa "shubhali" deb belgilanadi
            </div>
          </div>
          <div>
            <label className="label">Eslatma</label>
            <textarea
              rows={2}
              className="input"
              value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          {mode === 'edit' && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={e => setForm({ ...form, is_active: e.target.checked })}
              />
              Aktiv
            </label>
          )}
          <div className="flex gap-2 pt-2">
            <button
              onClick={submit}
              disabled={!valid || mut.isPending}
              className="btn btn-primary flex-1"
            >
              ✓ Saqlash
            </button>
            <button onClick={onClose} className="btn btn-ghost">Bekor</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── QR generation modal ─────────────────────────────────────────────────
function QrModal({
  worker, onClose, onGenerated,
}: {
  worker: Worker;
  onClose: () => void;
  onGenerated: () => void;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState('');

  const mut = useMutation({
    mutationFn: () => api.post<{ token: string; expires_at: string }>(
      `/api/qr/generate/${worker.id}`
    ),
    onSuccess: (r) => {
      setToken(r.token);
      onGenerated();
    },
    onError: (e: any) => setError(e.message)
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">QR token</h2>
        <p className="text-sm text-slate-600 mb-4">
          {worker.full_name} <span className="text-slate-400">·</span>{' '}
          <span className="font-mono text-xs">{worker.employee_code}</span>
        </p>

        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}

        {!token ? (
          <>
            {worker.has_active_qr && (
              <div className="mb-3 p-3 bg-amber-50 text-amber-800 text-sm rounded border border-amber-200">
                ⚠️ Bu ishchining aktiv QR'i bor. Yangi yaratsangiz, eskisi bekor qilinadi
                va eski badge bilan scan ishlamaydi.
              </div>
            )}
            <button
              onClick={() => mut.mutate()}
              disabled={mut.isPending}
              className="btn btn-primary w-full"
            >
              {mut.isPending ? 'Yaratilmoqda...' : '🔄 Yangi QR yaratish'}
            </button>
            <button onClick={onClose} className="btn btn-ghost w-full mt-2">Yopish</button>
          </>
        ) : (
          <>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-lg p-4 mb-3">
              <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Token</div>
              <code className="text-xs break-all block bg-white p-2 rounded border border-slate-200 font-mono">
                {token}
              </code>
            </div>
            <p className="text-xs text-slate-600 mb-3">
              Bu tokenni QR generator'ga (qrserver.com, qrcode-monkey.com va shu kabi)
              kiritib chop eting va ishchining badge'iga yopishtiring. Token <strong>1 yil</strong> amal qiladi.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(token);
                  alert('Nusxalandi');
                }}
                className="btn btn-ghost flex-1"
              >📋 Nusxalash</button>
              <button onClick={onClose} className="btn btn-primary flex-1">Tayyor</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

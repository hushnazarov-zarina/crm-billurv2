import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface QualityCheck {
  id: string;
  created_at: string;
  stage: string;
  stage_name: string | null;
  checked_qty: number;
  passed_qty: number;
  defect_1st_qty: number;
  defect_2nd_qty: number;
  rejected_qty: number;
  repair_qty: number;
  surplus_qty: number;
  notes: string | null;
  order_code: string | null;
  order_type: string | null;
  model_code: string | null;
  color_name: string | null;
  size_code: string | null;
  user_name: string | null;
  defect_count: number;
}

interface Discrepancy {
  id: string;
  detected_at: string;
  status: string;
  from_stage: string;
  to_stage: string;
  from_stage_name: string | null;
  to_stage_name: string | null;
  out_qty: number;
  in_qty: number;
  diff_qty: number;
  resolution: string | null;
  resolution_notes: string | null;
  resolved_by_name: string | null;
  resolved_at: string | null;
  order_code: string | null;
  model_code: string | null;
  color_name: string | null;
  size_code: string | null;
}

interface DefectStat {
  defect_type: string | null;
  severity: string | null;
  occurrences: number;
  total_qty: number;
}

type TabId = 'checks' | 'discrepancies' | 'defects';

export default function QualityPage() {
  const [tab, setTab] = useState<TabId>('checks');
  const { hasPermission } = useAuth();

  return (
    <div className="p-6">
      <h1 className="text-xl font-extrabold mb-4">✅ Quality Check</h1>

      <div className="flex gap-1 mb-4 border-b border-slate-200">
        <Tab active={tab === 'checks'}        onClick={() => setTab('checks')}>📋 Tekshiruvlar</Tab>
        <Tab active={tab === 'discrepancies'} onClick={() => setTab('discrepancies')}>
          ⚠️ Discrepancies
        </Tab>
        <Tab active={tab === 'defects'}       onClick={() => setTab('defects')}>📊 Defekt statistikasi</Tab>
      </div>

      {tab === 'checks'        && <ChecksTab />}
      {tab === 'discrepancies' && <DiscrepanciesTab canResolve={hasPermission('quality.update')} />}
      {tab === 'defects'       && <DefectsTab />}
    </div>
  );
}

function ChecksTab() {
  const { data, isLoading } = useQuery<QualityCheck[]>({
    queryKey: ['quality', 'checks'],
    queryFn: () => api.get('/api/quality')
  });

  return (
    <div>
      <div className="mb-3 text-xs text-slate-500">
        QC yaratish uchun mahsulot ID'sini bilib olib, API'ga POST{' '}
        <code className="bg-slate-100 px-1 rounded">/api/quality</code> qiling.
      </div>
      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">QC yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Bosqich</th>
                <th className="text-left py-2 px-2">Mahsulot</th>
                <th className="text-left py-2 px-2">Zakaz</th>
                <th className="text-right py-2 px-2">Tekshirildi</th>
                <th className="text-right py-2 px-2">O'tdi</th>
                <th className="text-right py-2 px-2">Defekt</th>
                <th className="text-right py-2 px-2">Brak</th>
                <th className="text-left py-2 px-2">QC by</th>
              </tr>
            </thead>
            <tbody>
              {data.map(qc => (
                <tr key={qc.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(qc.created_at).toLocaleString('uz-UZ', { hour12: false })}
                  </td>
                  <td className="py-2 px-2">
                    <span className="badge bg-blue-100 text-blue-800">
                      {qc.stage_name || qc.stage}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-xs">
                    <span className="font-mono">{qc.model_code || '—'}</span>
                    {qc.color_name && <span className="text-slate-500"> · {qc.color_name}</span>}
                    {qc.size_code  && <span className="text-slate-500"> · {qc.size_code}</span>}
                  </td>
                  <td className="py-2 px-2 font-mono text-xs">{qc.order_code || '—'}</td>
                  <td className="py-2 px-2 text-right font-mono">{qc.checked_qty}</td>
                  <td className="py-2 px-2 text-right font-mono text-green-700">{qc.passed_qty}</td>
                  <td className="py-2 px-2 text-right font-mono text-amber-700">
                    {qc.defect_1st_qty + qc.defect_2nd_qty}
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-red-700">{qc.rejected_qty}</td>
                  <td className="py-2 px-2 text-xs text-slate-600">{qc.user_name || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function DiscrepanciesTab({ canResolve }: { canResolve: boolean }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<'open' | 'resolved'>('open');

  const { data, isLoading } = useQuery<Discrepancy[]>({
    queryKey: ['quality', 'discrepancies', filter],
    queryFn: () => api.get(`/api/quality/discrepancies?status=${filter}`)
  });

  const [resolving, setResolving] = useState<Discrepancy | null>(null);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={() => setFilter('open')}
          className={
            'px-3 py-1.5 rounded-md text-sm font-semibold transition ' +
            (filter === 'open' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-600')
          }
        >Ochiq</button>
        <button
          onClick={() => setFilter('resolved')}
          className={
            'px-3 py-1.5 rounded-md text-sm font-semibold transition ' +
            (filter === 'resolved' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600')
          }
        >Hal qilingan</button>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">
            {filter === 'open' ? "🎉 Ochiq discrepancy yo'q" : "Hal qilingan discrepancy yo'q"}
          </div>
        ) : (
          <ul className="space-y-2">
            {data.map(d => (
              <li key={d.id} className={
                'border rounded-lg p-3 ' +
                (d.status === 'open' ? 'border-red-200 bg-red-50/40' : 'border-slate-200')
              }>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="text-sm font-semibold">
                      {d.from_stage_name} → {d.to_stage_name}{' '}
                      <span className="text-red-700">+{d.diff_qty}</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Out: {d.out_qty} · In: {d.in_qty}{' '}
                      <span className="text-slate-400 ml-2">
                        ({d.model_code} · {d.color_name} · {d.size_code})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Zakaz: <span className="font-mono">{d.order_code}</span> ·{' '}
                      Aniqlandi: {new Date(d.detected_at).toLocaleString('uz-UZ', { hour12: false })}
                    </div>
                    {d.resolution && (
                      <div className="text-xs text-green-700 mt-1">
                        ✓ {d.resolution} — {d.resolved_by_name}
                        {d.resolution_notes && <span className="text-slate-600"> — {d.resolution_notes}</span>}
                      </div>
                    )}
                  </div>
                  {d.status === 'open' && canResolve && (
                    <button
                      onClick={() => setResolving(d)}
                      className="btn btn-primary text-xs"
                    >Hal qilish</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {resolving && (
        <ResolveModal
          discrepancy={resolving}
          onClose={() => setResolving(null)}
          onResolved={() => qc.invalidateQueries({ queryKey: ['quality', 'discrepancies'] })}
        />
      )}
    </div>
  );
}

function ResolveModal({
  discrepancy, onClose, onResolved,
}: { discrepancy: Discrepancy; onClose: () => void; onResolved: () => void }) {
  const [resolution, setResolution] = useState('confirmed_count');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const mut = useMutation({
    mutationFn: () => api.post(`/api/quality/discrepancies/${discrepancy.id}/resolve`, {
      resolution, resolution_notes: notes
    }),
    onSuccess: () => { onResolved(); onClose(); },
    onError: (e: any) => setError(e.message)
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">Discrepancy hal qilish</h2>
        <p className="text-sm text-slate-600 mb-4">
          {discrepancy.from_stage_name} → {discrepancy.to_stage_name}{' '}
          (+{discrepancy.diff_qty} dona)
        </p>
        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
        <div className="space-y-3">
          <div>
            <label className="label">Sabab</label>
            <select className="input" value={resolution} onChange={e => setResolution(e.target.value)}>
              <option value="confirmed_count">Sanoq tasdiqlandi</option>
              <option value="data_entry_error">Yozish xatosi</option>
              <option value="lost">Yo'qoldi</option>
              <option value="found_later">Keyin topildi</option>
              <option value="other">Boshqa</option>
            </select>
          </div>
          <div>
            <label className="label">Izoh</label>
            <textarea className="input" rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => mut.mutate()} disabled={mut.isPending} className="btn btn-primary flex-1">
              ✓ Hal qilish
            </button>
            <button onClick={onClose} className="btn btn-ghost">Bekor</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DefectsTab() {
  const { data, isLoading } = useQuery<DefectStat[]>({
    queryKey: ['quality', 'defects'],
    queryFn: () => api.get('/api/quality/defects/summary')
  });

  return (
    <div className="card">
      <h2 className="text-xs font-bold text-slate-500 uppercase mb-3">Defekt statistikasi</h2>
      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : !data?.length ? (
        <div className="text-center text-slate-400 py-10">Defekt yo'q</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
              <th className="text-left py-2 px-2">Defekt turi</th>
              <th className="text-left py-2 px-2">Severity</th>
              <th className="text-right py-2 px-2">Marotaba</th>
              <th className="text-right py-2 px-2">Jami soni</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i} className="border-b border-slate-100">
                <td className="py-2 px-2">{d.defect_type || <span className="text-slate-400">—</span>}</td>
                <td className="py-2 px-2">
                  {d.severity ? (
                    <span className={
                      'badge ' +
                      (d.severity === 'critical' ? 'bg-red-100 text-red-700' :
                       d.severity === 'major' ? 'bg-amber-100 text-amber-700' :
                       'bg-slate-100 text-slate-600')
                    }>{d.severity}</span>
                  ) : '—'}
                </td>
                <td className="py-2 px-2 text-right font-mono">{d.occurrences}</td>
                <td className="py-2 px-2 text-right font-mono font-bold">{d.total_qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Tab({
  active, children, onClick,
}: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={
        'px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition ' +
        (active
          ? 'border-primary text-primary-dark'
          : 'border-transparent text-slate-500 hover:text-slate-800')
      }
    >{children}</button>
  );
}

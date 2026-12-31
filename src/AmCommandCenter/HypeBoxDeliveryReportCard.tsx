import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart3,
  RefreshCw,
  Download,
  Search,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  Users
} from 'lucide-react';
import { supabase } from '../supabase';

interface DeliveryRow {
  inbox_id: string;
  user_id: string;
  username: string;
  email: string;
  role: string;
  is_premium: boolean;
  linked_creator_name?: string | null;
  box_title: string;
  status: string;
  sent_at: string;
  expires_at?: string | null;
}

export const HypeBoxDeliveryReportCard: React.FC<{ defaultExpanded?: boolean }> = ({
  defaultExpanded = false
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [rows, setRows] = useState<DeliveryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [boxFilter, setBoxFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'opened' | 'unopened' | 'expired'>('ALL');
  const [search, setSearch] = useState('');

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc(
        'get_admin_hype_box_delivery_report',
        { p_limit: 2500 }
      );

      if (!rpcErr && Array.isArray(rpcData)) {
        setRows(rpcData as DeliveryRow[]);
        setLoading(false);
        return;
      }

      // Fallback direct table query if SQL RPC hasn't been run yet
      const [{ data: inboxRows }, { data: profRows }] = await Promise.all([
        supabase
          .from('user_hype_box_inbox')
          .select('id, user_id, title, status, created_at, expires_at')
          .order('created_at', { ascending: false })
          .limit(2000),
        supabase
          .from('profiles')
          .select('id, username, email, role, is_premium, linked_creator_name')
          .limit(5000)
      ]);

      const profMap = new Map<string, any>();
      (profRows || []).forEach((p: any) => {
        if (p?.id) profMap.set(String(p.id), p);
      });

      const mapped: DeliveryRow[] = (inboxRows || []).map((r: any) => {
        const p = profMap.get(String(r.user_id)) || {};
        return {
          inbox_id: String(r.id),
          user_id: String(r.user_id || ''),
          username: p.username || 'Reader',
          email: p.email || '',
          role: p.role || 'reader',
          is_premium: Boolean(p.is_premium),
          linked_creator_name: p.linked_creator_name || null,
          box_title: r.title || 'Hype Box',
          status: r.status || 'unopened',
          sent_at: r.created_at || '',
          expires_at: r.expires_at || null
        };
      });
      setRows(mapped);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport();
    const onRefresh = () => fetchReport();
    window.addEventListener('hypeBoxInboxUpdated', onRefresh);
    return () => window.removeEventListener('hypeBoxInboxUpdated', onRefresh);
  }, [fetchReport]);

  const nowMs = Date.now();

  const getEffectiveStatus = useCallback(
    (r: DeliveryRow): 'opened' | 'unopened' | 'expired' => {
      if (r.status === 'opened') return 'opened';
      if (r.expires_at && new Date(r.expires_at).getTime() <= nowMs) return 'expired';
      return 'unopened';
    },
    [nowMs]
  );

  const campaignSummaries = useMemo(() => {
    const map = new Map<
      string,
      { title: string; total: number; opened: number; unopened: number; expired: number; latestMs: number }
    >();
    rows.forEach(r => {
      const eff = getEffectiveStatus(r);
      const cur = map.get(r.box_title) || {
        title: r.box_title,
        total: 0,
        opened: 0,
        unopened: 0,
        expired: 0,
        latestMs: 0
      };
      cur.total += 1;
      if (eff === 'opened') cur.opened += 1;
      else if (eff === 'expired') cur.expired += 1;
      else cur.unopened += 1;
      const t = r.sent_at ? new Date(r.sent_at).getTime() : 0;
      if (t > cur.latestMs) cur.latestMs = t;
      map.set(r.box_title, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.latestMs - a.latestMs);
  }, [rows, getEffectiveStatus]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(r => {
      if (boxFilter !== 'ALL' && r.box_title !== boxFilter) return false;
      const eff = getEffectiveStatus(r);
      if (statusFilter !== 'ALL' && eff !== statusFilter) return false;
      if (!q) return true;
      return (
        r.username.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        String(r.linked_creator_name || '').toLowerCase().includes(q) ||
        r.box_title.toLowerCase().includes(q)
      );
    });
  }, [rows, boxFilter, statusFilter, search, getEffectiveStatus]);

  const totals = useMemo(() => {
    let opened = 0;
    let unopened = 0;
    let expired = 0;
    const base = boxFilter === 'ALL' ? rows : rows.filter(r => r.box_title === boxFilter);
    base.forEach(r => {
      const eff = getEffectiveStatus(r);
      if (eff === 'opened') opened++;
      else if (eff === 'expired') expired++;
      else unopened++;
    });
    const total = base.length;
    const openRate = total > 0 ? ((opened / total) * 100).toFixed(1) : '0.0';
    return { total, opened, unopened, expired, openRate };
  }, [rows, boxFilter, getEffectiveStatus]);

  const handleExportCsv = () => {
    const esc = (v: any) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const headers = [
      'Username',
      'Email',
      'Tier / Role',
      'Box Title',
      'Status',
      'Sent At',
      'Expires At'
    ];
    const csvLines = [
      headers.join(','),
      ...filteredRows.map(r => {
        const eff = getEffectiveStatus(r);
        const tierLabel = r.linked_creator_name
          ? `Creator (${r.linked_creator_name})`
          : r.role && r.role !== 'reader'
          ? r.role.toUpperCase()
          : r.is_premium
          ? 'PLUS'
          : 'Free';
        return [
          r.username,
          r.email,
          tierLabel,
          r.box_title,
          eff.toUpperCase(),
          r.sent_at ? new Date(r.sent_at).toLocaleString() : '',
          r.expires_at ? new Date(r.expires_at).toLocaleString() : 'Never'
        ]
          .map(esc)
          .join(',');
      })
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hype-box-delivery-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-black border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setExpanded(prev => !prev)}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="p-2 rounded-xl bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00]">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-black uppercase italic tracking-wider text-white">
                Hype Box Delivery &amp; Open Report
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[9px] font-mono font-black text-[#fe9a00]">
                {totals.opened}/{totals.total} Opened ({totals.openRate}%)
              </span>
            </div>
            <p className="text-[10px] font-bold text-zinc-400">
              Confirm every recipient who received a Hype Box and track live open rates
            </p>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-zinc-400 ml-1" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400 ml-1" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchReport}
            title="Refresh live counts"
            className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-black uppercase tracking-wider text-zinc-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 text-[#fe9a00] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={filteredRows.length === 0}
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40 text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3 h-3" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* COMPACT 4-KPI SUMMARY STRIP (ALWAYS VISIBLE) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3">
          <span className="text-[8.5px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1">
            <Users className="w-3 h-3 text-[#fe9a00]" /> Total Delivered
          </span>
          <div className="text-lg font-black text-white mt-0.5">
            {totals.total.toLocaleString()}
          </div>
        </div>
        <div className="bg-zinc-950 border border-emerald-500/30 rounded-xl p-3">
          <span className="text-[8.5px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Opened ({totals.openRate}%)
          </span>
          <div className="text-lg font-black text-emerald-300 mt-0.5">
            {totals.opened.toLocaleString()}
          </div>
        </div>
        <div className="bg-zinc-950 border border-yellow-400/30 rounded-xl p-3">
          <span className="text-[8.5px] font-black uppercase tracking-widest text-yellow-300 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Waiting in Inbox
          </span>
          <div className="text-lg font-black text-yellow-200 mt-0.5">
            {totals.unopened.toLocaleString()}
          </div>
        </div>
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3">
          <span className="text-[8.5px] font-black uppercase tracking-widest text-zinc-500 block">
            Expired Unclaimed
          </span>
          <div className="text-lg font-black text-zinc-400 mt-0.5">
            {totals.expired.toLocaleString()}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="space-y-4 pt-2 border-t border-zinc-800/80 animate-fade-in">
          {/* PER-CAMPAIGN BREAKDOWN PILLS */}
          {campaignSummaries.length > 0 && (
            <div className="space-y-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block">
                By Drop Campaign (Click to Filter):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {campaignSummaries.slice(0, 8).map(c => {
                  const pct = c.total > 0 ? Math.round((c.opened / c.total) * 100) : 0;
                  const active = boxFilter === c.title;
                  return (
                    <button
                      key={c.title}
                      type="button"
                      onClick={() => setBoxFilter(prev => (prev === c.title ? 'ALL' : c.title))}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        active
                          ? 'bg-amber-950/40 border-[#fe9a00]'
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-black uppercase text-white truncate">
                          {c.title}
                        </span>
                        <span className="text-[9.5px] font-mono font-black text-[#fe9a00] shrink-0">
                          {c.opened}/{c.total} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-gradient-to-r from-[#fe9a00] to-emerald-400"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FILTER & RECIPIENT SEARCH BAR */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search recipient username, email, creator name, or box title..."
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-[#fe9a00] rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['ALL', 'opened', 'unopened', 'expired'] as const).map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#fe9a00] text-black'
                      : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st}
                </button>
              ))}
            </div>
          </div>

          {/* RECIPIENT CONFIRMATION TABLE */}
          <div className="max-h-80 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 custom-scrollbar">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className="sticky top-0 bg-zinc-900 border-b border-zinc-800 text-[9px] font-black uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="py-2.5 px-3">Recipient</th>
                  <th className="py-2.5 px-2">Tier</th>
                  <th className="py-2.5 px-2">Hype Box</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-3 text-right">Delivered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 font-bold">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-zinc-500">
                      {loading ? 'Loading delivery ledger...' : 'No matching Hype Box drops found.'}
                    </td>
                  </tr>
                ) : (
                  filteredRows.slice(0, 300).map(r => {
                    const eff = getEffectiveStatus(r);
                    return (
                      <tr key={r.inbox_id} className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3">
                          <div className="text-white font-black truncate max-w-[180px]">
                            {r.linked_creator_name
                              ? `${r.linked_creator_name} (@${r.username})`
                              : r.username}
                          </div>
                          {r.email && (
                            <div className="text-[9.5px] text-zinc-500 truncate max-w-[180px]">
                              {r.email}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[8.5px] font-black uppercase ${
                              r.linked_creator_name || (r.role && r.role !== 'reader')
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                                : r.is_premium
                                ? 'bg-purple-500/15 text-purple-300 border border-purple-400/30'
                                : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                            }`}
                          >
                            {r.linked_creator_name
                              ? 'Creator'
                              : r.role && r.role !== 'reader'
                              ? r.role
                              : r.is_premium
                              ? 'PLUS'
                              : 'Free'}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-zinc-200 truncate max-w-[210px]">
                          {r.box_title}
                        </td>
                        <td className="py-2 px-2">
                          {eff === 'opened' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[8.5px] font-black uppercase">
                              ✓ Opened
                            </span>
                          ) : eff === 'expired' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-zinc-900 text-zinc-500 text-[8.5px] font-black uppercase">
                              Expired
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-400/15 text-yellow-300 border border-yellow-400/30 text-[8.5px] font-black uppercase">
                              ⏳ Unopened
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right text-[10px] font-mono text-zinc-400 whitespace-nowrap">
                          {r.sent_at
                            ? new Date(r.sent_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit'
                              })
                            : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
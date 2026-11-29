import React, { useState, useMemo, useEffect } from 'react';
import {
  Download,
  FileText,
  CheckSquare,
  Square,
  ArrowUpDown,
  Search,
  Calendar,
  Layers,
  List
} from 'lucide-react';
import {
  EXCLUDED_STAFF_ADMIN_EMAILS,
  EXCLUDED_TEST_STAFF_IDS,
  isStaffOrCreatorProfile
} from './AnalyticsDashboard';

export type SaleCategory =
  | 'Collector Bundle'
  | 'Avatar Pack'
  | 'Hype Card Skin'
  | 'Annual Subscription'
  | 'Monthly Subscription'
  | 'Creator Tip';

export interface UnifiedSaleRow {
  id: string;
  timestamp: string;
  dateMs: number;
  itemTitle: string;
  category: SaleCategory;
  buyerLabel: string;
  buyerEmail: string;
  creatorLabel: string;
  units: number;
  grossDollars: number;
  stripeFeeDollars: number;
  creatorSplitDollars: number;
  devCutDollars: number;
  netSatAmDollars: number;
  status: string;
}

type TimeRangePreset =
  | 'all'
  | 'today'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | '90d'
  | 'this_year'
  | 'custom';

type SortField =
  | 'date'
  | 'itemTitle'
  | 'category'
  | 'units'
  | 'grossDollars'
  | 'creatorSplitDollars'
  | 'devCutDollars'
  | 'netSatAmDollars';

interface Props {
  rawTables: any;
  audienceMode: 'fans_only' | 'staff_creators_only' | 'all_combined';
  HeaderIcon?: any;
}

const ALL_CATEGORIES: SaleCategory[] = [
  'Collector Bundle',
  'Avatar Pack',
  'Hype Card Skin',
  'Annual Subscription',
  'Monthly Subscription',
  'Creator Tip'
];

const formatMoney = (val: number): string => `${Number(val || 0).toFixed(2)}`;

export const buildUnifiedSalesRows = (
  rawTables: any,
  audienceMode: 'fans_only' | 'staff_creators_only' | 'all_combined'
): UnifiedSaleRow[] => {
    if (!rawTables) return [];

    const profiles: any[] = rawTables.profiles || [];
    const storeLedger: any[] = rawTables.storeLedger || [];
    const storeProducts: any[] = rawTables.storeProducts || [];
    const creatorTips: any[] = rawTables.creatorTips || [];
    const promoCodes: any[] = rawTables.promoCodes || [];

    const staffIds = new Set<string>(EXCLUDED_TEST_STAFF_IDS);
    const staffEmails = new Set<string>(EXCLUDED_STAFF_ADMIN_EMAILS);
    const profileById = new Map<string, any>();
    const profileByEmail = new Map<string, any>();

    profiles.forEach(p => {
      const pid = String(p.id || '');
      if (pid) profileById.set(pid, p);
      const em = String(p.email || '').trim().toLowerCase();
      if (em) profileByEmail.set(em, p);
      if (isStaffOrCreatorProfile(p)) {
        if (pid) staffIds.add(pid);
        if (em) staffEmails.add(em);
      }
    });

    const passesAudience = (uid?: string | null, email?: string | null): boolean => {
      if (audienceMode === 'all_combined') return true;
      const cleanUid = String(uid || '').trim();
      const cleanEm = String(email || '').trim().toLowerCase();
      const isElevated =
        (cleanUid && staffIds.has(cleanUid)) || (cleanEm && staffEmails.has(cleanEm));
      return audienceMode === 'fans_only' ? !isElevated : Boolean(isElevated);
    };

    const prodById = new Map<string, any>();
    storeProducts.forEach(sp => {
      if (sp?.id) prodById.set(String(sp.id), sp);
    });

    const rows: UnifiedSaleRow[] = [];
    const bundleBuyerUserIds = new Set<string>();
    const representedPromoEmails = new Set<string>();

    // 1. In-App Store Ledger (Bundles, Avatar Packs, Hype Card Skins)
    storeLedger.forEach((l: any, idx: number) => {
      const uid = l.user_id ? String(l.user_id) : '';
      const prof = uid ? profileById.get(uid) : null;
      const email = String(l.user_email || prof?.email || '').trim().toLowerCase();
      if (!passesAudience(uid, email)) return;

      const matchedProd = l.product_id ? prodById.get(String(l.product_id)) : null;
      const rawType = String(l.product_type || matchedProd?.product_type || 'bundle').toLowerCase();

      let category: SaleCategory = 'Collector Bundle';
      if (rawType === 'avatar_pack' || rawType === 'single_avatar') {
        category = 'Avatar Pack';
      } else if (rawType === 'single_skin') {
        category = 'Hype Card Skin';
      } else if (rawType !== 'bundle') {
        const lowerTitle = String(l.product_title || matchedProd?.title || '').toLowerCase();
        if (lowerTitle.includes('avatar')) category = 'Avatar Pack';
        else if (lowerTitle.includes('skin') || lowerTitle.includes('card')) category = 'Hype Card Skin';
      }

      if (category === 'Collector Bundle' && uid) {
        bundleBuyerUserIds.add(uid);
      }

      const gross = Number(l.gross_amount_dollars || 0);
      const fee = Number(
        l.stripe_fee_dollars ?? (gross > 0 ? Number((gross * 0.029 + 0.3).toFixed(2)) : 0)
      );
      const creatorSplit = Number(l.creator_bounty_dollars || 0);
      const devCut = Number(l.dev_allocation_dollars ?? Number((gross * 0.075).toFixed(2)));
      const netSatAm = Number(
        l.net_saturday_am_dollars ?? Math.max(0, Number((gross - fee - creatorSplit - devCut).toFixed(2)))
      );

      const creatorsList = Array.isArray(l.creator_names)
        ? l.creator_names.filter(Boolean).join(', ')
        : Array.isArray(l.creator_splits)
        ? l.creator_splits.map((s: any) => s.creator_name || s.name).filter(Boolean).join(', ')
        : '';

      const rawTs = l.created_at || new Date().toISOString();
      const dtMs = new Date(rawTs).getTime();

      rows.push({
        id: `ledger_${l.id || idx}`,
        timestamp: rawTs,
        dateMs: isNaN(dtMs) ? 0 : dtMs,
        itemTitle: l.product_title || matchedProd?.title || 'In-App Store Unlock',
        category,
        buyerLabel: prof?.username || email.split('@')[0] || 'Customer',
        buyerEmail: email,
        creatorLabel: creatorsList || 'Saturday AM',
        units: 1,
        grossDollars: gross,
        stripeFeeDollars: fee,
        creatorSplitDollars: creatorSplit,
        devCutDollars: devCut,
        netSatAmDollars: netSatAm,
        status: String(l.status || 'completed').toUpperCase()
      });
    });

    // 2. Active PLUS Subscriptions (Monthly $1.99 & Annual $20.00, excluding Bundle-activated users)
    profiles.forEach((p: any) => {
      if (!p.is_premium) return;
      const uid = String(p.id || '');
      const email = String(p.email || '').trim().toLowerCase();
      if (bundleBuyerUserIds.has(uid)) return;
      if (!passesAudience(uid, email)) return;

      const planRaw = String(p.plus_plan_type || p.subscription_plan || 'monthly').toLowerCase();
      const isAnnual = planRaw === 'yearly' || planRaw === 'annual';
      const hasReferral = Boolean(p.referred_by_code || p.referred_by || p.creator_referral);

      const gross = isAnnual ? 20.0 : 1.99;
      const fee = isAnnual ? 0.88 : 0.36;
      const devCut = isAnnual ? 1.5 : 0.15;
      const creatorSplit = isAnnual && hasReferral ? 5.0 : 0.0;
      const netSatAm = Math.max(0, Number((gross - fee - creatorSplit - devCut).toFixed(2)));

      if (email) representedPromoEmails.add(email);

      const rawTs = p.plus_activated_at || p.subscribed_at || p.created_at || new Date().toISOString();
      const dtMs = new Date(rawTs).getTime();

      rows.push({
        id: `sub_${uid}`,
        timestamp: rawTs,
        dateMs: isNaN(dtMs) ? 0 : dtMs,
        itemTitle: isAnnual
          ? hasReferral
            ? `Saturday AM+ Annual Membership (Ref: ${p.referred_by_code || 'Partner'})`
            : 'Saturday AM+ Annual Membership ($20/yr)'
          : 'Saturday AM+ Monthly Membership ($1.99/mo)',
        category: isAnnual ? 'Annual Subscription' : 'Monthly Subscription',
        buyerLabel: p.username || email.split('@')[0] || 'Subscriber',
        buyerEmail: email,
        creatorLabel: hasReferral ? String(p.trial_referred_by_name || p.referred_by_code || 'Partner') : 'Saturday AM',
        units: 1,
        grossDollars: gross,
        stripeFeeDollars: fee,
        creatorSplitDollars: creatorSplit,
        devCutDollars: devCut,
        netSatAmDollars: netSatAm,
        status: String(p.subscription_status || 'ACTIVE').toUpperCase()
      });
    });

    // 3. Unclaimed / External Shopify 1-Year Pro Pass Orders
    promoCodes.forEach((pc: any, idx: number) => {
      const orderNum = String(pc.order_number || '').trim();
      if (!orderNum || orderNum.startsWith('CREATOR_INVITE:')) return;
      const email = String(pc.buyer_email || '').trim().toLowerCase();
      if (email && representedPromoEmails.has(email)) return;
      const matchedProf = email ? profileByEmail.get(email) : null;
      if (!passesAudience(matchedProf?.id, email)) return;

      const rawTs = pc.created_at || new Date().toISOString();
      const dtMs = new Date(rawTs).getTime();

      rows.push({
        id: `shopify_sub_${pc.id || idx}`,
        timestamp: rawTs,
        dateMs: isNaN(dtMs) ? 0 : dtMs,
        itemTitle: `Shopify 1-Yr Pro Membership (${orderNum})`,
        category: 'Annual Subscription',
        buyerLabel: pc.buyer_name || matchedProf?.username || email.split('@')[0] || 'Shopify Buyer',
        buyerEmail: email,
        creatorLabel: 'Saturday AM Shop',
        units: 1,
        grossDollars: 20.0,
        stripeFeeDollars: 0.88,
        creatorSplitDollars: 0.0,
        devCutDollars: 1.5,
        netSatAmDollars: 17.62,
        status: Number(pc.times_used || 0) > 0 ? 'REDEEMED' : 'ISSUED'
      });
    });

    // 4. Direct Creator Tips
    creatorTips.forEach((tp: any, idx: number) => {
      const uid = tp.donor_user_id || tp.user_id || '';
      const email = String(tp.donor_email || '').trim().toLowerCase();
      if (!passesAudience(uid, email)) return;

      const netTip = Number(tp.amount_dollars || 5);
      const rawTs = tp.created_at || new Date().toISOString();
      const dtMs = new Date(rawTs).getTime();

      rows.push({
        id: `tip_${tp.id || idx}`,
        timestamp: rawTs,
        dateMs: isNaN(dtMs) ? 0 : dtMs,
        itemTitle: `Creator Tip — ${tp.creator_name || 'Saturday AM Creator'}`,
        category: 'Creator Tip',
        buyerLabel: tp.donor_name || email.split('@')[0] || 'Supporter',
        buyerEmail: email,
        creatorLabel: tp.creator_name || 'Creator',
        units: 1,
        grossDollars: netTip,
        stripeFeeDollars: 0,
        creatorSplitDollars: netTip,
        devCutDollars: 0,
        netSatAmDollars: 0,
        status: String(tp.payout_status || 'PAID').toUpperCase()
      });
    });

    return rows.sort((a, b) => b.dateMs - a.dateMs);
};

export const ItemizedSalesReportSection: React.FC<Props> = ({
  rawTables,
  audienceMode,
  HeaderIcon
}) => {
  const [viewMode, setViewMode] = useState<'transactions' | 'grouped_items'>('transactions');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SaleCategory>('all');
  const [timePreset, setTimePreset] = useState<TimeRangePreset>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hasInitializedSelection, setHasInitializedSelection] = useState<boolean>(false);

  const allUnifiedSales = useMemo<UnifiedSaleRow[]>(
    () => buildUnifiedSalesRows(rawTables, audienceMode),
    [rawTables, audienceMode]
  );

  // Filter by Time Range, Category, and Search Query
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let minMs = 0;
    let maxMs = Number.MAX_SAFE_INTEGER;

    if (timePreset === 'today') {
      minMs = startOfToday;
    } else if (timePreset === '7d') {
      minMs = startOfToday - 7 * 86400000;
    } else if (timePreset === '30d') {
      minMs = startOfToday - 30 * 86400000;
    } else if (timePreset === '90d') {
      minMs = startOfToday - 90 * 86400000;
    } else if (timePreset === 'this_month') {
      minMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    } else if (timePreset === 'last_month') {
      minMs = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      maxMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime() - 1;
    } else if (timePreset === 'this_year') {
      minMs = new Date(now.getFullYear(), 0, 1).getTime();
    } else if (timePreset === 'custom') {
      if (customStartDate) {
        minMs = new Date(`${customStartDate}T00:00:00`).getTime();
      }
      if (customEndDate) {
        maxMs = new Date(`${customEndDate}T23:59:59.999`).getTime();
      }
    }

    const q = searchQuery.trim().toLowerCase();

    return allUnifiedSales.filter(r => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (timePreset !== 'all' && (r.dateMs < minMs || r.dateMs > maxMs)) return false;
      if (q) {
        const hay = `${r.itemTitle} ${r.category} ${r.buyerLabel} ${r.buyerEmail} ${r.creatorLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allUnifiedSales, categoryFilter, timePreset, customStartDate, customEndDate, searchQuery]);

  // Display rows (either individual transactions or grouped by item)
  const displayRows = useMemo<UnifiedSaleRow[]>(() => {
    let base: UnifiedSaleRow[] = [];

    if (viewMode === 'transactions') {
      base = [...filteredTransactions];
    } else {
      const grouped = new Map<string, UnifiedSaleRow>();
      filteredTransactions.forEach(r => {
        const key = `${r.category}::${r.itemTitle}`;
        const existing = grouped.get(key);
        if (!existing) {
          grouped.set(key, {
            ...r,
            id: `grp_${key}`,
            buyerLabel: '1 sale',
            buyerEmail: ''
          });
        } else {
          existing.units += r.units;
          existing.buyerLabel = `${existing.units} sales`;
          existing.grossDollars += r.grossDollars;
          existing.stripeFeeDollars += r.stripeFeeDollars;
          existing.creatorSplitDollars += r.creatorSplitDollars;
          existing.devCutDollars += r.devCutDollars;
          existing.netSatAmDollars += r.netSatAmDollars;
          if (r.dateMs > existing.dateMs) {
            existing.dateMs = r.dateMs;
            existing.timestamp = r.timestamp;
          }
        }
      });
      base = Array.from(grouped.values());
    }

    base.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') cmp = a.dateMs - b.dateMs;
      else if (sortField === 'itemTitle') cmp = a.itemTitle.localeCompare(b.itemTitle);
      else if (sortField === 'category') cmp = a.category.localeCompare(b.category);
      else if (sortField === 'units') cmp = a.units - b.units;
      else if (sortField === 'grossDollars') cmp = a.grossDollars - b.grossDollars;
      else if (sortField === 'creatorSplitDollars') cmp = a.creatorSplitDollars - b.creatorSplitDollars;
      else if (sortField === 'devCutDollars') cmp = a.devCutDollars - b.devCutDollars;
      else if (sortField === 'netSatAmDollars') cmp = a.netSatAmDollars - b.netSatAmDollars;
      return sortAsc ? cmp : -cmp;
    });

    return base;
  }, [filteredTransactions, viewMode, sortField, sortAsc]);

  // Auto-select visible rows on initial load or when switching viewMode
  useEffect(() => {
    if (!hasInitializedSelection && displayRows.length > 0) {
      setSelectedIds(new Set(displayRows.map(r => r.id)));
      setHasInitializedSelection(true);
    }
  }, [displayRows, hasInitializedSelection]);

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(prev => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'itemTitle' || field === 'category');
    }
  };

  const visibleIdSet = useMemo(() => new Set(displayRows.map(r => r.id)), [displayRows]);
  const selectedRows = useMemo(
    () => displayRows.filter(r => selectedIds.has(r.id)),
    [displayRows, selectedIds]
  );

  const handleSelectAllVisible = () => {
    setSelectedIds(new Set(displayRows.map(r => r.id)));
  };

  const handleSelectNone = () => {
    setSelectedIds(new Set());
  };

  const toggleSingleRow = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sumRows = (list: UnifiedSaleRow[]) =>
    list.reduce(
      (acc, r) => {
        acc.units += r.units;
        acc.gross += r.grossDollars;
        acc.fee += r.stripeFeeDollars;
        acc.creator += r.creatorSplitDollars;
        acc.dev += r.devCutDollars;
        acc.net += r.netSatAmDollars;
        return acc;
      },
      { units: 0, gross: 0, fee: 0, creator: 0, dev: 0, net: 0 }
    );

  const filteredTotals = useMemo(() => sumRows(displayRows), [displayRows]);
  const selectedTotals = useMemo(() => sumRows(selectedRows), [selectedRows]);

  const exportCsv = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one row (or click "Select All") before exporting.');
      return;
    }

    const escapeCsv = (val: any) => {
      const s = String(val ?? '');
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    const headers = [
      viewMode === 'grouped_items' ? 'Latest Sale Date' : 'Date & Time',
      'Item / Product Title',
      'Category',
      viewMode === 'grouped_items' ? 'Units Sold' : 'Buyer',
      'Buyer Email',
      'Creator / Partner',
      'Units',
      'Gross ($)',
      'Est. Stripe Fee ($)',
      'Creator Split ($)',
      'Dev Cut ($)',
      'Net Sat AM ($)',
      'Status'
    ];

    const lines = [headers.map(escapeCsv).join(',')];

    selectedRows.forEach(r => {
      const dtLabel = r.dateMs
        ? new Date(r.dateMs).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          })
        : 'N/A';

      lines.push(
        [
          dtLabel,
          r.itemTitle,
          r.category,
          r.buyerLabel,
          r.buyerEmail,
          r.creatorLabel,
          r.units,
          r.grossDollars.toFixed(2),
          r.stripeFeeDollars.toFixed(2),
          r.creatorSplitDollars.toFixed(2),
          r.devCutDollars.toFixed(2),
          r.netSatAmDollars.toFixed(2),
          r.status
        ]
          .map(escapeCsv)
          .join(',')
      );
    });

    lines.push(
      [
        'TOTALS',
        `${selectedRows.length} Selected Row(s)`,
        categoryFilter === 'all' ? 'All Categories' : categoryFilter,
        '',
        '',
        '',
        selectedTotals.units,
        selectedTotals.gross.toFixed(2),
        selectedTotals.fee.toFixed(2),
        selectedTotals.creator.toFixed(2),
        selectedTotals.dev.toFixed(2),
        selectedTotals.net.toFixed(2),
        ''
      ]
        .map(escapeCsv)
        .join(',')
    );

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saturday-am-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one row (or click "Select All") before exporting.');
      return;
    }

    const esc = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const win = window.open('', '_blank', 'width=1080,height=800');
    if (!win) {
      alert('Pop-up blocked! Please allow pop-ups for this site to export your PDF report.');
      return;
    }

    const rowsHtml = selectedRows
      .map(r => {
        const dtLabel = r.dateMs
          ? new Date(r.dateMs).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: '2-digit'
            })
          : 'N/A';
        return `
          <tr>
            <td>${esc(dtLabel)}</td>
            <td><strong>${esc(r.itemTitle)}</strong></td>
            <td>${esc(r.category)}</td>
            <td>${esc(r.buyerLabel)}</td>
            <td>${esc(r.creatorLabel)}</td>
            <td class="num">${r.units}</td>
            <td class="num">${formatMoney(r.grossDollars)}</td>
            <td class="num">${formatMoney(r.creatorSplitDollars)}</td>
            <td class="num">${formatMoney(r.devCutDollars)}</td>
            <td class="num strong">${formatMoney(r.netSatAmDollars)}</td>
          </tr>
        `;
      })
      .join('');

    win.document.write(`<!DOCTYPE html>
      <html>
        <head>
          <title>Saturday AM — Itemized Sales Report (${new Date().toISOString().slice(0, 10)})</title>
          <style>
            @page { size: landscape; margin: 14mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 0; padding: 20px; }
            .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #fe9a00; padding-bottom: 12px; margin-bottom: 18px; }
            h1 { margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 0.5px; }
            .meta { font-size: 11px; color: #4b5563; margin-top: 4px; }
            .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 18px; }
            .kpi { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; background: #f9fafb; }
            .kpi-label { font-size: 10px; text-transform: uppercase; color: #6b7280; font-weight: 700; }
            .kpi-val { font-size: 18px; font-weight: 900; margin-top: 3px; color: #111827; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th { background: #111827; color: #ffffff; text-transform: uppercase; font-size: 9px; letter-spacing: 0.6px; padding: 8px; text-align: left; }
            td { padding: 7px 8px; border-bottom: 1px solid #e5e7eb; }
            tr:nth-child(even) td { background: #f9fafb; }
            .num { text-align: right; font-variant-numeric: tabular-nums; }
            .strong { font-weight: 800; color: #047857; }
            tfoot td { background: #fef3c7 !important; font-weight: 900; border-top: 2px solid #111827; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>Saturday AM • Itemized Sales & Revenue Report</h1>
              <div class="meta">
                Category: ${esc(categoryFilter === 'all' ? 'All Categories' : categoryFilter)} •
                Time Window: ${esc(timePreset.toUpperCase())} •
                View: ${viewMode === 'grouped_items' ? 'Grouped by Item' : 'Itemized Transactions'}
              </div>
            </div>
            <div class="meta">Generated: ${esc(new Date().toLocaleString())}</div>
          </div>

          <div class="kpis">
            <div class="kpi"><div class="kpi-label">Units Selected</div><div class="kpi-val">${selectedTotals.units}</div></div>
            <div class="kpi"><div class="kpi-label">Gross Revenue</div><div class="kpi-val">${formatMoney(selectedTotals.gross)}</div></div>
            <div class="kpi"><div class="kpi-label">Creator Splits</div><div class="kpi-val">${formatMoney(selectedTotals.creator)}</div></div>
            <div class="kpi"><div class="kpi-label">Dev Allocation</div><div class="kpi-val">${formatMoney(selectedTotals.dev)}</div></div>
            <div class="kpi"><div class="kpi-label">Net Saturday AM</div><div class="kpi-val" style="color:#047857;">${formatMoney(selectedTotals.net)}</div></div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Item / Product</th>
                <th>Category</th>
                <th>${viewMode === 'grouped_items' ? 'Volume' : 'Buyer'}</th>
                <th>Creator / Partner</th>
                <th class="num">Units</th>
                <th class="num">Gross</th>
                <th class="num">Creator</th>
                <th class="num">Dev (7.5%)</th>
                <th class="num">Net Sat AM</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
            <tfoot>
              <tr>
                <td colspan="5">SELECTED REPORT TOTALS (${selectedRows.length} rows)</td>
                <td class="num">${selectedTotals.units}</td>
                <td class="num">${formatMoney(selectedTotals.gross)}</td>
                <td class="num">${formatMoney(selectedTotals.creator)}</td>
                <td class="num">${formatMoney(selectedTotals.dev)}</td>
                <td class="num strong">${formatMoney(selectedTotals.net)}</td>
              </tr>
            </tfoot>
          </table>
          <script>
            window.onload = function () {
              setTimeout(function () { window.print(); }, 250);
            };
          </script>
        </body>
      </html>`);
    win.document.close();
  };

  const allVisibleSelected =
    displayRows.length > 0 && displayRows.every(r => visibleIdSet.has(r.id) && selectedIds.has(r.id));

  const ActiveIcon = HeaderIcon || List;

  return (
    <div className="bg-black/90 border border-[#fe9a00]/40 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
      {/* HEADER + VIEW SWITCHER + EXPORT ACTIONS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <ActiveIcon className="w-4 h-4 text-[#fe9a00]" />
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-white">
              Itemized Sales Ledger &amp; Historical Export Engine
            </h3>
          </div>
          <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
            Sort &amp; filter every Store Bundle, Avatar Pack, Card Skin, Subscription, and Creator Tip across any historical window, select rows, and export as CSV or PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setViewMode('transactions');
                setHasInitializedSelection(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer ${
                viewMode === 'transactions'
                  ? 'bg-[#fe9a00] text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="w-3 h-3" /> Itemized Log
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('grouped_items');
                setHasInitializedSelection(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer ${
                viewMode === 'grouped_items'
                  ? 'bg-[#fe9a00] text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Layers className="w-3 h-3" /> Totals by Item
            </button>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV ({selectedRows.length})
          </button>

          <button
            type="button"
            onClick={exportPdf}
            className="px-3.5 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-[0_0_15px_rgba(254,154,0,0.3)] transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" /> Export PDF ({selectedRows.length})
          </button>
        </div>
      </div>

      {/* FILTER BAR: HISTORICAL TIME PRESETS + CATEGORY + SEARCH */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
            <Calendar className="w-3 h-3 inline mr-1 text-[#fe9a00]" /> Historical Time Window
          </label>
          <select
            value={timePreset}
            onChange={e => {
              setTimePreset(e.target.value as TimeRangePreset);
              setHasInitializedSelection(false);
            }}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#fe9a00]"
          >
            <option value="all">All-Time Historical Data</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="this_month">This Calendar Month</option>
            <option value="last_month">Last Calendar Month</option>
            <option value="90d">Last 90 Days (Quarter)</option>
            <option value="this_year">This Year (YTD)</option>
            <option value="custom">Custom Historical Date Range...</option>
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
            Category Filter
          </label>
          <select
            value={categoryFilter}
            onChange={e => {
              setCategoryFilter(e.target.value as any);
              setHasInitializedSelection(false);
            }}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#fe9a00]"
          >
            <option value="all">All Product Categories</option>
            {ALL_CATEGORIES.map(cat => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
            Search Item, Buyer, or Creator
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="e.g. Diwali, Zarqa, Annual..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
            />
          </div>
        </div>
      </div>

      {timePreset === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
          <div>
            <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
            />
          </div>
          <div>
            <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
              Through Date
            </label>
            <input
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
            />
          </div>
        </div>
      )}

      {/* SELECTION BAR + LIVE SUMMARY TOTALS */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSelectAllVisible}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5" /> Select All ({displayRows.length})
          </button>

          <button
            type="button"
            onClick={handleSelectNone}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Select None
          </button>

          <span className="text-[10px] font-bold text-zinc-400 ml-1">
            Checked for Export:{' '}
            <strong className="text-[#fe9a00]">
              {selectedRows.length} of {displayRows.length}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[10px] font-black uppercase tracking-wider">
          <span className="text-zinc-300">
            Units: <strong className="text-white">{filteredTotals.units.toLocaleString()}</strong>
          </span>
          <span className="text-zinc-600">•</span>
          <span className="text-zinc-300">
            Gross: <strong className="text-[#fe9a00]">{formatMoney(filteredTotals.gross)}</strong>
          </span>
          <span className="text-zinc-600">•</span>
          <span className="text-zinc-300">
            Creators: <strong className="text-purple-300">{formatMoney(filteredTotals.creator)}</strong>
          </span>
          <span className="text-zinc-600">•</span>
          <span className="text-zinc-300">
            Dev: <strong className="text-cyan-300">{formatMoney(filteredTotals.dev)}</strong>
          </span>
          <span className="text-zinc-600">•</span>
          <span className="text-emerald-400">
            Net Sat AM: <strong>{formatMoney(filteredTotals.net)}</strong>
          </span>
        </div>
      </div>

      {/* SORTABLE ITEMIZED SALES TABLE */}
      <div className="overflow-x-auto max-h-[460px] overflow-y-auto custom-scrollbar border border-zinc-800 rounded-xl">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead className="sticky top-0 z-10 bg-zinc-900 border-b border-zinc-800 text-[9px] font-black uppercase tracking-widest text-zinc-400">
            <tr>
              <th className="p-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={e => (e.target.checked ? handleSelectAllVisible() : handleSelectNone())}
                  className="accent-[#fe9a00] w-3.5 h-3.5 cursor-pointer"
                  title="Toggle All Visible Rows"
                />
              </th>
              <th
                onClick={() => handleToggleSort('date')}
                className="p-3 cursor-pointer hover:text-white select-none"
              >
                <span className="inline-flex items-center gap-1">
                  {viewMode === 'grouped_items' ? 'Last Sold' : 'Date'} <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleToggleSort('itemTitle')}
                className="p-3 cursor-pointer hover:text-white select-none"
              >
                <span className="inline-flex items-center gap-1">
                  Item / Product Sold <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleToggleSort('category')}
                className="p-3 cursor-pointer hover:text-white select-none"
              >
                <span className="inline-flex items-center gap-1">
                  Category <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th className="p-3">{viewMode === 'grouped_items' ? 'Creator / Partner' : 'Buyer'}</th>
              <th
                onClick={() => handleToggleSort('units')}
                className="p-3 text-right cursor-pointer hover:text-white select-none"
              >
                <span className="inline-flex items-center justify-end gap-1">
                  Qty <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleToggleSort('grossDollars')}
                className="p-3 text-right cursor-pointer hover:text-white select-none text-[#fe9a00]"
              >
                <span className="inline-flex items-center justify-end gap-1">
                  Gross <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleToggleSort('creatorSplitDollars')}
                className="p-3 text-right cursor-pointer hover:text-white select-none text-purple-300"
              >
                <span className="inline-flex items-center justify-end gap-1">
                  Creator <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleToggleSort('devCutDollars')}
                className="p-3 text-right cursor-pointer hover:text-white select-none text-cyan-300"
              >
                <span className="inline-flex items-center justify-end gap-1">
                  Dev <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleToggleSort('netSatAmDollars')}
                className="p-3 text-right cursor-pointer hover:text-white select-none text-emerald-400"
              >
                <span className="inline-flex items-center justify-end gap-1">
                  Net Sat AM <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 text-xs font-bold">
            {displayRows.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="p-10 text-center text-zinc-500 font-black uppercase tracking-widest text-xs"
                >
                  No sales match the selected category / date filter.
                </td>
              </tr>
            ) : (
              displayRows.map(row => {
                const isChecked = selectedIds.has(row.id);
                const dateFormatted = row.dateMs
                  ? new Date(row.dateMs).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })
                  : 'Recent';

                return (
                  <tr
                    key={row.id}
                    onClick={() => toggleSingleRow(row.id)}
                    className={`transition-colors cursor-pointer ${
                      isChecked ? 'bg-zinc-950/90 hover:bg-zinc-900' : 'bg-black/40 opacity-60 hover:opacity-90'
                    }`}
                  >
                    <td className="p-3 text-center" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSingleRow(row.id)}
                        className="accent-[#fe9a00] w-3.5 h-3.5 cursor-pointer"
                      />
                    </td>
                    <td className="p-3 text-[11px] text-zinc-400 whitespace-nowrap">
                      {dateFormatted}
                    </td>
                    <td className="p-3">
                      <span className="font-black text-white block">{row.itemTitle}</span>
                      {viewMode === 'transactions' && row.creatorLabel !== 'Saturday AM' && (
                        <span className="text-[9px] text-[#fe9a00] uppercase tracking-wider">
                          Supports: {row.creatorLabel}
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-black uppercase tracking-wider text-zinc-200 whitespace-nowrap">
                        {row.category}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-zinc-300 truncate max-w-[170px]">
                      {viewMode === 'grouped_items' ? row.creatorLabel : row.buyerLabel}
                    </td>
                    <td className="p-3 text-right font-black text-white">{row.units}</td>
                    <td className="p-3 text-right font-black text-[#fe9a00]">
                      {formatMoney(row.grossDollars)}
                    </td>
                    <td className="p-3 text-right text-purple-300">
                      {formatMoney(row.creatorSplitDollars)}
                    </td>
                    <td className="p-3 text-right text-cyan-300">
                      {formatMoney(row.devCutDollars)}
                    </td>
                    <td className="p-3 text-right font-black text-emerald-400">
                      {formatMoney(row.netSatAmDollars)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {displayRows.length > 0 && (
            <tfoot className="sticky bottom-0 bg-zinc-900 border-t-2 border-[#fe9a00] text-xs font-black">
              <tr>
                <td colSpan={5} className="p-3 uppercase tracking-widest text-[#fe9a00]">
                  Selected Export Totals ({selectedRows.length} checked)
                </td>
                <td className="p-3 text-right text-white">{selectedTotals.units}</td>
                <td className="p-3 text-right text-[#fe9a00]">{formatMoney(selectedTotals.gross)}</td>
                <td className="p-3 text-right text-purple-300">{formatMoney(selectedTotals.creator)}</td>
                <td className="p-3 text-right text-cyan-300">{formatMoney(selectedTotals.dev)}</td>
                <td className="p-3 text-right text-emerald-400">{formatMoney(selectedTotals.net)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

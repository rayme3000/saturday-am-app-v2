import React, { useState, useMemo } from 'react';
import {
  Download,
  FileText,
  CheckSquare,
  Square,
  X,
  Calendar
} from 'lucide-react';
import { buildUnifiedSalesRows, type UnifiedSaleRow } from './ItemizedSalesReportSection';

export type ExportSectionId =
  | 'kpis_growth'
  | 'visitor_funnel'
  | 'global_geo'
  | 'plus_velocity'
  | 'peak_active'
  | 'itemized_sales'
  | 'sales_roadmap'
  | 'upsell_funnel'
  | 'feature_engagement'
  | 'series_performance';

interface SectionOption {
  id: ExportSectionId;
  title: string;
  subtitle: string;
  badge: string;
}

type SalesWindowPreset = 'all' | '7d' | '30d' | 'this_month' | 'last_month' | 'this_year';

interface ExportButtonProps {
  computed: any;
  livePresenceSummary: any;
  rawTables: any;
  audienceMode: 'fans_only' | 'staff_creators_only' | 'all_combined';
  planMilestones: any[];
}

const ALL_SECTION_IDS: ExportSectionId[] = [
  'kpis_growth',
  'visitor_funnel',
  'global_geo',
  'plus_velocity',
  'peak_active',
  'itemized_sales',
  'sales_roadmap',
  'upsell_funnel',
  'feature_engagement',
  'series_performance'
];

const money = (v: any): string => `$${Number(v || 0).toFixed(2)}`;
const num = (v: any): string => Number(v || 0).toLocaleString();

export const AnalyticsMasterExportButton: React.FC<ExportButtonProps> = ({
  computed,
  livePresenceSummary,
  rawTables,
  audienceMode,
  planMilestones
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSections, setSelectedSections] = useState<Set<ExportSectionId>>(
    () => new Set(ALL_SECTION_IDS)
  );
  const [salesWindow, setSalesWindow] = useState<SalesWindowPreset>('all');

  const allSalesRows = useMemo<UnifiedSaleRow[]>(
    () => buildUnifiedSalesRows(rawTables, audienceMode),
    [rawTables, audienceMode]
  );

  const filteredSalesRows = useMemo<UnifiedSaleRow[]>(() => {
    if (salesWindow === 'all') return allSalesRows;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let minMs = 0;
    let maxMs = Number.MAX_SAFE_INTEGER;

    if (salesWindow === '7d') minMs = startOfToday - 7 * 86400000;
    else if (salesWindow === '30d') minMs = startOfToday - 30 * 86400000;
    else if (salesWindow === 'this_month') {
      minMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    } else if (salesWindow === 'last_month') {
      minMs = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      maxMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime() - 1;
    } else if (salesWindow === 'this_year') {
      minMs = new Date(now.getFullYear(), 0, 1).getTime();
    }
    return allSalesRows.filter(r => r.dateMs >= minMs && r.dateMs <= maxMs);
  }, [allSalesRows, salesWindow]);

  const audienceLabel =
    audienceMode === 'fans_only'
      ? 'Pure Fans Only'
      : audienceMode === 'staff_creators_only'
      ? 'Creators & Staff Only'
      : 'All Accounts Combined';

  const sectionOptions = useMemo<SectionOption[]>(() => {
    if (!computed) return [];
    const {
      globalStats,
      visitorFunnelStats,
      geoStats,
      growthStats,
      peakActiveStats,
      upsellPopupFunnelRows,
      engagementBreakdown,
      seriesStats
    } = computed;

    return [
      {
        id: 'kpis_growth',
        title: 'Executive KPIs & New Account Signups',
        subtitle: 'Total accounts, PLUS conversion, 30d active retention, chapters read & signup velocity',
        badge: `${num(globalStats?.total_users)} Users`
      },
      {
        id: 'visitor_funnel',
        title: 'Unique App Visitors & Signup Conversion Funnel',
        subtitle: 'Today, 7-day, 30-day & lifetime unique visitors and signup conversion rates',
        badge: `${num(visitorFunnelStats?.visitorsLifetime)} Visitors`
      },
      {
        id: 'global_geo',
        title: 'Global Readership & International Audience Breakdown',
        subtitle: 'Cloudflare Edge regional split, international share % & top countries table',
        badge: `${num(geoStats?.countriesCount)} Countries`
      },
      {
        id: 'plus_velocity',
        title: 'PLUS Subscriber Signups & Upgrades Velocity',
        subtitle: 'Monthly ($1.99) vs. Annual ($20) plan mix and Today / 7d / 30d upgrade counts',
        badge: `${num(growthStats?.activeMonthlyPlanCount + growthStats?.activeAnnualPlanCount)} Active PLUS`
      },
      {
        id: 'peak_active',
        title: 'Peak Active Users — High-Water Marks',
        subtitle: 'All-time DAU, WAU, and MAU records with dates set vs. current period',
        badge: `Peak MAU: ${num(peakActiveStats?.peakMonthCount)}`
      },
      {
        id: 'itemized_sales',
        title: 'Itemized Sales & Revenue Ledger',
        subtitle: 'Every Store Bundle, Avatar Pack, Card Skin, Subscription & Creator Tip + Net splits',
        badge: `${num(filteredSalesRows.length)} Sales`
      },
      {
        id: 'sales_roadmap',
        title: 'Sales Goals & Master Plan Roadmap (1k–10k)',
        subtitle: 'Unit economics, net retained cash breakdown & Milestone 1–4 benchmarks',
        badge: `4 Milestones`
      },
      {
        id: 'upsell_funnel',
        title: 'Upsell Pop-Up Conversion Performance',
        subtitle: 'Impressions, video plays, CTA clicks, CTR %, checkouts started & paid conversions',
        badge: `${num(upsellPopupFunnelRows?.length)} Campaigns`
      },
      {
        id: 'feature_engagement',
        title: 'Feature Engagement & Session Telemetry',
        subtitle: 'Hypes by target, likes, Smart Comments, loadouts, Hype Cards, Bingo Book & video ads',
        badge: `${num(engagementBreakdown?.totalHypes)} Hypes`
      },
      {
        id: 'series_performance',
        title: 'Series Performance Breakdown',
        subtitle: 'All visible series ranked by reads, 100% completions, CTR %, hypes, likes & comments',
        badge: `${num(seriesStats?.length)} Series`
      }
    ];
  }, [computed, filteredSalesRows.length]);

  const toggleSection = (id: ExportSectionId) => {
    setSelectedSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => setSelectedSections(new Set(ALL_SECTION_IDS));
  const handleSelectNone = () => setSelectedSections(new Set());

  // Build structured tables for each checked section (shared by CSV and PDF exporters)
  const buildStructuredReportSections = () => {
    const sectionsOut: {
      title: string;
      headers: string[];
      rows: (string | number)[][];
    }[] = [];

    const {
      globalStats,
      growthStats,
      visitorFunnelStats,
      geoStats,
      peakActiveStats,
      telemetryStats,
      engagementBreakdown,
      salesPlanProgress,
      upsellPopupFunnelRows,
      upsellTotals,
      seriesStats
    } = computed;

    const convRate =
      globalStats.total_users > 0
        ? ((globalStats.premium_users / globalStats.total_users) * 100).toFixed(1) + '%'
        : '0.0%';
    const retentionRate =
      globalStats.total_users > 0
        ? Math.min(100, (globalStats.active_30d / globalStats.total_users) * 100).toFixed(1) + '%'
        : '0.0%';
    const compRatio =
      globalStats.reads_lifetime > 0
        ? Math.min(100, (globalStats.completed_lifetime / globalStats.reads_lifetime) * 100).toFixed(1) + '%'
        : '0.0%';

    if (selectedSections.has('kpis_growth')) {
      sectionsOut.push({
        title: '1. Executive KPIs, Realtime Pulse & Account Signups',
        headers: ['Metric', 'Current Value', 'Comparison / Context'],
        rows: [
          ['Realtime Users Online Now', livePresenceSummary?.totalOnline ?? 1, `Visitors: ${livePresenceSummary?.visitorsOnline ?? 0} | Free: ${livePresenceSummary?.freeFansOnline ?? 0} | PLUS: ${livePresenceSummary?.plusMembersOnline ?? 0}`],
          ['Total Registered Accounts', globalStats.total_users, `Free: ${globalStats.free_users} | PLUS: ${globalStats.premium_users} (${convRate})`],
          ['Active Users (Today / 7d / 30d)', `${globalStats.active_today} / ${globalStats.active_7d} / ${globalStats.active_30d}`, `${retentionRate} 30-Day Active Retention`],
          ['Chapters Opened (Lifetime)', globalStats.reads_lifetime, `${globalStats.completed_lifetime} Completed 100% (${compRatio})`],
          ['Chapter Reads (Today / 7d / 30d)', `${globalStats.reads_today} / ${globalStats.reads_week} / ${globalStats.reads_month}`, `Prior 30d: ${globalStats.reads_last_month}`],
          ['New Account Signups Today', growthStats.newUsersToday, `Yesterday: ${growthStats.newUsersYesterday}`],
          ['New Account Signups (Last 7 Days)', growthStats.newUsersWeek, `Prior 7d: ${growthStats.newUsersLastWeek}`],
          ['New Account Signups (Last 30 Days)', growthStats.newUsersMonth, `Prior 30d: ${growthStats.newUsersLastMonth}`]
        ]
      });
    }

    if (selectedSections.has('visitor_funnel')) {
      sectionsOut.push({
        title: '2. Unique App Visitors & Visitor-to-Signup Conversion Funnel',
        headers: ['Window', 'Unique Visitors', 'Prior Period Visitors', 'New Signups', 'Signup Conversion %'],
        rows: [
          ['Today', visitorFunnelStats.visitorsToday, visitorFunnelStats.visitorsYesterday, growthStats.newUsersToday, `${visitorFunnelStats.convTodayPct}%`],
          ['Last 7 Days', visitorFunnelStats.visitorsWeek, visitorFunnelStats.visitorsLastWeek, growthStats.newUsersWeek, `${visitorFunnelStats.convWeekPct}%`],
          ['Last 30 Days', visitorFunnelStats.visitorsMonth, visitorFunnelStats.visitorsLastMonth, growthStats.newUsersMonth, `${visitorFunnelStats.convMonthPct}%`],
          ['Lifetime', visitorFunnelStats.visitorsLifetime, '—', globalStats.total_users, `${visitorFunnelStats.convLifetimePct}%`]
        ]
      });
    }

    if (selectedSections.has('global_geo')) {
      const regionRows: (string | number)[][] = Object.entries(geoStats.regionCounts30d || {}).map(
        ([reg, cnt]) => {
          const share =
            geoStats.geoTaggedVisitors30d > 0
              ? ((Number(cnt) / geoStats.geoTaggedVisitors30d) * 100).toFixed(1) + '%'
              : '0.0%';
          return [`[Region] ${reg}`, reg, '—', '—', Number(cnt), share, '—'];
        }
      );

      const countryRows: (string | number)[][] = (geoStats.topCountries || []).map((c: any) => [
        `${c.name} (${c.code})`,
        c.regionLabel,
        c.visitorsToday,
        c.visitors7d,
        c.visitors30d,
        `${Number(c.sharePct || 0).toFixed(1)}%`,
        `${c.signups30d} (${Number(c.convPct || 0).toFixed(1)}%)`
      ]);

      sectionsOut.push({
        title: `3. Global Readership & International Audience Breakdown (${geoStats.internationalSharePct}% International • ${geoStats.countriesCount} Countries)`,
        headers: ['Country / Region', 'Region Bucket', 'Today', 'Last 7d', 'Last 30d', '30d Share %', '30d Signups (Conv %)'],
        rows: [...regionRows, ...countryRows]
      });
    }

    if (selectedSections.has('plus_velocity')) {
      sectionsOut.push({
        title: '4. PLUS Subscriber Signups & Upgrades Velocity ($1.99/mo & $20/yr)',
        headers: ['Period', 'Total PLUS Upgrades', 'Monthly Plan ($1.99)', 'Annual Plan ($20)', 'Prior Period Total'],
        rows: [
          ['Active Total Now', globalStats.premium_users, growthStats.activeMonthlyPlanCount, growthStats.activeAnnualPlanCount, '—'],
          ['Today', growthStats.plusToday, growthStats.plusTodayMonthly, growthStats.plusTodayAnnual, growthStats.plusYesterday],
          ['Last 7 Days', growthStats.plusWeek, growthStats.plusWeekMonthly, growthStats.plusWeekAnnual, growthStats.plusLastWeek],
          ['Last 30 Days', growthStats.plusMonth, growthStats.plusMonthMonthly, growthStats.plusMonthAnnual, growthStats.plusLastMonth]
        ]
      });
    }

    if (selectedSections.has('peak_active')) {
      sectionsOut.push({
        title: '5. Peak Active Users — All-Time High-Water Marks',
        headers: ['Record Type', 'Peak Registered Users', 'Date / Window Achieved', 'Current Period Active'],
        rows: [
          ['Peak Active Day (DAU)', peakActiveStats.peakDayCount, peakActiveStats.peakDayLabel, `Today: ${peakActiveStats.currentDayActive}`],
          ['Peak Active Week (WAU)', peakActiveStats.peakWeekCount, peakActiveStats.peakWeekLabel, `Last 7d: ${peakActiveStats.currentWeekActive}`],
          ['Peak Active Month (MAU)', peakActiveStats.peakMonthCount, peakActiveStats.peakMonthLabel, `Last 30d: ${peakActiveStats.currentMonthActive}`]
        ]
      });
    }

    if (selectedSections.has('itemized_sales')) {
      const totals = filteredSalesRows.reduce(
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

      const sRows: (string | number)[][] = filteredSalesRows.map(r => [
        r.dateMs ? new Date(r.dateMs).toLocaleDateString('en-US') : 'Recent',
        r.itemTitle,
        r.category,
        r.buyerLabel,
        r.creatorLabel,
        r.units,
        money(r.grossDollars),
        money(r.stripeFeeDollars),
        money(r.creatorSplitDollars),
        money(r.devCutDollars),
        money(r.netSatAmDollars),
        r.status
      ]);

      sRows.push([
        'TOTALS',
        `${filteredSalesRows.length} Transactions (${salesWindow.toUpperCase()})`,
        'All Categories',
        '',
        '',
        totals.units,
        money(totals.gross),
        money(totals.fee),
        money(totals.creator),
        money(totals.dev),
        money(totals.net),
        ''
      ]);

      sectionsOut.push({
        title: `6. Itemized Sales & Revenue Ledger (Window: ${salesWindow.toUpperCase()})`,
        headers: ['Date', 'Item / Product', 'Category', 'Buyer', 'Creator / Partner', 'Units', 'Gross', 'Est. Fee', 'Creator Split', 'Dev Cut', 'Net Sat AM', 'Status'],
        rows: sRows
      });
    }

    if (selectedSections.has('sales_roadmap')) {
      const roadmapRows: (string | number)[][] = [
        [
          'Current Live Actuals',
          salesPlanProgress.totalReaders,
          `${salesPlanProgress.paidSubs} (${salesPlanProgress.monthlySubsCount}M / ${salesPlanProgress.annualSubsCount}A)`,
          money(salesPlanProgress.netTotalSubCashYr),
          money(salesPlanProgress.netAdCashYr),
          `${money(salesPlanProgress.netBundleCashYr)} (${salesPlanProgress.actualBundlesSoldCount} sold)`,
          money(salesPlanProgress.combinedCompanyNetCashYr),
          money(salesPlanProgress.estMonthlyNetCashFlow)
        ],
        ...(planMilestones || []).map((m: any) => [
          m.name,
          m.targetReaders,
          `${m.targetPaidSubs} (${m.targetMonthlySubs}M / ${m.targetAnnualSubs}A)`,
          money(m.targetSubNetYr),
          money(m.targetAdNetYr),
          `${money(m.targetBundleNetYr)} (${m.targetBundlesSoldYr} goal)`,
          money(m.targetCombinedNetYr),
          money(m.targetMonthlyCashFlow)
        ])
      ];

      sectionsOut.push({
        title: '7. Sales Goals & Master Plan Roadmap (1,000 to 10,000 Readers)',
        headers: ['Tier', 'Active Readers', 'Paying Subs', 'Subs Net/Yr', 'Ad Net/Yr', 'Bundles Net/Yr', 'Combined Net/Yr', 'Est. Monthly Net'],
        rows: roadmapRows
      });
    }

    if (selectedSections.has('upsell_funnel')) {
      const uRows: (string | number)[][] = (upsellPopupFunnelRows || []).map((r: any) => [
        r.title,
        r.badge,
        r.popupType,
        r.targetAudience,
        r.impressions,
        r.videoWatches,
        r.clicks,
        `${Number(r.ctrPct || 0).toFixed(1)}%`,
        r.checkoutsStarted,
        r.paidConversions,
        `${Number(r.clickToPaidPct || 0).toFixed(1)}%`,
        money(r.revenueDollars)
      ]);

      uRows.push([
        'TOTALS',
        '',
        'All Popups',
        '',
        upsellTotals.impressions,
        upsellTotals.videoWatches,
        upsellTotals.clicks,
        upsellTotals.impressions > 0 ? `${((upsellTotals.clicks / upsellTotals.impressions) * 100).toFixed(1)}%` : '0.0%',
        upsellTotals.checkoutsStarted,
        upsellTotals.paidConversions,
        upsellTotals.clicks > 0 ? `${((upsellTotals.paidConversions / upsellTotals.clicks) * 100).toFixed(1)}%` : '0.0%',
        money(upsellTotals.revenueDollars)
      ]);

      sectionsOut.push({
        title: '8. Upsell Pop-Up Conversion Performance Funnel',
        headers: ['Popup Title', 'Badge', 'Type', 'Audience', 'Impressions', 'Video Plays', 'CTA Clicks', 'CTR %', 'Checkouts', 'Paid Subs', 'Click->Paid %', 'Revenue'],
        rows: uRows
      });
    }

    if (selectedSections.has('feature_engagement')) {
      sectionsOut.push({
        title: '9. Feature Engagement & Verified Session Telemetry',
        headers: ['Feature / Telemetry Metric', 'Total Count', 'Breakdown / Details'],
        rows: [
          ['Unique Sessions / Unique Visitors', `${num(telemetryStats.total_sessions)} / ${num(telemetryStats.unique_visitors)}`, `Shop Visits: ${num(telemetryStats.store_visits)} | Hero Banner Clicks: ${num(telemetryStats.banner_clicks)}`],
          ['Chapters Opened vs. 100% Completed', `${num(engagementBreakdown.chapterReads)} / ${num(engagementBreakdown.completedChapters)}`, `Completion Ratio: ${compRatio}`],
          ['Total Hypes Dropped', engagementBreakdown.totalHypes, `Series: ${engagementBreakdown.hypesByTarget.series} | Chapters: ${engagementBreakdown.hypesByTarget.chapter} | Characters: ${engagementBreakdown.hypesByTarget.character} | Creators: ${engagementBreakdown.hypesByTarget.creator}`],
          ['Total Heart Likes', engagementBreakdown.totalLikes, `Series: ${engagementBreakdown.seriesLikes} | Chapters: ${engagementBreakdown.chapterLikes} | Characters: ${engagementBreakdown.characterLikes} | Creators: ${engagementBreakdown.creatorLikes}`],
          ['Smart Comments (Page Reacts)', engagementBreakdown.quickReacts, 'In-reader page reactions'],
          ['Series Discussion Comments', engagementBreakdown.comments, 'Public comment threads'],
          ['Direct Creator Tips', `${money(engagementBreakdown.creatorTipsDollars)} (${engagementBreakdown.creatorTipsCount} tips)`, 'Direct creator support'],
          ['Profile Loadout Customizations', engagementBreakdown.profileLoadoutCustomizations, `Fans w/ Loadout: ${engagementBreakdown.profilesWithAnyLoadout} (Top 5: ${engagementBreakdown.profilesWithTopFive}, Avatars: ${engagementBreakdown.profilesWithAvatar}, Skins: ${engagementBreakdown.profilesWithCardSkin})`],
          ['Virtual Hype Card Opens', engagementBreakdown.hypeCardOpens, `Equipped Custom Skins: ${engagementBreakdown.profilesWithCardSkin}`],
          ['Bingo Book Autograph Hunts', engagementBreakdown.bingoBookInteractions, `Active Event PINs: ${engagementBreakdown.activeBingoCodesCount}`],
          ['Leaderboard Participation', engagementBreakdown.leaderboardEngagements, `Ranked Active Fans: ${engagementBreakdown.activeRankedLeaderboardFans}`],
          ['Rewarded Video Ad Plays', engagementBreakdown.rewardedAdWatches, `Chapter Unlocks: ${engagementBreakdown.rewardedAdUnlocks} | Ad CTA Clicks: ${engagementBreakdown.rewardedAdClicks} | Upsell Video Plays: ${telemetryStats.upsell_videos_watched}`]
        ]
      });
    }

    if (selectedSections.has('series_performance')) {
      const sortedSeries = [...(seriesStats || [])].sort(
        (a: any, b: any) => (b.engagement_score || 0) - (a.engagement_score || 0)
      );
      sectionsOut.push({
        title: '10. Series Performance Breakdown (Ranked by Engagement Score)',
        headers: ['Rank', 'Series Title', 'Creator', 'Page Visits', 'Chapters Read', '100% Completed', 'Read CTR %', 'Hypes', 'Likes', 'Smart Reacts', 'Comments', '30d Trend %', 'Engagement Score'],
        rows: sortedSeries.map((s: any, idx: number) => [
          `#${idx + 1}`,
          s.title,
          s.creator_name,
          s.page_visits,
          s.total_reads,
          s.completed_reads,
          `${Number(s.ctr_percentage || 0).toFixed(1)}%`,
          s.total_hypes,
          s.total_likes,
          s.total_reacts,
          s.total_comments,
          `${Number(s.trend_percentage || 0).toFixed(1)}%`,
          s.engagement_score
        ])
      });
    }

    return sectionsOut;
  };

  const handleExportMasterCsv = () => {
    if (selectedSections.size === 0) {
      alert('Please check at least one data section (or click "Select All") to export.');
      return;
    }

    const escCsv = (v: any) => {
      const s = String(v ?? '');
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    const reportBlocks = buildStructuredReportSections();
    const lines: string[] = [
      ['SATURDAY AM — MASTER ANALYTICS REPORT', `Generated: ${new Date().toLocaleString()}`, `Audience Filter: ${audienceLabel}`].map(escCsv).join(','),
      ''
    ];

    reportBlocks.forEach(block => {
      lines.push([`=== ${block.title.toUpperCase()} ===`].map(escCsv).join(','));
      lines.push(block.headers.map(escCsv).join(','));
      block.rows.forEach(r => {
        lines.push(r.map(escCsv).join(','));
      });
      lines.push('');
    });

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saturday-am-master-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportMasterPdf = () => {
    if (selectedSections.size === 0) {
      alert('Please check at least one data section (or click "Select All") to export.');
      return;
    }

    const escHtml = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const win = window.open('', '_blank', 'width=1140,height=860');
    if (!win) {
      alert('Pop-up blocked! Please allow pop-ups for this site to export your PDF report.');
      return;
    }

    const reportBlocks = buildStructuredReportSections();
    const blocksHtml = reportBlocks
      .map(
        block => `
        <div class="section">
          <h2>${escHtml(block.title)}</h2>
          <table>
            <thead>
              <tr>${block.headers.map(h => `<th>${escHtml(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${block.rows
                .map((row, rIdx) => {
                  const isTotalRow = String(row[0] || '') === 'TOTALS';
                  return `<tr class="${isTotalRow ? 'totals-row' : rIdx % 2 === 1 ? 'zebra' : ''}">${row
                    .map(cell => `<td>${escHtml(cell)}</td>`)
                    .join('')}</tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `
      )
      .join('');

    win.document.write(`<!DOCTYPE html>
      <html>
        <head>
          <title>Saturday AM — Master Analytics Report (${new Date().toISOString().slice(0, 10)})</title>
          <style>
            @page { size: landscape; margin: 12mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 0; padding: 18px; font-size: 11px; }
            .report-header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #fe9a00; padding-bottom: 10px; margin-bottom: 18px; }
            h1 { margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 0.5px; }
            .sub { font-size: 11px; color: #4b5563; margin-top: 4px; font-weight: 600; }
            .section { margin-bottom: 22px; page-break-inside: avoid; }
            h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 8px 0; padding: 6px 10px; background: #111827; color: #fe9a00; border-radius: 6px; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; }
            th { background: #f3f4f6; color: #111827; font-weight: 800; text-transform: uppercase; font-size: 9px; letter-spacing: 0.4px; padding: 6px 7px; border-bottom: 2px solid #d1d5db; text-align: left; }
            td { padding: 6px 7px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
            tr.zebra td { background: #f9fafb; }
            tr.totals-row td { background: #fef3c7 !important; font-weight: 900; border-top: 2px solid #111827; }
          </style>
        </head>
        <body>
          <div class="report-header">
            <div>
              <h1>Saturday AM • Master App Analytics &amp; Revenue Report</h1>
              <div class="sub">Audience Filter: ${escHtml(audienceLabel)} • Sections Included: ${reportBlocks.length} of ${ALL_SECTION_IDS.length}</div>
            </div>
            <div class="sub">Generated: ${escHtml(new Date().toLocaleString())}</div>
          </div>
          ${blocksHtml}
          <script>
            window.onload = function () {
              setTimeout(function () { window.print(); }, 300);
            };
          </script>
        </body>
      </html>`);
    win.document.close();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-widest shadow-[0_0_15px_rgba(254,154,0,0.3)] transition-all cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 stroke-[2.5]" /> Export Full Report
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-7 max-w-3xl w-full max-h-[90vh] flex flex-col gap-5 shadow-[0_0_60px_rgba(254,154,0,0.3)] text-white"
          >
            {/* MODAL HEADER */}
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4 shrink-0">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block mb-0.5">
                  Custom &amp; Full-Platform Report Builder
                </span>
                <h3 className="text-lg sm:text-xl font-black italic uppercase tracking-wider text-white">
                  Export Analytics Dashboard Data (CSV / PDF)
                </h3>
                <p className="text-[11px] text-zinc-400 font-bold mt-0.5">
                  Active Audience Filter: <strong className="text-emerald-400">{audienceLabel}</strong> • Check all or pick individual sections below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* SELECT ALL / NONE + SALES WINDOW SELECTOR */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black border border-zinc-800 rounded-2xl p-3.5 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-3 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" /> Select Everything ({ALL_SECTION_IDS.length})
                </button>
                <button
                  type="button"
                  onClick={handleSelectNone}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" /> Select None
                </button>
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 ml-1">
                  <strong className="text-[#fe9a00]">{selectedSections.size}</strong> / {ALL_SECTION_IDS.length} Checked
                </span>
              </div>

              {selectedSections.has('itemized_sales') && (
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#fe9a00]" /> Sales Window:
                  </span>
                  <select
                    value={salesWindow}
                    onChange={e => setSalesWindow(e.target.value as SalesWindowPreset)}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-black text-white cursor-pointer"
                  >
                    <option value="all">All-Time</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="this_month">This Month</option>
                    <option value="last_month">Last Month</option>
                    <option value="this_year">This Year (YTD)</option>
                  </select>
                </div>
              )}
            </div>

            {/* CHECKBOX GRID OF ALL 10 ANALYTICS SECTIONS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1 custom-scrollbar flex-1">
              {sectionOptions.map(sec => {
                const checked = selectedSections.has(sec.id);
                return (
                  <div
                    key={sec.id}
                    onClick={() => toggleSection(sec.id)}
                    className={`rounded-2xl p-3.5 border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      checked
                        ? 'bg-zinc-900/95 border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.12)]'
                        : 'bg-black/60 border-zinc-800 opacity-65 hover:opacity-100 hover:border-zinc-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSection(sec.id)}
                      onClick={e => e.stopPropagation()}
                      className="accent-[#fe9a00] w-4 h-4 mt-0.5 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-white leading-tight">
                          {sec.title}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-black border border-zinc-700 text-[8px] font-black uppercase tracking-wider text-[#fe9a00] shrink-0">
                          {sec.badge}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-400 font-bold leading-snug mt-1">
                        {sec.subtitle}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* EXPORT FOOTER BUTTONS */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-zinc-800 pt-4 shrink-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white text-xs font-black uppercase tracking-widest cursor-pointer"
              >
                Close
              </button>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={handleExportMasterCsv}
                  className="flex-1 sm:flex-initial px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 stroke-[2.5]" /> Export Selected CSV ({selectedSections.size})
                </button>

                <button
                  type="button"
                  onClick={handleExportMasterPdf}
                  className="flex-1 sm:flex-initial px-6 py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.4)] transition-all cursor-pointer"
                >
                  <FileText className="w-4 h-4 stroke-[2.5]" /> Export Selected PDF ({selectedSections.size})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

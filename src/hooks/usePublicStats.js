import { useMemo } from 'react';
import { ISSUE_CATEGORIES, ISSUE_STATUSES } from '../lib/constants';
import { useIssues } from './useIssues';

const STATUS_COLORS = {
  reported: '#e11d48',    // rose-600
  assigned: '#d97706',    // amber-600
  in_progress: '#0284c7', // sky-600
  resolved: '#059669',    // emerald-600
};

export function usePublicStats() {
  const { issues, loading, error, refetch } = useIssues({ excludeRejected: false });

  const stats = useMemo(() => {
    const validIssues = issues.filter((i) => i.status !== 'rejected');
    const resolvedIssues = validIssues.filter((i) => i.status === 'resolved');
    const activeIssues = validIssues.filter((i) =>
      ['reported', 'assigned', 'in_progress'].includes(i.status)
    );

    const totalReports = validIssues.length;
    const activeCount = activeIssues.length;
    const resolvedCount = resolvedIssues.length;
    const resolutionRate =
      totalReports > 0 ? Math.round((resolvedCount / totalReports) * 100) : 0;

    // Average resolution time in hours
    const durationsHrs = resolvedIssues
      .filter((i) => i.resolved_at && i.created_at)
      .map((i) => Math.max(0, (new Date(i.resolved_at) - new Date(i.created_at)) / 3600000));

    const avgResolutionHours =
      durationsHrs.length > 0
        ? Number((durationsHrs.reduce((sum, h) => sum + h, 0) / durationsHrs.length).toFixed(1))
        : null;

    // Category breakdown + avg resolution hours by category
    const categoryData = Object.values(ISSUE_CATEGORIES).map((cat) => {
      const catIssues = validIssues.filter((i) => i.category === cat.key);
      const catResolved = catIssues.filter((i) => i.status === 'resolved');
      const catActive = catIssues.filter((i) => i.status !== 'resolved');
      const catDurations = catResolved
        .filter((i) => i.resolved_at && i.created_at)
        .map((i) => Math.max(0, (new Date(i.resolved_at) - new Date(i.created_at)) / 3600000));

      const catAvgHrs =
        catDurations.length > 0
          ? Number((catDurations.reduce((s, h) => s + h, 0) / catDurations.length).toFixed(1))
          : 0;

      return {
        category: cat.key,
        label: cat.label,
        active: catActive.length,
        resolved: catResolved.length,
        total: catIssues.length,
        avgResolutionHours: catAvgHrs,
        color: cat.color,
      };
    });

    // Status pipeline breakdown
    const statusData = ['reported', 'assigned', 'in_progress', 'resolved']
      .map((key) => ({
        key,
        name: ISSUE_STATUSES[key]?.label || key,
        value: validIssues.filter((i) => i.status === key).length,
        color: STATUS_COLORS[key],
      }))
      .filter((item) => item.value > 0);

    // 30-day daily trend (reported vs resolved)
    const days = 30;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dayBuckets = new Map();
    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const isoKey = d.toISOString().slice(0, 10);
      dayBuckets.set(isoKey, {
        date: isoKey,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        reported: 0,
        resolved: 0,
      });
    }

    for (const issue of validIssues) {
      if (issue.created_at) {
        const createdKey = new Date(issue.created_at).toISOString().slice(0, 10);
        if (dayBuckets.has(createdKey)) {
          dayBuckets.get(createdKey).reported += 1;
        }
      }
      if (issue.status === 'resolved' && issue.resolved_at) {
        const resolvedKey = new Date(issue.resolved_at).toISOString().slice(0, 10);
        if (dayBuckets.has(resolvedKey)) {
          dayBuckets.get(resolvedKey).resolved += 1;
        }
      }
    }

    const trendData = Array.from(dayBuckets.values());

    // Recent resolved showcase
    const recentResolved = [...resolvedIssues]
      .sort(
        (a, b) =>
          new Date(b.resolved_at || b.updated_at || b.created_at) -
          new Date(a.resolved_at || a.updated_at || a.created_at)
      )
      .slice(0, 6);

    return {
      kpis: {
        totalReports,
        activeCount,
        resolvedCount,
        resolutionRate,
        avgResolutionHours,
        rejectedCount: issues.length - validIssues.length,
      },
      categoryData,
      statusData,
      trendData,
      recentResolved,
    };
  }, [issues]);

  return {
    ...stats,
    loading,
    error,
    refetch,
  };
}


import { useCallback, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

/**
 * Fetches all field workers (authority RLS allows reading all profiles)
 * and computes active/completed workload counts from the current issues list.
 */
export function useWorkers(issues = []) {
  const [rawWorkers, setRawWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWorkers = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setRawWorkers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, department, is_available')
        .eq('role', 'worker')
        .order('full_name', { ascending: true });

      if (fetchError) throw fetchError;
      setRawWorkers(data || []);
      setError(null);
    } catch (err) {
      console.error('[useWorkers] Failed to load workers:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  const workers = useMemo(() => {
    const activeCounts = new Map();
    const resolvedCounts = new Map();

    for (const issue of issues) {
      if (!issue.assigned_worker_id) continue;
      if (issue.status === 'assigned' || issue.status === 'in_progress') {
        activeCounts.set(
          issue.assigned_worker_id,
          (activeCounts.get(issue.assigned_worker_id) || 0) + 1
        );
      } else if (issue.status === 'resolved') {
        resolvedCounts.set(
          issue.assigned_worker_id,
          (resolvedCounts.get(issue.assigned_worker_id) || 0) + 1
        );
      }
    }

    return rawWorkers.map((w) => ({
      ...w,
      activeCount: activeCounts.get(w.id) || 0,
      resolvedCount: resolvedCounts.get(w.id) || 0,
    }));
  }, [rawWorkers, issues]);

  return { workers, loading, error, refetch: fetchWorkers };
}


import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export function useIssues({
  reporterId = null,
  assignedWorkerId = null,
  excludeRejected = true,
} = {}) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchIssues = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setIssues([]);
      setLoading(false);
      return;
    }

    try {
      let query = supabase
        .from('issues_ranked')
        .select('*')
        .order('created_at', { ascending: false });

      if (reporterId) {
        query = query.eq('reporter_id', reporterId);
      } else if (assignedWorkerId) {
        query = query.eq('assigned_worker_id', assignedWorkerId);
      } else if (excludeRejected) {
        query = query.neq('status', 'rejected');
      }

      const { data, error: fetchError } = await query;
      if (fetchError) throw fetchError;

      setIssues(data || []);
      setError(null);
    } catch (err) {
      console.error('[useIssues] Error fetching issues:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [reporterId, assignedWorkerId, excludeRejected]);

  useEffect(() => {
    fetchIssues();

    if (!isSupabaseConfigured) return undefined;

    const channelName = reporterId
      ? `issues-reporter-${reporterId}`
      : assignedWorkerId
        ? `issues-worker-${assignedWorkerId}`
        : 'issues-live-map';
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'issues' },
        () => {
          fetchIssues();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchIssues, reporterId, assignedWorkerId]);

  return { issues, loading, error, refetch: fetchIssues };
}


import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export function useIssueDetails(issueId) {
  const { user } = useAuth();
  const [updates, setUpdates] = useState([]);
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const fetchDetails = useCallback(async () => {
    if (!issueId || !isSupabaseConfigured) return;

    setLoading(true);
    try {
      const { data: updatesData, error: updatesErr } = await supabase
        .from('issue_updates')
        .select('*')
        .eq('issue_id', issueId)
        .order('created_at', { ascending: true });

      if (updatesErr) throw updatesErr;
      setUpdates(updatesData || []);

      if (user?.id) {
        const { data: confData } = await supabase
          .from('issue_confirmations')
          .select('id')
          .eq('issue_id', issueId)
          .eq('user_id', user.id)
          .maybeSingle();
        setHasConfirmed(Boolean(confData));
      } else {
        setHasConfirmed(false);
      }
    } catch (err) {
      console.error('[useIssueDetails] Failed to load details:', err.message);
    } finally {
      setLoading(false);
    }
  }, [issueId, user?.id]);

  useEffect(() => {
    if (!issueId) {
      setUpdates([]);
      setHasConfirmed(false);
      return undefined;
    }

    fetchDetails();

    if (!isSupabaseConfigured) return undefined;

    const channel = supabase
      .channel(`issue-updates-${issueId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'issue_updates',
          filter: `issue_id=eq.${issueId}`,
        },
        () => {
          fetchDetails();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [issueId, fetchDetails]);

  const toggleConfirmation = async () => {
    if (!issueId || !user?.id) {
      throw new Error('Please sign in to confirm an issue.');
    }
    setConfirming(true);
    try {
      if (hasConfirmed) {
        const { error } = await supabase
          .from('issue_confirmations')
          .delete()
          .eq('issue_id', issueId)
          .eq('user_id', user.id);
        if (error) throw error;
        setHasConfirmed(false);
      } else {
        const { error } = await supabase
          .from('issue_confirmations')
          .insert({ issue_id: issueId, user_id: user.id });
        if (error) throw error;
        setHasConfirmed(true);
      }
    } finally {
      setConfirming(false);
    }
  };

  return {
    updates,
    hasConfirmed,
    loading,
    confirming,
    toggleConfirmation,
    refetch: fetchDetails,
  };
}


import { useState } from 'react';
import { AlertTriangle, Ban, CheckCircle2, ShieldAlert, UserCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ISSUE_SEVERITIES } from '../../lib/constants';
import { supabase } from '../../lib/supabaseClient';
import { CategoryBadge, SeverityBadge, StatusBadge } from '../layout/StatusBadge';

export default function AssignWorkerModal({ issue, workers = [], onClose, onSaved }) {
  const { user, role } = useAuth();

  const [mode, setMode] = useState('assign'); // 'assign' | 'reject'
  const [selectedWorkerId, setSelectedWorkerId] = useState(issue?.assigned_worker_id || '');
  const [severity, setSeverity] = useState(issue?.severity || 'medium');
  const [note, setNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState(issue?.rejection_reason || '');
  const [confirmReassign, setConfirmReassign] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!issue) return null;

  const isReassignment =
    Boolean(issue.assigned_worker_id) &&
    Boolean(selectedWorkerId) &&
    selectedWorkerId !== issue.assigned_worker_id;

  const isSeverityOnlyChange =
    selectedWorkerId === (issue.assigned_worker_id || '') && severity !== issue.severity;

  const handleAssignOrUpdate = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedWorkerId && !isSeverityOnlyChange) {
      setError('Please select a worker to assign or change severity.');
      return;
    }

    if (isReassignment && !confirmReassign) {
      setConfirmReassign(true);
      return;
    }

    setSubmitting(true);
    try {
      const nextStatus = selectedWorkerId
        ? isReassignment || issue.status === 'reported' || issue.status === 'resolved' || issue.status === 'rejected'
          ? 'assigned'
          : issue.status
        : issue.status;

      const updatePayload = {
        severity,
        ...(selectedWorkerId
          ? {
              assigned_worker_id: selectedWorkerId,
              assigned_by: user.id,
              status: nextStatus,
              assigned_at: new Date().toISOString(),
            }
          : {}),
      };

      const { error: updateErr } = await supabase
        .from('issues')
        .update(updatePayload)
        .eq('id', issue.id);

      if (updateErr) throw updateErr;

      const selectedWorker = workers.find((w) => w.id === selectedWorkerId);
      const commentParts = [];
      if (isReassignment && selectedWorker) {
        commentParts.push(
          `Reassigned from ${issue.assigned_worker_name || 'previous worker'} to ${selectedWorker.full_name}.`
        );
      } else if (selectedWorkerId && selectedWorkerId !== issue.assigned_worker_id && selectedWorker) {
        commentParts.push(`Assigned to ${selectedWorker.full_name}.`);
      }
      if (severity !== issue.severity) {
        commentParts.push(`Severity updated from ${issue.severity} to ${severity}.`);
      }
      if (note.trim()) {
        commentParts.push(note.trim());
      }

      if (commentParts.length > 0) {
        await supabase.from('issue_updates').insert({
          issue_id: issue.id,
          actor_id: user.id,
          actor_role: role || 'authority',
          previous_status: issue.status,
          new_status: nextStatus,
          comment: commentParts.join(' '),
        });
      }

      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update issue assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setError('');

    if (rejectionReason.trim().length < 5) {
      setError('Please provide a clear rejection reason (at least 5 characters).');
      return;
    }

    if (!confirmReject) {
      setConfirmReject(true);
      return;
    }

    setSubmitting(true);
    try {
      const { error: rejectErr } = await supabase
        .from('issues')
        .update({
          status: 'rejected',
          rejection_reason: rejectionReason.trim(),
          assigned_worker_id: null,
          assigned_by: user.id,
        })
        .eq('id', issue.id);

      if (rejectErr) throw rejectErr;

      await supabase.from('issue_updates').insert({
        issue_id: issue.id,
        actor_id: user.id,
        actor_role: role || 'authority',
        previous_status: issue.status,
        new_status: 'rejected',
        comment: `Report rejected: ${rejectionReason.trim()}`,
      });

      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to reject report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <CategoryBadge category={issue.category} />
              <SeverityBadge severity={issue.severity} />
              <StatusBadge status={issue.status} />
            </div>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">{issue.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode switch */}
        <div className="border-b border-slate-100 px-6 pt-4 pb-3">
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('assign');
                setConfirmReject(false);
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'assign' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Assign &amp; Severity
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reject');
                setConfirmReassign(false);
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'reject' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              <Ban className="h-3.5 w-3.5" />
              Reject Report
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {mode === 'assign' ? (
            <form onSubmit={handleAssignOrUpdate} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Assign Field Worker
                </label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => {
                    setSelectedWorkerId(e.target.value);
                    setConfirmReassign(false);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                >
                  <option value="">— Select worker —</option>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.full_name} ({w.department || 'Field Crew'}) · {w.activeCount} active ·{' '}
                      {w.is_available ? 'Available' : 'Busy/Off'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Severity Override
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                >
                  {Object.values(ISSUE_SEVERITIES).map((sev) => (
                    <option key={sev.key} value={sev.key}>
                      {sev.label} (+{sev.points} priority pts)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Dispatch Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Instructions for the field crew..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>

              {confirmReassign && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Confirm Worker Reassignment
                  </p>
                  <p className="mt-1">
                    This issue is currently assigned to{' '}
                    <span className="font-semibold">{issue.assigned_worker_name}</span>. Click{' '}
                    <strong>Confirm &amp; Reassign</strong> below to transfer ownership.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting
                    ? 'Saving...'
                    : confirmReassign
                      ? 'Confirm & Reassign'
                      : isSeverityOnlyChange
                        ? 'Save Severity Override'
                        : 'Assign Worker'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleReject} className="space-y-4">
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                <p className="flex items-center gap-1.5 font-bold">
                  <ShieldAlert className="h-4 w-4 text-rose-600" />
                  Reject Invalid / Duplicate Report
                </p>
                <p className="mt-1">
                  Rejected issues are removed from the public Live Map and ITS route avoidance zones.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Rejection Reason (Required)
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={rejectionReason}
                  onChange={(e) => {
                    setRejectionReason(e.target.value);
                    setConfirmReject(false);
                  }}
                  placeholder="e.g. Duplicate report already covered by active task, or invalid photo/location."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-rose-600 focus:outline-none"
                />
              </div>

              {confirmReject && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                  Are you sure you want to reject this report? Click &ldquo;Confirm Rejection&rdquo; to proceed.
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  <Ban className="h-4 w-4" />
                  {submitting
                    ? 'Rejecting...'
                    : confirmReject
                      ? 'Confirm Rejection'
                      : 'Reject Report'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}


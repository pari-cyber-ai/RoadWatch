import { useState } from 'react';
import { Camera, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import { uploadIssuePhoto, validateImageFile } from '../../utils/imageUpload';

export default function ResolveTaskModal({ issue, onClose, onResolved }) {
  const { user, role } = useAuth();
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!issue) return null;

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError('');
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (notes.trim().length < 5) {
      setError('Please enter completion notes (at least 5 characters).');
      return;
    }
    if (!photoFile) {
      setError('Please upload a resolution proof photo.');
      return;
    }

    setSubmitting(true);
    try {
      const proofUrl = await uploadIssuePhoto(photoFile, user.id, 'resolutions');

      const { error: updateErr } = await supabase
        .from('issues')
        .update({
          status: 'resolved',
          resolution_notes: notes.trim(),
          resolution_photo_url: proofUrl,
        })
        .eq('id', issue.id);

      if (updateErr) throw updateErr;

      await supabase.from('issue_updates').insert({
        issue_id: issue.id,
        actor_id: user.id,
        actor_role: role || 'worker',
        previous_status: issue.status,
        new_status: 'resolved',
        comment: notes.trim(),
        photo_url: proofUrl,
      });

      onResolved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to mark issue as resolved.');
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
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Complete Field Task
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-900">{issue.title}</h2>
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

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Completion Notes (Required)
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the repair or clearance completed on-site..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Resolution Proof Photo (Required)
            </label>
            {!photoPreview ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-400 hover:bg-slate-100">
                <Camera className="h-7 w-7 text-slate-400" />
                <span className="mt-2 text-xs font-semibold text-slate-700">
                  Capture or upload after-repair photo
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  JPEG, PNG, or WebP up to 5 MB
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative inline-block overflow-hidden rounded-xl border border-emerald-200">
                <img
                  src={photoPreview}
                  alt="Resolution proof preview"
                  className="h-44 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="absolute top-2 right-2 rounded-full bg-slate-900/80 p-1 text-white hover:bg-slate-900"
                  aria-label="Remove proof photo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Uploading & Resolving...' : 'Confirm Resolved'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


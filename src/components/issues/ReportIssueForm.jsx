import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Crosshair,
  MapPin,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useGeolocation } from '../../hooks/useGeolocation';
import {
  DEFAULT_MAP_CENTER,
  ISSUE_CATEGORIES,
  ISSUE_SEVERITIES,
} from '../../lib/constants';
import { reverseGeocode } from '../../lib/geo/geocodingService';
import { findNearbyDuplicates } from '../../lib/geo/turfHelpers';
import { supabase } from '../../lib/supabaseClient';
import { uploadIssuePhoto, validateImageFile } from '../../utils/imageUpload';
import LocationPickerMap from '../map/LocationPickerMap';
import { StatusBadge } from '../layout/StatusBadge';

export default function ReportIssueForm({ existingIssues = [], onSuccess }) {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const { locating, geoError, getCurrentPosition } = useGeolocation();

  const [category, setCategory] = useState('pothole');
  const [severity, setSeverity] = useState(ISSUE_CATEGORIES.pothole.defaultSeverity);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [position, setPosition] = useState({
    latitude: DEFAULT_MAP_CENTER[0],
    longitude: DEFAULT_MAP_CENTER[1],
  });
  const [address, setAddress] = useState('');
  const [loadingAddress, setLoadingAddress] = useState(false);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const [ignoreDuplicates, setIgnoreDuplicates] = useState(false);
  const [error, setError] = useState('');

  const nearbyDuplicates = useMemo(() => {
    if (ignoreDuplicates) return [];
    return findNearbyDuplicates({
      latitude: position.latitude,
      longitude: position.longitude,
      category,
      issues: existingIssues,
      radiusMeters: 50,
    });
  }, [position.latitude, position.longitude, category, existingIssues, ignoreDuplicates]);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setSeverity(ISSUE_CATEGORIES[nextCategory]?.defaultSeverity || 'medium');
    setIgnoreDuplicates(false);
  };

  const handleLocationChange = async (coords) => {
    setPosition(coords);
    setIgnoreDuplicates(false);
    setLoadingAddress(true);
    const resolved = await reverseGeocode(coords.latitude, coords.longitude);
    if (resolved) setAddress(resolved);
    setLoadingAddress(false);
  };

  const handleDetectGPS = async () => {
    setError('');
    try {
      const coords = await getCurrentPosition();
      await handleLocationChange(coords);
    } catch {
      // geoError state from hook is displayed below
    }
  };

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

  const handleConfirmExisting = async (issueId) => {
    if (!user?.id) return;
    setConfirmingId(issueId);
    setError('');
    try {
      const { error: confErr } = await supabase
        .from('issue_confirmations')
        .upsert({ issue_id: issueId, user_id: user.id }, { onConflict: 'issue_id,user_id' });
      if (confErr) throw confErr;

      onSuccess?.();
      navigate('/');
    } catch (err) {
      setError(err.message || 'Could not confirm existing issue.');
    } finally {
      setConfirmingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 4) {
      setError('Title must be at least 4 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please provide a clearer description (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      let photoUrl = null;
      if (photoFile) {
        photoUrl = await uploadIssuePhoto(photoFile, user.id, 'reports');
      }

      const { data: inserted, error: insertErr } = await supabase
        .from('issues')
        .insert({
          reporter_id: user.id,
          title: title.trim(),
          description: description.trim(),
          category,
          severity,
          latitude: position.latitude,
          longitude: position.longitude,
          address: address.trim() || null,
          photo_url: photoUrl,
        })
        .select('id')
        .single();

      if (insertErr) throw insertErr;

      // Append initial timeline entry
      if (inserted?.id) {
        await supabase.from('issue_updates').insert({
          issue_id: inserted.id,
          actor_id: user.id,
          actor_role: role || 'citizen',
          previous_status: null,
          new_status: 'reported',
          comment: 'Issue reported by citizen.',
          photo_url: photoUrl,
        });
      }

      onSuccess?.(inserted);
      navigate('/my-reports');
    } catch (err) {
      setError(err.message || 'Failed to submit issue report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Category */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-800">
          1. Hazard Category
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {Object.values(ISSUE_CATEGORIES).map((cat) => {
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleCategoryChange(cat.key)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className="mb-1.5 h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: active ? '#fbbf24' : cat.color }}
                />
                <span className="text-xs font-semibold">{cat.label}</span>
                <span className={`text-[10px] ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                  {cat.impactRadiusM}m zone
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Title & Severity */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="issue-title" className="mb-1.5 block text-sm font-semibold text-slate-800">
            2. Short Title
          </label>
          <input
            id="issue-title"
            type="text"
            required
            minLength={4}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Deep pothole near Metro Gate 2"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="issue-severity" className="mb-1.5 block text-sm font-semibold text-slate-800">
            Severity
          </label>
          <select
            id="issue-severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-slate-900 focus:outline-none"
          >
            {Object.values(ISSUE_SEVERITIES).map((sev) => (
              <option key={sev.key} value={sev.key}>
                {sev.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Description */}
      <div>
        <label htmlFor="issue-desc" className="mb-1.5 block text-sm font-semibold text-slate-800">
          3. Description
        </label>
        <textarea
          id="issue-desc"
          rows={3}
          required
          minLength={10}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe lane blockage, visibility, or risk to vehicles and pedestrians..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
        />
      </div>

      {/* Location Picker */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label className="block text-sm font-semibold text-slate-800">
              4. Pin Exact Location
            </label>
            <p className="text-xs text-slate-500">
              Click on the map, drag the pin, or use your device GPS.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDetectGPS}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Crosshair className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Detecting GPS...' : 'Use Current Location'}
          </button>
        </div>

        {geoError && (
          <p className="text-xs font-medium text-amber-700">{geoError}</p>
        )}

        <LocationPickerMap position={position} onChange={handleLocationChange} />

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="issue-address" className="mb-1 block text-xs font-medium text-slate-600">
              Street / Landmark {loadingAddress && '(looking up address...)'}
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                id="issue-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Auto-filled from map pin or enter landmark"
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col justify-end text-xs text-slate-500">
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono">
              {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}
            </span>
          </div>
        </div>
      </div>

      {/* Duplicate Proximity Warning (turf.distance <= 50m) */}
      {nearbyDuplicates.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-amber-900">
                  Similar {ISSUE_CATEGORIES[category]?.label} already reported nearby!
                </h3>
                <button
                  type="button"
                  onClick={() => setIgnoreDuplicates(true)}
                  className="text-xs font-medium text-amber-800 underline hover:text-amber-950"
                >
                  Report separately anyway
                </button>
              </div>
              <p className="text-xs text-amber-800">
                Confirming an existing report boosts its priority score without cluttering the map.
              </p>

              <div className="space-y-2 pt-1">
                {nearbyDuplicates.slice(0, 2).map((dup) => (
                  <div
                    key={dup.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white p-2.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{dup.title}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                        <span>{dup.distance_m} m away</span>
                        <StatusBadge status={dup.status} />
                        <span>{dup.confirmations_count} confirmations</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={confirmingId === dup.id}
                      onClick={() => handleConfirmExisting(dup.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {confirmingId === dup.id ? 'Confirming...' : 'Still Here (+1)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Upload */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          5. Photo Evidence (Optional, max 5 MB)
        </label>

        {!photoPreview ? (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-400 hover:bg-slate-100">
            <Camera className="h-7 w-7 text-slate-400" />
            <span className="mt-2 text-xs font-semibold text-slate-700">
              Click to upload or take a photo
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
          <div className="relative inline-block overflow-hidden rounded-xl border border-slate-200">
            <img
              src={photoPreview}
              alt="Selected hazard preview"
              className="h-44 w-72 object-cover"
            />
            <button
              type="button"
              onClick={clearPhoto}
              className="absolute top-2 right-2 rounded-full bg-slate-900/80 p-1 text-white hover:bg-slate-900"
              aria-label="Remove photo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Submit */}
      <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" />
          {submitting ? 'Submitting Report...' : 'Submit Road Issue'}
        </button>
      </div>
    </form>
  );
}


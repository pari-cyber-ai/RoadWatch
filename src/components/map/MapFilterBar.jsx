import { useState } from 'react';
import { Filter, RefreshCw, Search } from 'lucide-react';
import { ISSUE_CATEGORIES, ISSUE_SEVERITIES, ISSUE_STATUSES } from '../../lib/constants';
import { searchLocation } from '../../lib/geo/geocodingService';

export default function MapFilterBar({
  filters,
  onChange,
  totalVisible,
  onSelectSearchLocation,
  onRefresh,
  loading,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (searchQuery.trim().length < 3) return;
    setSearching(true);
    const results = await searchLocation(searchQuery);
    setSearchResults(results);
    setSearching(false);
  };

  const handlePickResult = (item) => {
    setSearchResults([]);
    setSearchQuery(item.displayName.split(',')[0]);
    onSelectSearchLocation?.([item.latitude, item.longitude]);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Search area */}
        <div className="relative w-full sm:w-72">
          <form onSubmit={handleSearchSubmit} className="flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) setSearchResults([]);
              }}
              placeholder="Jump to area (e.g. Connaught Place)"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-16 pl-9 text-sm focus:border-slate-900 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={searching || searchQuery.trim().length < 3}
              className="absolute right-1.5 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40"
            >
              {searching ? '...' : 'Go'}
            </button>
          </form>

          {searchResults.length > 0 && (
            <ul className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
              {searchResults.map((res, idx) => (
                <li key={`${res.latitude}-${res.longitude}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => handlePickResult(res)}
                    className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                  >
                    {res.displayName}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Filter dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            Filters:
          </span>

          <select
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {Object.values(ISSUE_CATEGORIES).map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => onChange({ ...filters, status: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="active">Active Only</option>
            <option value="all">All Statuses</option>
            {Object.values(ISSUE_STATUSES)
              .filter((st) => st.key !== 'rejected')
              .map((st) => (
                <option key={st.key} value={st.key}>
                  {st.label}
                </option>
              ))}
          </select>

          <select
            value={filters.severity}
            onChange={(e) => onChange({ ...filters, severity: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All Severities</option>
            {Object.values(ISSUE_SEVERITIES).map((sev) => (
              <option key={sev.key} value={sev.key}>
                {sev.label}
              </option>
            ))}
          </select>

          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {totalVisible} {totalVisible === 1 ? 'issue' : 'issues'}
          </span>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh issues"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}


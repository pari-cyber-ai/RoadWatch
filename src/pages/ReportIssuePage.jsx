import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ReportIssueForm from '../components/issues/ReportIssueForm';
import { useIssues } from '../hooks/useIssues';

export default function ReportIssuePage() {
  const { issues, refetch } = useIssues();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Live Map
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Report a Road Issue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Pin the hazard location and attach a photo so traffic authorities can prioritize dispatch.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <ReportIssueForm existingIssues={issues} onSuccess={refetch} />
      </div>
    </div>
  );
}

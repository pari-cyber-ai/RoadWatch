import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function ResolutionRateChart({ statusData = [], categoryData = [] }) {
  const hasStatus = statusData.some((s) => s.value > 0);
  const resolvedCategories = categoryData.filter((c) => c.avgResolutionHours > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Status Pipeline Donut */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h2 className="text-sm font-bold text-slate-900">Status Pipeline Distribution</h2>
          <p className="text-xs text-slate-500">Current share across dispatch lifecycle stages</p>
        </div>

        {!hasStatus ? (
          <div className="flex h-[250px] items-center justify-center text-xs text-slate-400">
            No issues reported yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={statusData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={90}
                paddingAngle={3}
              >
                {statusData.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: '0.75rem',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Avg Resolution Hours by Category */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h2 className="text-sm font-bold text-slate-900">Avg Resolution Time by Category</h2>
          <p className="text-xs text-slate-500">Mean hours from report creation to resolution</p>
        </div>

        {resolvedCategories.length === 0 ? (
          <div className="flex h-[250px] items-center justify-center text-xs text-slate-400">
            No resolved issues with timing data yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart
              data={resolvedCategories}
              layout="vertical"
              margin={{ top: 8, right: 20, left: 20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" unit="h" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis
                type="category"
                dataKey="label"
                width={95}
                tick={{ fontSize: 11, fill: '#475569' }}
              />
              <Tooltip
                formatter={(val) => [`${val} hrs`, 'Avg Time']}
                contentStyle={{
                  borderRadius: '0.75rem',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="avgResolutionHours" name="Avg Hours" radius={[0, 6, 6, 0]}>
                {resolvedCategories.map((entry) => (
                  <Cell key={entry.category} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}


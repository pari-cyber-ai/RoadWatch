export const USER_ROLES = {
  CITIZEN: 'citizen',
  AUTHORITY: 'authority',
  WORKER: 'worker',
};

export const ISSUE_CATEGORIES = {
  pothole: {
    key: 'pothole',
    label: 'Pothole',
    defaultSeverity: 'medium',
    impactRadiusM: 35,
    baseWeight: 15,
    color: '#d97706', // amber-600
  },
  fallen_tree: {
    key: 'fallen_tree',
    label: 'Fallen Tree',
    defaultSeverity: 'high',
    impactRadiusM: 100,
    baseWeight: 35,
    color: '#15803d', // green-700
  },
  waterlogging: {
    key: 'waterlogging',
    label: 'Waterlogging',
    defaultSeverity: 'high',
    impactRadiusM: 90,
    baseWeight: 30,
    color: '#0284c7', // sky-600
  },
  accident: {
    key: 'accident',
    label: 'Accident',
    defaultSeverity: 'critical',
    impactRadiusM: 120,
    baseWeight: 40,
    color: '#dc2626', // red-600
  },
  construction: {
    key: 'construction',
    label: 'Construction',
    defaultSeverity: 'medium',
    impactRadiusM: 75,
    baseWeight: 20,
    color: '#ea580c', // orange-600
  },
};

export const ISSUE_SEVERITIES = {
  low: { key: 'low', label: 'Low', points: 5, badgeClass: 'bg-slate-100 text-slate-700' },
  medium: { key: 'medium', label: 'Medium', points: 10, badgeClass: 'bg-amber-100 text-amber-800' },
  high: { key: 'high', label: 'High', points: 20, badgeClass: 'bg-orange-100 text-orange-800' },
  critical: { key: 'critical', label: 'Critical', points: 30, badgeClass: 'bg-red-100 text-red-800' },
};

export const ISSUE_STATUSES = {
  reported: { key: 'reported', label: 'Reported', badgeClass: 'bg-rose-100 text-rose-800' },
  assigned: { key: 'assigned', label: 'Assigned', badgeClass: 'bg-amber-100 text-amber-800' },
  in_progress: { key: 'in_progress', label: 'In Progress', badgeClass: 'bg-sky-100 text-sky-800' },
  resolved: { key: 'resolved', label: 'Resolved', badgeClass: 'bg-emerald-100 text-emerald-800' },
  rejected: { key: 'rejected', label: 'Rejected', badgeClass: 'bg-slate-200 text-slate-600' },
};

export const DEFAULT_MAP_CENTER = [28.6289, 77.2295]; // New Delhi (matches seed data)
export const DEFAULT_MAP_ZOOM = 13;

export const ROLE_HOME_ROUTES = {
  citizen: '/',
  authority: '/authority',
  worker: '/worker',
};


import { formatDistanceToNow, format } from 'date-fns';
import { API_ORIGIN } from './config/api';

export const STATUS_COLORS = {
  Open: 'bg-sky text-civic',
  'In Progress': 'bg-accent-soft text-[#92400e]',
  Escalated: 'bg-danger-soft text-danger',
  Resolved: 'bg-success-soft text-success',
  Closed: 'bg-canvas text-muted',
};

export const PRIORITY_COLORS = {
  Normal: 'bg-canvas text-muted',
  High: 'bg-sky text-civic',
  Critical: 'bg-danger-soft text-danger',
};

export function relativeTime(date) {
  if (!date) return '';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDate(date) {
  if (!date) return '';
  return format(new Date(date), 'dd/MM/yy');
}

export function mediaUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  if (!API_ORIGIN) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

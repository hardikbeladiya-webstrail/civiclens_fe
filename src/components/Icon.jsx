/**
 * Flaticon Uicons (interface icons) wrapper.
 * CDN: uicons-regular-rounded → class prefix fi-rr-*
 *
 * Usage:
 *   <Icon name="bell" size={16} className="text-civic" />
 *   <Icon name="ArrowRight" size={16} />  // feather-style alias
 */

const ALIASES = {
  Activity: 'pulse',
  AlertCircle: 'exclamation',
  AlertTriangle: 'triangle-warning',
  ArrowRight: 'arrow-right',
  BarChart2: 'chart-histogram',
  Bell: 'bell',
  Camera: 'camera',
  CheckCircle: 'check-circle',
  Clock: 'clock',
  CreditCard: 'credit-card',
  ExternalLink: 'arrow-up-right-from-square',
  Eye: 'eye',
  Filter: 'filter',
  Folder: 'folder',
  Image: 'picture',
  Layers: 'layers',
  Loader: 'spinner',
  LogOut: 'sign-out-alt',
  MapPin: 'marker',
  Mic: 'microphone',
  Plus: 'plus',
  RefreshCw: 'refresh',
  Search: 'search',
  Send: 'paper-plane',
  Settings: 'settings',
  Shield: 'shield',
  ThumbsUp: 'thumbs-up-trust',
  Trash2: 'trash',
  TrendingUp: 'stats',
  UserPlus: 'user-add',
  Users: 'users',
  X: 'cross',
  Zap: 'bolt',
};

export function resolveIconName(name) {
  if (!name) return 'interrogation';
  if (ALIASES[name]) return ALIASES[name];
  // Allow raw uicon slug or fi-rr-* class fragment
  return String(name).replace(/^fi-rr-/, '');
}

export default function Icon({
  name,
  size = 16,
  className = '',
  style,
  spin = false,
  'aria-hidden': ariaHidden = true,
  ...rest
}) {
  const slug = resolveIconName(name);
  // Put fi-rr-* first so Flaticon selectors [class^="fi-rr-"] match.
  const classes = [
    `fi-rr-${slug}`,
    'fi',
    'cl-icon',
    spin || (typeof className === 'string' && className.includes('animate-spin'))
      ? 'cl-icon-spin'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <i
      className={classes}
      style={{
        fontSize: typeof size === 'number' ? `${size}px` : size,
        width: typeof size === 'number' ? `${size}px` : size,
        height: typeof size === 'number' ? `${size}px` : size,
        ...style,
      }}
      aria-hidden={ariaHidden}
      {...rest}
    />
  );
}

/** Named exports matching previous react-feather imports for gradual migration */
export const Activity = (p) => <Icon name="Activity" {...p} />;
export const AlertCircle = (p) => <Icon name="AlertCircle" {...p} />;
export const AlertTriangle = (p) => <Icon name="AlertTriangle" {...p} />;
export const ArrowRight = (p) => <Icon name="ArrowRight" {...p} />;
export const BarChart2 = (p) => <Icon name="BarChart2" {...p} />;
export const Bell = (p) => <Icon name="Bell" {...p} />;
export const Camera = (p) => <Icon name="Camera" {...p} />;
export const CheckCircle = (p) => <Icon name="CheckCircle" {...p} />;
export const Clock = (p) => <Icon name="Clock" {...p} />;
export const CreditCard = (p) => <Icon name="CreditCard" {...p} />;
export const ExternalLink = (p) => <Icon name="ExternalLink" {...p} />;
export const Eye = (p) => <Icon name="Eye" {...p} />;
export const Filter = (p) => <Icon name="Filter" {...p} />;
export const Folder = (p) => <Icon name="Folder" {...p} />;
export const Image = (p) => <Icon name="Image" {...p} />;
export const Layers = (p) => <Icon name="Layers" {...p} />;
export const Loader = (p) => <Icon name="Loader" spin {...p} />;
export const LogOut = (p) => <Icon name="LogOut" {...p} />;
export const MapPin = (p) => <Icon name="MapPin" {...p} />;
export const Mic = (p) => <Icon name="Mic" {...p} />;
export const Plus = (p) => <Icon name="Plus" {...p} />;
export const RefreshCw = (p) => <Icon name="RefreshCw" {...p} />;
export const Search = (p) => <Icon name="Search" {...p} />;
export const Send = (p) => <Icon name="Send" {...p} />;
export const Settings = (p) => <Icon name="Settings" {...p} />;
export const Shield = (p) => <Icon name="Shield" {...p} />;
export const ThumbsUp = (p) => <Icon name="ThumbsUp" {...p} />;
export const Trash2 = (p) => <Icon name="Trash2" {...p} />;
export const TrendingUp = (p) => <Icon name="TrendingUp" {...p} />;
export const UserPlus = (p) => <Icon name="UserPlus" {...p} />;
export const Users = (p) => <Icon name="Users" {...p} />;
export const X = (p) => <Icon name="X" {...p} />;
export const Zap = (p) => <Icon name="Zap" {...p} />;

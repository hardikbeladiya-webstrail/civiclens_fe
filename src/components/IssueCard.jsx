import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Image } from './Icon';
import { STATUS_COLORS, PRIORITY_COLORS, relativeTime, mediaUrl } from '../utils';

export default function IssueCard({ issue }) {
  const photo = mediaUrl(issue.photoUrl);

  return (
    <Link
      to={`/issues/${issue.id}`}
      className="group cl-card flex h-full min-h-[320px] flex-col overflow-hidden"
    >
      <div className="relative h-[160px] shrink-0 overflow-hidden bg-mist">
        {photo ? (
          <img
            src={photo}
            alt={issue.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-civic text-white/90">
            <Image size={22} />
            <span className="text-xs font-medium">No photo</span>
          </div>
        )}
        <div className="absolute left-2.5 top-2.5 rounded-lg bg-surface/95 px-2 py-1 font-mono text-[11px] font-semibold text-civic shadow-soft">
          {issue.ticketId}
        </div>
        {issue.audioUrl && (
          <div className="absolute bottom-2.5 right-2.5 rounded-lg bg-ink/70 px-2 py-0.5 text-[11px] font-semibold text-white">
            Audio
          </div>
        )}
      </div>

      <div className="flex min-h-[160px] flex-1 flex-col gap-2 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`cl-chip ${STATUS_COLORS[issue.status]}`}>{issue.status}</span>
          <span className={`cl-chip ${PRIORITY_COLORS[issue.priority]}`}>{issue.priority}</span>
        </div>

        <div className="flex-1">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-ink group-hover:text-civic">
            {issue.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
            {issue.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin size={12} className="text-civic" />
            Ward {issue.wardNumber}
          </span>
          <span className="inline-flex items-center gap-1">
            <ThumbsUp size={12} />
            {issue.upvoteCount}
          </span>
          <span className="ml-auto">{relativeTime(issue.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}

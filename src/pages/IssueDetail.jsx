import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ThumbsUp, MapPin, Clock, CreditCard, Mic } from '../components/Icon';
import api from '../api';
import MapView from '../components/MapView';
import { IssueDetailSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useFeatures } from '../context/FeaturesContext';
import { STATUS_COLORS, PRIORITY_COLORS, formatDate, mediaUrl, relativeTime } from '../utils';

export default function IssueDetail() {
  const { id } = useParams();
  const { user, isStaff } = useAuth();
  const { isEnabled, loading: featuresLoading } = useFeatures();
  const budgetEnabled = isEnabled('budget');
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [budget, setBudget] = useState(null);
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const { data } = await api.get(`/issues/${id}`);
    setIssue(data.issue);
    setStatus(data.issue.status);
    if (budgetEnabled) {
      const budgetRes = await api.get(`/wards/${data.issue.wardNumber}/budget`);
      setBudget(budgetRes.data);
    } else {
      setBudget(null);
    }
  }

  useEffect(() => {
    if (featuresLoading) return;
    load().catch(() => setError('Issue not found'));
  }, [id, budgetEnabled, featuresLoading]);

  async function upvote() {
    if (!user) return navigate('/login');
    setMessage('');
    setError('');
    try {
      const { data } = await api.post(`/issues/${id}/upvote`);
      setIssue(data.issue);
      setMessage('Marked as +1 affected');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not upvote');
    }
  }

  async function updateStatus(e) {
    e.preventDefault();
    try {
      await api.patch(`/admin/issues/${id}`, { status, note });
      setMessage('Status updated');
      setNote('');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  }

  if (error && !issue) {
    return <p className="text-red-600">{error}</p>;
  }
  if (!issue) return <IssueDetailSkeleton />;

  const photo = mediaUrl(issue.photoUrl);
  const audio = mediaUrl(issue.audioUrl);

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <div className="cl-panel overflow-hidden">
          {photo ? (
            <div className="border-b border-line bg-ink">
              <img
                src={photo}
                alt={issue.title}
                className="mx-auto max-h-[70vh] w-full object-contain"
              />
            </div>
          ) : null}

          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap gap-2">
              <span className={`cl-chip ${STATUS_COLORS[issue.status]}`}>{issue.status}</span>
              <span className={`cl-chip ${PRIORITY_COLORS[issue.priority]}`}>{issue.priority}</span>
              {isEnabled('sla') && issue.slaBreached && (
                <span className="cl-chip bg-danger text-white">SLA breached</span>
              )}
            </div>

            <p className="mt-3 font-mono text-sm font-semibold text-civic">{issue.ticketId}</p>
            <h1 className="text-2xl font-bold tracking-tight text-ink">{issue.title}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{issue.description}</p>

            {audio && (
              <div className="mt-4 rounded-xl border border-line bg-canvas p-3.5">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                  <Mic size={16} className="text-civic" />
                  Voice note
                </div>
                <audio controls preload="metadata" className="w-full" src={audio}>
                  Your browser does not support audio playback.
                </audio>
                {issue.transcript && (
                  <p className="mt-2 text-[13px] text-muted">
                    <span className="font-semibold text-ink">Transcript: </span>
                    {issue.transcript}
                  </p>
                )}
              </div>
            )}

            {!audio && issue.transcript && (
              <p className="mt-3 rounded-xl bg-canvas p-3.5 text-sm text-muted">
                <span className="font-medium text-ink">Voice transcript: </span>
                {issue.transcript}
              </p>
            )}

            <div className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
              <div className="inline-flex items-center gap-2">
                <MapPin size={14} /> Ward {issue.wardNumber} · {issue.wardName}
              </div>
              <div className="inline-flex items-center gap-2">
                <Clock size={14} /> Reported {relativeTime(issue.createdAt)}
              </div>
              <div>
                Category: {issue.category} · {issue.issueType}
              </div>
              {issue.department && (
                <div>
                  Department: {issue.department}
                  {issue.departmentCode ? ` (${issue.departmentCode})` : ''}
                </div>
              )}
              <div>Officer: {issue.assignedOfficerName || 'Unassigned'}</div>
              <div>Reporter: {issue.reporterName}</div>
              {isEnabled('sla') && <div>SLA deadline: {formatDate(issue.slaDeadline)}</div>}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={upvote} className="cl-btn-primary inline-flex items-center gap-2">
                <ThumbsUp size={16} /> +1 Affected ({issue.upvoteCount})
              </button>
            </div>
            {message && <p className="mt-3 text-sm font-medium text-success">{message}</p>}
            {error && <p className="mt-3 text-sm font-medium text-danger">{error}</p>}
          </div>
        </div>

        <div className="cl-panel p-5">
          <h2 className="font-semibold tracking-tight text-ink">Status timeline</h2>
          <ol className="mt-3 space-y-3">
            {(issue.statusHistory || []).map((h, idx) => (
              <li key={idx} className="border-l-2 border-civic pl-3 text-sm">
                <div className="font-medium text-ink">{h.status}</div>
                <div className="text-muted">{h.note}</div>
                <div className="text-xs text-muted">{formatDate(h.at)}</div>
              </li>
            ))}
          </ol>
        </div>

        {isStaff && (
          <form
            onSubmit={updateStatus}
            className="cl-panel p-5"
          >
            <h2 className="font-semibold tracking-tight text-ink">Update ticket</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <select
                className="cl-input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {['Open', 'In Progress', 'Escalated', 'Resolved', 'Closed'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                className="cl-input"
                placeholder="Note for citizen"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <button className="cl-btn-primary mt-3">Save update</button>
          </form>
        )}
      </div>

      <div className="space-y-4 lg:col-span-2">
        {isEnabled('geo') && (
          <MapView
            issues={[issue]}
            center={[issue.location.lat, issue.location.lng]}
            height="280px"
          />
        )}

        <div className="cl-panel p-5">
          <h2 className="flex items-center gap-2 font-semibold tracking-tight text-ink">
            <CreditCard size={16} /> Acknowledgement slip
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Ticket</dt>
              <dd className="font-medium">{issue.ticketId}</dd>
            </div>
            {isEnabled('contractor') && (
              <>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Work order</dt>
                  <dd className="font-medium">{issue.workOrderId || 'Pending'}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Contractor</dt>
                  <dd className="font-medium text-right">{issue.contractorName || 'TBD'}</dd>
                </div>
              </>
            )}
            {isEnabled('budget') && budget && (
              <>
                <div className="flex justify-between gap-3 border-t border-line pt-2">
                  <dt className="text-muted">Ward budget FY</dt>
                  <dd className="font-medium">₹{budget.ward.annualBudgetCr} Cr</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Utilized</dt>
                  <dd className="font-medium">
                    ₹{budget.ward.utilizedBudgetCr} Cr ({budget.ward.utilizedPercent}%)
                  </dd>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-civic"
                    style={{ width: `${budget.ward.utilizedPercent}%` }}
                  />
                </div>
              </>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
}

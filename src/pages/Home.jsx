import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '../components/Icon';
import api from '../api';
import IssueCard from '../components/IssueCard';
import { IssueCardSkeletonGrid, Skeleton, StatCardSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import banner from '../assets/banner.jpg';

export default function Home() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    setCategoriesLoading(true);
    api
      .get('/issues/meta/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (status) params.status = status;
    if (category) params.category = category;
    api
      .get('/issues', { params })
      .then((res) => setIssues(res.data.issues))
      .finally(() => setLoading(false));
  }, [status, category]);

  const openCount = issues.filter((i) =>
    ['Open', 'In Progress', 'Escalated'].includes(i.status)
  ).length;

  return (
    <div className="space-y-5">
      <section className="cl-panel overflow-hidden">
        <div className="relative">
          <img
            src={banner}
            alt="Civic Issue Reporter"
            className="h-52 w-full object-cover object-center sm:h-60 md:h-72"
          />
          <div className="absolute inset-0 bg-ink/60" />
          <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-white/75">
              CivicLens
            </p>
            <h1 className="max-w-xl text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl">
              Spot a problem.
              <span className="mt-1 block text-accent">Get it fixed.</span>
            </h1>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-white/85">
              Snap a photo, drop a pin, and send it to your ward. Track updates in real time.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to={user ? '/report' : '/login'} className="cl-btn-primary">
                Report an issue <ArrowRight size={16} />
              </Link>
              {user && (
                <Link to="/my-issues" className="cl-btn-ghost !border-white/25 !bg-white/10 !text-white hover:!bg-white/20">
                  My issues
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {loading ? (
          <StatCardSkeleton />
        ) : (
          <div className="cl-stat">
            <div className="text-[13px] font-medium text-muted">Issues shown</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-ink">{issues.length}</div>
          </div>
        )}
        {loading ? (
          <StatCardSkeleton />
        ) : (
          <div className="cl-stat">
            <div className="text-[13px] font-medium text-muted">Still open</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-civic">{openCount}</div>
          </div>
        )}
        {categoriesLoading ? (
          <StatCardSkeleton />
        ) : (
          <div className="cl-stat">
            <div className="text-[13px] font-medium text-muted">Categories</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-ink">{categories.length}</div>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="cl-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[17px] font-bold tracking-tight text-ink">Recent reports</h2>
            <p className="text-[13px] text-muted">
              {loading ? <Skeleton className="inline-block h-3 w-16 align-middle" /> : `${issues.length} shown`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              className="cl-input !w-auto min-w-[140px] !py-2.5"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              {['Open', 'In Progress', 'Escalated', 'Resolved', 'Closed'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {categoriesLoading ? (
              <Skeleton className="h-11 min-w-[160px]" />
            ) : (
              <select
                className="cl-input !w-auto min-w-[160px] !py-2.5"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <IssueCardSkeletonGrid count={6} />
        ) : issues.length === 0 ? (
          <div className="cl-panel p-10 text-center text-[15px] text-muted">
            No issues match these filters.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

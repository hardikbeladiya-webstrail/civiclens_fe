import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, CheckCircle, Clock, Folder, UserPlus, Users,
  BarChart2, Settings, Shield, TrendingUp, MapPin, Eye, Plus,
  Trash2, X, Activity, Zap, Bell,
} from '../components/Icon';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import api from '../api';
import { AdminDashboardSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useFeatures } from '../context/FeaturesContext';
import { relativeTime } from '../utils';

const FALLBACK_DEPARTMENTS = [
  'Engineering', 'Electrical', 'BSWML', 'Health', 'BWSSB', 'Administration',
];

const STATUS_COLOR_MAP = {
  Open: '#005FBC',
  'In Progress': '#f59e0b',
  Escalated: '#ef4444',
  Resolved: '#10b981',
  Closed: '#6b7280',
};

function StatCard({ icon: Icon, label, value, change, tone = 'blue' }) {
  const tones = {
    blue: 'bg-sky text-civic border-sky',
    green: 'bg-success-soft text-success border-success/20',
    amber: 'bg-accent-soft text-warning border-accent/20',
    red: 'bg-danger-soft text-danger border-danger/20',
    purple: 'bg-sky text-civic border-sky',
  };
  return (
    <div className="group cl-panel p-5 transition hover:shadow-lift">
      <div className="flex items-start justify-between">
        <div className={`inline-flex rounded-xl border p-2.5 ${tones[tone]}`}>
          <Icon size={20} />
        </div>
        {change && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
            change > 0 ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
          }`}>
            <TrendingUp size={12} /> {change > 0 ? '+' : ''}{change}%
          </span>
        )}
      </div>
      <div className="mt-4 text-3xl font-bold tracking-tight text-ink">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky text-civic">
          <Icon size={20} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

const emptyOfficerForm = {
  name: '', phone: '', password: '', wardNumber: '', department: 'Engineering',
};

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart2 },
  { id: 'issues', label: 'All Issues', icon: Folder },
  { id: 'officers', label: 'Officers', icon: Users },
  { id: 'categories', label: 'Taxonomy', icon: Settings },
];

export default function Admin() {
  const { isStaff, isAdmin } = useAuth();
  const { isEnabled, phase, loading: featuresLoading } = useFeatures();
  const analyticsEnabled = isEnabled('analytics');
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [aging, setAging] = useState(null);
  const [wards, setWards] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [allIssues, setAllIssues] = useState([]);
  const [dynamicCategories, setDynamicCategories] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [officerForm, setOfficerForm] = useState(emptyOfficerForm);
  const [savingOfficer, setSavingOfficer] = useState(false);
  const [budgetSearch, setBudgetSearch] = useState('');

  const [showCatForm, setShowCatForm] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', slaHours: 48, departmentId: '' });
  const [catIssueTypes, setCatIssueTypes] = useState(['']);
  const [savingCat, setSavingCat] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [deptForm, setDeptForm] = useState({ name: '', code: '' });
  const [savingDept, setSavingDept] = useState(false);
  const [mapForm, setMapForm] = useState({ categoryId: '', departmentId: '' });

  const [addingTypeFor, setAddingTypeFor] = useState(null);
  const [newTypeName, setNewTypeName] = useState('');

  const departmentNames = departments.length
    ? departments.map((d) => d.name)
    : FALLBACK_DEPARTMENTS;

  async function load() {
    const [s, w] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/wards-summary'),
    ]);
    setStats(s.data);
    setWards(w.data.wards);

    if (isAdmin) {
      const o = await api.get('/admin/officers');
      setOfficers(o.data.officers || []);
    }

    if (analyticsEnabled) {
      const a = await api.get('/admin/aging');
      setAging(a.data);
    } else {
      setAging(null);
    }

    try {
      const issuesRes = await api.get('/issues');
      setAllIssues(issuesRes.data.issues || []);
    } catch { setAllIssues([]); }

    try {
      const catRes = await api.get('/categories/all');
      setDynamicCategories(catRes.data.categories || []);
    } catch { setDynamicCategories([]); }

    try {
      const deptRes = await api.get('/departments/all');
      setDepartments(deptRes.data.departments || []);
    } catch {
      try {
        const deptRes = await api.get('/departments');
        setDepartments(deptRes.data.departments || []);
      } catch { setDepartments([]); }
    }
  }

  useEffect(() => {
    if (!isStaff || featuresLoading) return;
    load().catch(() => setError('Could not load dashboard'));
    // Wait for feature flags so analytics/admin surfaces load once with the real phase
  }, [isStaff, isAdmin, analyticsEnabled, featuresLoading]);

  useEffect(() => {
    if (!officerForm.wardNumber && wards.length) {
      setOfficerForm((f) => ({ ...f, wardNumber: String(wards[0].number) }));
    }
  }, [wards, officerForm.wardNumber]);

  async function runSla() {
    const { data } = await api.post('/admin/run-sla-check');
    setMessage(`SLA check done. Escalated ${data.modified} ticket(s).`);
    await load();
  }

  async function addOfficer(e) {
    e.preventDefault();
    setError(''); setMessage('');
    setSavingOfficer(true);
    try {
      const { data } = await api.post('/admin/officers', {
        name: officerForm.name.trim(),
        phone: officerForm.phone.trim(),
        password: officerForm.password,
        wardNumber: Number(officerForm.wardNumber),
        department: officerForm.department,
      });
      setMessage(data.message);
      setOfficerForm({
        ...emptyOfficerForm,
        wardNumber: String(wards[0]?.number || ''),
        department: officerForm.department,
      });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add officer');
    } finally {
      setSavingOfficer(false);
    }
  }

  async function createCategory(e) {
    e.preventDefault();
    setError(''); setMessage('');
    setSavingCat(true);
    try {
      const { data } = await api.post('/categories', {
        name: catForm.name.trim(),
        issueTypes: catIssueTypes.filter(Boolean),
        slaHours: Number(catForm.slaHours) || 48,
        departmentId: catForm.departmentId || undefined,
      });
      setMessage(data.message);
      setCatForm({ name: '', slaHours: 48, departmentId: '' });
      setCatIssueTypes(['']);
      setShowCatForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create category');
    } finally {
      setSavingCat(false);
    }
  }

  async function createDepartment(e) {
    e.preventDefault();
    setError(''); setMessage('');
    setSavingDept(true);
    try {
      const { data } = await api.post('/departments', {
        name: deptForm.name.trim(),
        code: deptForm.code.trim().toUpperCase(),
      });
      setMessage(data.message);
      setDeptForm({ name: '', code: '' });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create department');
    } finally {
      setSavingDept(false);
    }
  }

  async function createMapping(e) {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      const { data } = await api.post('/category-department-mappings', {
        categoryId: mapForm.categoryId,
        departmentId: mapForm.departmentId,
      });
      setMessage(data.message);
      setMapForm({ categoryId: '', departmentId: '' });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create mapping');
    }
  }

  async function changeCategoryDepartment(cat, departmentId) {
    if (!departmentId) return;
    setError('');
    setMessage('');
    try {
      const existingMappingId = cat.department?.mappingId || cat.departments?.[0]?.mappingId;
      if (existingMappingId) {
        const { data } = await api.patch(`/category-department-mappings/${existingMappingId}`, {
          departmentId,
        });
        setMessage(data.message);
      } else {
        const { data } = await api.post('/category-department-mappings', {
          categoryId: cat.id,
          departmentId,
        });
        setMessage(data.message);
      }
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update category department');
    }
  }

  async function toggleCategory(catId, isActive) {
    try {
      await api.patch(`/categories/${catId}`, { isActive: !isActive });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  }

  async function deleteCategory(catId) {
    if (!window.confirm('Delete this category? Issues already using it won\'t be affected.')) return;
    try {
      await api.delete(`/categories/${catId}`);
      setMessage('Category deleted');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  }

  async function addIssueType(catId) {
    if (!newTypeName.trim()) return;
    try {
      await api.post(`/categories/${catId}/issue-types`, { issueType: newTypeName.trim() });
      setNewTypeName('');
      setAddingTypeFor(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add issue type');
    }
  }

  async function removeIssueType(catId, typeName) {
    try {
      await api.delete(`/categories/${catId}/issue-types/${encodeURIComponent(typeName)}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove issue type');
    }
  }

  async function updateIssueStatus(issueId, newStatus, note) {
    try {
      await api.patch(`/admin/issues/${issueId}`, { status: newStatus, note: note || `Status changed to ${newStatus}` });
      setMessage('Issue updated');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  }

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-md rounded-xl bg-white p-8 text-center shadow-soft">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sky">
          <Shield size={28} className="text-civic" />
        </div>
        <h2 className="text-xl font-bold text-ink">Staff Access Required</h2>
        <p className="mt-2 text-sm text-muted">Admin access is limited to officers and municipal admins.</p>
        <Link to="/login" className="mt-4 inline-block cl-btn-primary !px-8">
          Sign in with staff account
        </Link>
      </div>
    );
  }

  const wardOfficers = officers.filter((o) => o.role === 'officer');

  const statusChartData = stats
    ? Object.entries(stats.byStatus).map(([name, value]) => ({ name, value }))
    : [];
  const categoryChartData = stats
    ? Object.entries(stats.byCategory).map(([name, value]) => ({ name, value }))
    : [];
  const agingChartData = stats
    ? Object.entries(stats.aging).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="space-y-6">
      <div className="rounded-[16px] bg-civic p-6 text-white shadow-soft">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield size={20} />
              <span className="text-sm font-semibold text-white/80">
                {isAdmin ? 'Admin' : 'Officer'} dashboard
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Municipal command center</h1>
            <p className="mt-1 text-sm text-white/80">
              Phase {phase}
              {isEnabled('analytics') ? ' · Analytics' : ''}
              {isEnabled('sla') ? ' · SLA Controls' : ''}
              {isEnabled('budget') ? ' · Ward Budgets' : ''}
            </p>
          </div>
          <div className="flex gap-2">
            {isEnabled('sla') && stats && (
              <button
                onClick={runSla}
                className="rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
              >
                <AlertTriangle size={14} className="mr-1.5 inline" />
                Run SLA check
              </button>
            )}
          </div>
        </div>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success-soft px-4 py-3 text-sm text-success">
          <CheckCircle size={16} /> {message}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1.5 shadow-soft">
        {TABS.filter(t => t.id !== 'categories' || isAdmin).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              disabled={!stats}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-civic text-white shadow-md'
                  : 'text-muted hover:bg-canvas hover:text-ink'
              } disabled:opacity-60`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {!stats ? (
        <AdminDashboardSkeleton />
      ) : (
      <>
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Folder} label="Total Tickets" value={stats.totals.total} tone="blue" />
            <StatCard icon={Clock} label="Open / Active" value={stats.totals.open} tone="amber" />
            <StatCard icon={CheckCircle} label="Resolved" value={stats.totals.resolved} tone="green" />
            {isEnabled('sla') ? (
              <StatCard icon={AlertTriangle} label="SLA Breached" value={stats.totals.breached} tone="red" />
            ) : (
              <StatCard icon={TrendingUp} label="Resolution Rate" value={`${stats.totals.resolutionRate}%`} tone="purple" />
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="cl-panel p-5">
              <SectionHeader icon={Activity} title="Status Distribution" />
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {statusChartData.map((entry) => (
                        <Cell key={entry.name} fill={STATUS_COLOR_MAP[entry.name] || '#6b7280'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="cl-panel p-5">
              <SectionHeader icon={BarChart2} title="By Category" />
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#005FBC" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {isEnabled('analytics') && (
            <div className="cl-panel p-5">
              <SectionHeader icon={Clock} title="Issue Aging" subtitle="How long open issues have been pending" />
              <div className="mt-4 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={agingChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" stroke="#005FBC" fill="#e8eef8" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex items-center gap-2 text-sm text-muted">
                Resolution rate:
                <span className="font-bold text-ink">{stats.totals.resolutionRate}%</span>
              </div>
            </div>
          )}

          <div className="cl-panel p-5">
            <SectionHeader icon={Bell} title="Recent Tickets" subtitle="Latest 8 submissions" />
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase text-muted">
                    <th className="px-3 py-2.5">Ticket</th>
                    <th className="px-3 py-2.5">Title</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5">Ward</th>
                    <th className="px-3 py-2.5">Votes</th>
                    <th className="px-3 py-2.5">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((i) => (
                    <tr key={i.id} className="border-b border-mist transition hover:bg-canvas">
                      <td className="px-3 py-2.5">
                        <Link to={`/issues/${i.id}`} className="font-mono font-bold text-civic hover:underline">
                          {i.ticketId}
                        </Link>
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-2.5 font-medium text-ink">{i.title}</td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-bold" style={{
                          background: `${STATUS_COLOR_MAP[i.status]}15`,
                          color: STATUS_COLOR_MAP[i.status],
                        }}>
                          {i.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{i.category}</td>
                      <td className="px-3 py-2.5 text-muted">Ward {i.wardNumber}</td>
                      <td className="px-3 py-2.5 font-semibold">{i.upvoteCount}↑</td>
                      <td className="px-3 py-2.5 text-xs text-muted">{relativeTime(i.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {isEnabled('analytics') && aging && (
            <div className="cl-panel p-5">
              <SectionHeader icon={MapPin} title="Ward Aging Matrix" />
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs uppercase text-muted">
                      <th className="px-3 py-2.5">Ward</th>
                      <th className="px-3 py-2.5">Open</th>
                      <th className="px-3 py-2.5">In Progress</th>
                      <th className="px-3 py-2.5">Escalated</th>
                      <th className="px-3 py-2.5">&gt;7 days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(aging?.wardMatrix || []).map((row) => (
                      <tr key={row.wardNumber} className="border-b border-mist transition hover:bg-canvas">
                        <td className="px-3 py-2.5 font-semibold">
                          {row.wardNumber} · {row.wardName}
                        </td>
                        <td className="px-3 py-2.5">{row.Open}</td>
                        <td className="px-3 py-2.5">{row['In Progress']}</td>
                        <td className="px-3 py-2.5">
                          {row.Escalated > 0 ? (
                            <span className="font-bold text-red-600">{row.Escalated}</span>
                          ) : 0}
                        </td>
                        <td className="px-3 py-2.5">
                          {row.aging['>7 days'] > 0 ? (
                            <span className="font-bold text-amber-600">{row.aging['>7 days']}</span>
                          ) : 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {isEnabled('budget') && (
            <div className="cl-panel p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <SectionHeader
                  icon={Zap}
                  title="Ward Budget Ledger"
                  subtitle={`${wards.length} wards · Annual allocation vs utilization`}
                />
                <div className="w-full sm:w-64">
                  <input
                    type="text"
                    value={budgetSearch}
                    onChange={(e) => setBudgetSearch(e.target.value)}
                    placeholder="Search ward number or name..."
                    className="cl-input !py-1.5 !text-xs"
                  />
                </div>
              </div>

              <div className="cl-scroll-pane mt-4 max-h-[460px] overflow-y-auto overscroll-contain pr-1.5 [scrollbar-gutter:stable]">
                {(() => {
                  const filtered = wards.filter((w) => {
                    if (!budgetSearch.trim()) return true;
                    const q = budgetSearch.toLowerCase();
                    return (
                      String(w.number).includes(q) ||
                      (w.name && w.name.toLowerCase().includes(q)) ||
                      (w.officerName && w.officerName.toLowerCase().includes(q))
                    );
                  });

                  if (filtered.length === 0) {
                    return (
                      <p className="py-8 text-center text-sm text-muted">
                        No wards match "{budgetSearch}".
                      </p>
                    );
                  }

                  return (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {filtered.map((w) => (
                        <div key={w.number} className="rounded-lg border border-mist p-4 transition hover:shadow-sm">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-bold text-ink">Ward {w.number}</span>
                            <span className="max-w-[150px] truncate text-xs text-muted">{w.name}</span>
                          </div>
                          <div className="mt-2 flex items-center justify-between text-xs text-muted">
                            <span>₹{w.utilizedBudgetCr}/{w.annualBudgetCr} Cr</span>
                            <span className="font-bold text-ink">{w.utilizedPercent || 0}%</span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-canvas">
                            <div
                              className={`h-full rounded-full transition-all ${
                                (w.utilizedPercent || 0) > 80 ? 'bg-red-500' : (w.utilizedPercent || 0) > 50 ? 'bg-amber-500' : 'bg-civic'
                              }`}
                              style={{ width: `${w.utilizedPercent || 0}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'issues' && (
        <div className="cl-panel">
          <div className="border-b border-line p-5">
            <SectionHeader icon={Folder} title="All Issues" subtitle={`${allIssues.length} total issues`} />
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Ward</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Votes</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {allIssues.map((issue) => (
                  <tr key={issue.id} className="border-b border-mist transition hover:bg-canvas/50">
                    <td className="px-4 py-3">
                      <Link to={`/issues/${issue.id}`} className="font-mono font-bold text-civic hover:underline">
                        {issue.ticketId}
                      </Link>
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-3 font-medium">{issue.title}</td>
                    <td className="px-4 py-3 text-muted">{issue.category}</td>
                    <td className="px-4 py-3">
                      <select
                        className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold"
                        value={issue.status}
                        onChange={(e) => updateIssueStatus(issue.id, e.target.value)}
                      >
                        {['Open', 'In Progress', 'Escalated', 'Resolved', 'Closed'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${
                        issue.priority === 'Critical' ? 'bg-red-50 text-red-600' :
                        issue.priority === 'High' ? 'bg-amber-50 text-amber-600' :
                        'bg-mist text-muted'
                      }`}>
                        {issue.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">Ward {issue.wardNumber}</td>
                    <td className="px-4 py-3 text-muted">{issue.reporterName}</td>
                    <td className="px-4 py-3 font-semibold">{issue.upvoteCount}↑</td>
                    <td className="px-4 py-3 text-xs text-muted">{relativeTime(issue.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Link to={`/issues/${issue.id}`} className="rounded-md bg-sky px-2.5 py-1 text-xs font-semibold text-civic transition hover:bg-civic hover:text-white">
                        <Eye size={12} className="mr-1 inline" /> View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'officers' && isAdmin && (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <div className="cl-panel p-6">
            <SectionHeader icon={UserPlus} title="Add Ward Officer" subtitle="Creates a staff login and assigns to ward" />
            <form onSubmit={addOfficer} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Full Name</span>
                <input className="cl-input" value={officerForm.name} onChange={(e) => setOfficerForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. JE Priya S" required />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Phone</span>
                <input className="cl-input" inputMode="numeric" value={officerForm.phone} onChange={(e) => setOfficerForm((f) => ({ ...f, phone: e.target.value }))} placeholder="10-digit mobile" required />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Temporary Password</span>
                <input type="password" className="cl-input" value={officerForm.password} onChange={(e) => setOfficerForm((f) => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" minLength={6} required />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-ink">Ward</span>
                  <select className="cl-input" value={officerForm.wardNumber} onChange={(e) => setOfficerForm((f) => ({ ...f, wardNumber: e.target.value }))} required>
                    {wards.map((w) => (
                      <option key={w.number} value={w.number}>
                        {w.corpShort ? `${w.corpShort} ` : ''}
                        Ward {w.wardCode || w.number} · {w.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-ink">Department</span>
                  <select className="cl-input" value={officerForm.department} onChange={(e) => setOfficerForm((f) => ({ ...f, department: e.target.value }))}>
                    {departmentNames.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </label>
              </div>
              <button type="submit" disabled={savingOfficer} className="cl-btn-primary w-full !min-h-[44px]">
                {savingOfficer ? 'Saving…' : 'Add Officer'}
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <div className="cl-panel p-6">
              <SectionHeader icon={Users} title="Ward Officers" subtitle={`${wardOfficers.length} officers`} />
              {wardOfficers.length === 0 ? (
                <p className="mt-4 text-sm text-muted">No officers added yet.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {wardOfficers.map((o) => {
                    const wardData = wards.find((w) => w.number === o.wardNumber);
                    return (
                      <li key={o.id} className="flex items-start justify-between gap-3 rounded-lg border border-mist p-3 transition hover:bg-canvas">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky text-sm font-bold text-civic">
                            {o.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-ink">{o.name}</div>
                            <div className="text-xs text-muted">{o.phone}{o.department ? ` · ${o.department}` : ''}</div>
                            <div className="text-xs text-muted">Ward {o.wardNumber}{wardData ? ` · ${wardData.name}` : ''}</div>
                          </div>
                        </div>
                        <span className="rounded-full bg-sky px-2.5 py-1 text-xs font-bold text-civic">
                          Officer
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="cl-panel p-6">
              <SectionHeader icon={MapPin} title="Ward Roster" subtitle={`${wards.length} wards`} />
              <ul className="cl-scroll-pane mt-4 max-h-[460px] space-y-2 overflow-y-auto overscroll-contain pr-1.5 [scrollbar-gutter:stable]">
                {wards.map((w) => (
                  <li key={w.number} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2.5 text-sm">
                    <span className="font-medium text-ink">{w.number} · {w.name}</span>
                    <span className={`font-semibold ${w.officerName ? 'text-civic' : 'text-muted'}`}>
                      {w.officerName || 'Not Assigned'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'officers' && !isAdmin && (
        <div className="cl-panel p-6">
          <SectionHeader icon={Users} title="Ward Roster" subtitle={`${wards.length} wards`} />
          <ul className="cl-scroll-pane mt-4 max-h-[460px] space-y-2 overflow-y-auto overscroll-contain pr-1.5 [scrollbar-gutter:stable]">
            {wards.map((w) => (
              <li key={w.number} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2.5 text-sm">
                <span className="font-medium text-ink">{w.number} · {w.name}</span>
                <span className={`font-semibold ${w.officerName ? 'text-civic' : 'text-muted'}`}>
                  {w.officerName || 'Not Assigned'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'categories' && isAdmin && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <SectionHeader
              icon={Settings}
              title="Taxonomy"
              subtitle="Departments, issue categories, issue types — one department per category"
            />
            <button
              onClick={() => setShowCatForm(!showCatForm)}
              className="cl-btn-primary"
            >
              <Plus size={16} /> {showCatForm ? 'Cancel' : 'New Category'}
            </button>
          </div>

          <div className="cl-panel p-5">
            <h3 className="font-bold text-ink">Departments</h3>
            <p className="mt-1 text-xs text-muted">2-character codes are used in ticket IDs (CORP+YY+DEPT+SEQ).</p>
            <form onSubmit={createDepartment} className="mt-3 flex flex-wrap items-end gap-2">
              <label className="block min-w-[180px] flex-1">
                <span className="mb-1 block text-xs font-semibold text-muted">Name</span>
                <input className="cl-input" value={deptForm.name} onChange={(e) => setDeptForm((f) => ({ ...f, name: e.target.value }))} required />
              </label>
              <label className="block w-24">
                <span className="mb-1 block text-xs font-semibold text-muted">Code</span>
                <input className="cl-input uppercase" maxLength={2} value={deptForm.code} onChange={(e) => setDeptForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} required />
              </label>
              <button type="submit" disabled={savingDept} className="cl-btn-primary !min-h-[42px]">
                {savingDept ? 'Saving…' : 'Add department'}
              </button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {departments.map((d) => (
                <span key={d.id} className="rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink">
                  <span className="font-mono font-bold text-civic">{d.code}</span> · {d.name}
                </span>
              ))}
            </div>
          </div>

          <form onSubmit={createMapping} className="cl-panel p-5">
            <h3 className="font-bold text-ink">Map category → department</h3>
            <p className="mt-1 text-xs text-muted">
              Each category maps to exactly one department. A department can own many categories.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-muted">Unmapped category</span>
                <select className="cl-input" value={mapForm.categoryId} onChange={(e) => setMapForm((f) => ({ ...f, categoryId: e.target.value }))} required>
                  <option value="">Select…</option>
                  {dynamicCategories
                    .filter((c) => !(c.department || (c.departments && c.departments.length)))
                    .map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-muted">Department</span>
                <select className="cl-input" value={mapForm.departmentId} onChange={(e) => setMapForm((f) => ({ ...f, departmentId: e.target.value }))} required>
                  <option value="">Select…</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.code} · {d.name}</option>
                  ))}
                </select>
              </label>
              <div className="flex items-end">
                <button type="submit" className="cl-btn-primary w-full !min-h-[42px]">Save mapping</button>
              </div>
            </div>
          </form>

          {showCatForm && (
            <form onSubmit={createCategory} className="rounded-xl border-2 border-dashed border-civic/30 bg-sky/10 p-6">
              <h3 className="text-lg font-bold text-ink">Create New Category</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-sm font-semibold text-ink">Category Name</span>
                  <input className="cl-input" value={catForm.name} onChange={(e) => setCatForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Parking Violations" required />
                </label>
                <label className="block sm:col-span-1">
                  <span className="mb-1.5 block text-sm font-semibold text-ink">SLA (hours)</span>
                  <input type="number" className="cl-input" value={catForm.slaHours} onChange={(e) => setCatForm(f => ({ ...f, slaHours: e.target.value }))} />
                </label>
                <label className="block sm:col-span-3">
                  <span className="mb-1.5 block text-sm font-semibold text-ink">Department</span>
                  <select className="cl-input" value={catForm.departmentId} onChange={(e) => setCatForm((f) => ({ ...f, departmentId: e.target.value }))}>
                    <option value="">Select department…</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.code} · {d.name}</option>
                    ))}
                  </select>
                  <span className="mt-1 block text-xs text-muted">One department only — this category cannot be shared across departments.</span>
                </label>
              </div>
              <div className="mt-4">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Issue Types</span>
                {catIssueTypes.map((t, idx) => (
                  <div key={idx} className="mb-2 flex gap-2">
                    <input
                      className="cl-input"
                      value={t}
                      onChange={(e) => {
                        const updated = [...catIssueTypes];
                        updated[idx] = e.target.value;
                        setCatIssueTypes(updated);
                      }}
                      placeholder={`Issue type ${idx + 1}`}
                    />
                    {catIssueTypes.length > 1 && (
                      <button type="button" onClick={() => setCatIssueTypes(catIssueTypes.filter((_, i) => i !== idx))} className="rounded-lg p-2 text-red-500 hover:bg-red-50">
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" onClick={() => setCatIssueTypes([...catIssueTypes, ''])} className="mt-1 text-sm font-semibold text-civic hover:underline">
                  + Add another issue type
                </button>
              </div>
              <button type="submit" disabled={savingCat} className="cl-btn-primary mt-4 !min-h-[44px]">
                {savingCat ? 'Creating…' : 'Create Category'}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {dynamicCategories.map((cat) => (
              <div key={cat.id} className={`rounded-xl border bg-white p-5 shadow-soft transition ${!cat.isActive ? 'border-mist opacity-60' : 'border-line'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-ink">{cat.name}</h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-muted">
                      <span>SLA: {cat.slaHours}h</span>
                      <span className={`font-bold ${cat.isActive ? 'text-emerald-600' : 'text-red-500'}`}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </span>
                      {(cat.department || cat.departments?.[0]) ? (
                        <span className="rounded-full bg-sky px-2 py-0.5 font-semibold text-civic">
                          {(cat.department || cat.departments[0]).code} · {(cat.department || cat.departments[0]).name}
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                          No department
                        </span>
                      )}
                    </div>
                    <label className="mt-2 block max-w-xs">
                      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {(cat.department || cat.departments?.[0]) ? 'Change department' : 'Assign department'}
                      </span>
                      <select
                        className="cl-input !py-1.5 !text-xs"
                        value={(cat.department || cat.departments?.[0])?.id || ''}
                        onChange={(e) => changeCategoryDepartment(cat, e.target.value)}
                      >
                        <option value="">Select…</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>{d.code} · {d.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleCategory(cat.id, cat.isActive)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        cat.isActive ? 'bg-accent-soft text-[#92400e] hover:bg-accent/20' : 'bg-success-soft text-success hover:bg-success/15'
                      }`}
                    >
                      {cat.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button onClick={() => deleteCategory(cat.id)} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100">
                      <Trash2 size={12} className="mr-1 inline" /> Delete
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {cat.issueTypes.map((type) => (
                    <span key={type} className="group inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink">
                      {type}
                      <button
                        onClick={() => removeIssueType(cat.id, type)}
                        className="rounded-full p-0.5 text-muted opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                  {addingTypeFor === cat.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        className="rounded-full border border-civic bg-white px-3 py-1 text-xs outline-none"
                        value={newTypeName}
                        onChange={(e) => setNewTypeName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addIssueType(cat.id); } }}
                        placeholder="New type name"
                        autoFocus
                      />
                      <button onClick={() => addIssueType(cat.id)} className="rounded-full bg-civic px-2 py-1 text-xs font-bold text-white">
                        Add
                      </button>
                      <button onClick={() => { setAddingTypeFor(null); setNewTypeName(''); }} className="text-muted hover:text-ink">
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => setAddingTypeFor(cat.id)} className="inline-flex items-center gap-1 rounded-full border border-dashed border-civic/40 px-3 py-1 text-xs font-semibold text-civic transition hover:bg-sky/30">
                      <Plus size={10} /> Add Type
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}

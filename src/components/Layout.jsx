import { Link, NavLink, Outlet } from 'react-router-dom';
import Icon, { ExternalLink, LogOut, Shield } from './Icon';
import { useAuth } from '../context/AuthContext';
import { useFeatures } from '../context/FeaturesContext';
import NotificationBell from './NotificationBell';
import logo from '../assets/logo.png';

const linkClass = ({ isActive }) => `cl-nav-link${isActive ? ' is-active' : ''}`;

function NavItem({ to, end, icon, children }) {
  return (
    <NavLink to={to} end={end} className={linkClass}>
      <Icon name={icon} size={15} className="opacity-80" />
      <span>{children}</span>
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout, isStaff } = useAuth();
  const { isEnabled } = useFeatures();
  const showAdmin =
    isStaff && (isEnabled('adminBasic') || isEnabled('admin') || isEnabled('analytics'));
  const year = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col bg-outer text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="cl-shell flex items-center justify-between gap-3 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src={logo}
              alt="CivicLens"
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-line"
            />
            <div className="min-w-0">
              <div className="truncate text-[17px] font-bold tracking-tight text-ink">
                CivicLens
              </div>
              <div className="truncate text-xs font-medium text-muted">Report · track · resolve</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-0.5 md:flex">
            <NavItem to="/" end icon="home">
              Home
            </NavItem>
            {user && isEnabled('issues') && (
              <NavItem to="/report" icon="file-edit">
                Report
              </NavItem>
            )}
            {user && isEnabled('issues') && (
              <NavItem to="/my-issues" icon="clipboard-list">
                My issues
              </NavItem>
            )}
            {showAdmin && (
              <NavItem to="/admin" icon="chart-histogram">
                Admin
              </NavItem>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell />
            {user ? (
              <>
                <div className="hidden text-right sm:block">
                  <div className="text-sm font-semibold text-ink">{user.name}</div>
                  <div className="flex items-center justify-end gap-1 text-xs capitalize text-muted">
                    {isStaff && <Shield size={12} />}
                    {user.role}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center justify-center rounded-[10px] border border-line bg-surface p-2 text-muted transition hover:bg-canvas hover:text-ink"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <Link to="/login" className="cl-btn-primary inline-flex items-center gap-1.5">
                <Icon name="user" size={15} />
                Log in
              </Link>
            )}
          </div>
        </div>

        <nav className="cl-shell flex gap-1 overflow-x-auto pb-2.5 md:hidden">
          <NavItem to="/" end icon="home">
            Home
          </NavItem>
          {user && isEnabled('issues') && (
            <NavItem to="/report" icon="file-edit">
              Report
            </NavItem>
          )}
          {user && isEnabled('issues') && (
            <NavItem to="/my-issues" icon="clipboard-list">
              Mine
            </NavItem>
          )}
          {showAdmin && (
            <NavItem to="/admin" icon="chart-histogram">
              Admin
            </NavItem>
          )}
        </nav>
      </header>

      <main className="cl-shell flex-1 py-4 sm:py-6">
        <Outlet />
      </main>

      <footer className="mt-auto border-t border-line bg-surface">
        <div className="cl-shell py-5 sm:py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <img
                src={logo}
                alt=""
                className="mt-0.5 h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-line"
              />
              <div>
                <div className="text-[15px] font-bold text-ink">CivicLens</div>
                <p className="mt-0.5 max-w-sm text-[13px] leading-snug text-muted">
                  Make your city better, one report at a time.
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-[13px] text-muted">
                Developed and powered by{' '}
                <a
                  href="https://webstrail.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-civic hover:underline"
                >
                  Webstrail
                  <ExternalLink size={12} aria-hidden />
                </a>
              </p>
              <p className="mt-1 text-[12px] text-muted">© {year} CivicLens</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.png';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('9876543210');
  const [password, setPassword] = useState('citizen123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(phone, password);
      navigate(user.role === 'admin' || user.role === 'officer' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-[920px] overflow-hidden rounded-[18px] border border-line bg-surface shadow-lift md:grid-cols-2">
      <div className="hidden min-h-[460px] flex-col justify-between bg-civic p-8 text-white md:flex">
        <img
          src={logo}
          alt=""
          className="h-14 w-14 rounded-full object-cover ring-2 ring-white/35"
        />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/70">CivicLens</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight">
            Welcome back to your city inbox
          </h1>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/85">
            Log in to report issues, follow ticket updates, and stay in sync with your ward.
          </p>
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3 md:hidden">
          <img src={logo} alt="" className="h-12 w-12 rounded-full object-cover" />
          <div>
            <p className="cl-kicker">CivicLens</p>
            <h1 className="text-xl font-bold tracking-tight text-ink">Log in</h1>
          </div>
        </div>
        <div className="mb-6 hidden md:block">
          <h2 className="text-[26px] font-bold tracking-tight text-ink">Log in to CivicLens</h2>
          <p className="mt-1 text-[14px] text-muted">Use your registered mobile number.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5">
          <label className="block">
            <span className="cl-label">Phone</span>
            <input
              className="cl-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </label>
          <label className="block">
            <span className="cl-label">Password</span>
            <input
              type="password"
              className="cl-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <p className="text-sm font-medium text-danger">{error}</p>}
          <button disabled={loading} className="cl-btn-primary w-full !min-h-[48px] !text-[16px]">
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line" />
          <span className="text-[13px] text-muted">or</span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <Link to="/register" className="cl-btn-ghost w-full !min-h-[48px]">
          Create new account
        </Link>

        <div className="mt-5 rounded-xl border border-line bg-canvas p-3.5 text-[13px] leading-relaxed text-muted">
          <div className="font-semibold text-ink">Demo accounts</div>
          <div>Citizen · 9876543210 / citizen123</div>
          <div>Officer · 9888888888 / officer123</div>
          <div>Admin · 9999999999 / admin123</div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.png';

export default function Register() {
  const { register, requestOtp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    password: '',
    otp: '',
  });
  const [otpHint, setOtpHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function sendOtp() {
    setError('');
    try {
      const data = await requestOtp(form.phone);
      setOtpHint(`Demo OTP: ${data.demoOtp}`);
      update('otp', data.demoOtp || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send OTP');
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/report');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[480px] overflow-hidden rounded-[18px] border border-line bg-surface shadow-lift">
      <div className="border-b border-line px-6 py-5 text-center">
        <img src={logo} alt="" className="mx-auto h-12 w-12 rounded-full object-cover ring-1 ring-line" />
        <h1 className="mt-3 text-[24px] font-bold tracking-tight text-ink">Create your account</h1>
        <p className="mt-1 text-[15px] text-muted">Report and track ward issues in minutes.</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5 p-5 sm:p-6">
        <label className="block">
          <span className="cl-label">Full name</span>
          <input
            className="cl-input"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            required
          />
        </label>
        <label className="block">
          <span className="cl-label">Phone</span>
          <div className="flex gap-2">
            <input
              className="cl-input"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              required
            />
            <button type="button" onClick={sendOtp} className="cl-btn-ghost shrink-0">
              Get OTP
            </button>
          </div>
        </label>
        <label className="block">
          <span className="cl-label">OTP</span>
          <input
            className="cl-input"
            value={form.otp}
            onChange={(e) => update('otp', e.target.value)}
            required
          />
          {otpHint && <span className="mt-1 block text-[13px] font-medium text-civic">{otpHint}</span>}
        </label>
        <label className="block">
          <span className="cl-label">Password</span>
          <input
            type="password"
            className="cl-input"
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            minLength={6}
            required
          />
        </label>
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
        <button disabled={loading} type="submit" className="cl-btn-primary w-full !min-h-[48px] !text-[16px]">
          {loading ? 'Creating…' : 'Sign up'}
        </button>
      </form>

      <p className="border-t border-line px-5 py-4 text-center text-[15px]">
        <Link to="/login" className="font-semibold text-civic hover:underline">
          Already have an account?
        </Link>
      </p>
    </div>
  );
}

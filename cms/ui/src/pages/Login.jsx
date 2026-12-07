import { useState } from 'react';
import { api } from '../api';

export default function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { token } = await api('/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      onLogin(token);
    } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <div className="login-wrap">
      <form className="panel login" onSubmit={submit}>
        <h1>Journal CMS</h1>
        <p className="muted">Sign in to manage journals, issues, articles and PDFs.</p>
        <label><span>Username</span><input name="username" autoComplete="username" autoFocus required /></label>
        <label><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}

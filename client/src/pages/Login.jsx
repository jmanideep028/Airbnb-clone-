import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      signIn(await api(`/auth/${register ? 'register' : 'login'}`, { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }));
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="stack narrow box" onSubmit={submit}>
      <h1>{register ? 'Create account' : 'Log in'}</h1>
      {register && <label>Name<input name="name" required /></label>}
      <label>Email<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" minLength="8" required /></label>
      {register && (
        <label>I want to
          <select name="role">
            <option value="guest">Book stays (guest)</option>
            <option value="host">List my property (host)</option>
          </select>
        </label>
      )}
      {error && <p className="error">{error}</p>}
      <button className="primary">{register ? 'Sign up' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => { setRegister(!register); setError(''); }}>
        {register ? 'Already have an account? Log in' : 'New here? Sign up'}
      </button>
    </form>
  );
}

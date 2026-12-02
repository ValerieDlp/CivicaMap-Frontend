import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import { GOOGLE_CLIENT_ID } from '../config.js';

export default function LoginView() {
  const { login, loginWithGoogle, setAuthMessage } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const notice = location.state?.notice || location.state?.message || '';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { syncWarning } = await login({ correo, password });
      setAuthMessage(syncWarning);
      navigate(location.state?.from || '/panel', { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle(credential) {
    setError('');
    setSubmitting(true);
    try {
      const { syncWarning } = await loginWithGoogle(credential);
      setAuthMessage(syncWarning);
      navigate(location.state?.from || '/panel', { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell inner-page auth-page">
      <form className="form-card auth-card" onSubmit={submit}>
        <span className="eyebrow">Bienvenido de nuevo</span>
        <h1>Iniciar sesión</h1>
        {notice && <p className="success-message" role="status">{notice}</p>}
        {error && <p className="inline-error" role="alert">{error}</p>}
        <label className="form-field">
          <span>Correo electrónico</span>
          <input type="email" autoComplete="email" value={correo} onChange={(event) => setCorreo(event.target.value)} required />
        </label>
        <label className="form-field">
          <span>Contraseña</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button className="button button-primary button-wide" disabled={submitting} type="submit">
          {submitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
        </button>
        {GOOGLE_CLIENT_ID && (
          <>
            <div className="auth-divider"><span>o</span></div>
            <GoogleSignInButton onCredential={handleGoogle} onError={setError} disabled={submitting} />
          </>
        )}
        <p className="auth-switch">¿Aún no tienes cuenta? <Link to="/registro">Crear cuenta</Link></p>
      </form>
    </main>
  );
}

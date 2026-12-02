import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import RecaptchaBox from '../components/RecaptchaBox.jsx';
import { GOOGLE_CLIENT_ID, RECAPTCHA_SITE_KEY } from '../config.js';

export default function RegisterView() {
  const { register, loginWithGoogle, setAuthMessage } = useAuth();
  const recaptchaRef = useRef(null);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password !== passwordConfirmation) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
      setError('Confirma que no eres un robot con la casilla reCAPTCHA.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        nombre,
        correo,
        password,
        recaptcha_token: recaptchaToken || undefined,
      });
      navigate('/login', {
        replace: true,
        state: { message: 'Tu cuenta se creó correctamente. Inicia sesión para continuar.' },
      });
    } catch (failure) {
      setError(failure.message);
      recaptchaRef.current?.reset();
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
      navigate('/panel', { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell inner-page auth-page">
      <form className="form-card auth-card" onSubmit={submit}>
        <span className="eyebrow">Únete a CivicaMap</span>
        <h1>Crear cuenta</h1>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <label className="form-field">
          <span>Nombre</span>
          <input type="text" autoComplete="name" value={nombre} onChange={(event) => setNombre(event.target.value)} required />
        </label>
        <label className="form-field">
          <span>Correo electrónico</span>
          <input type="email" autoComplete="email" value={correo} onChange={(event) => setCorreo(event.target.value)} required />
        </label>
        <label className="form-field">
          <span>Contraseña</span>
          <input type="password" minLength="8" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <label className="form-field">
          <span>Confirmar contraseña</span>
          <input type="password" minLength="8" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required />
        </label>
        <RecaptchaBox ref={recaptchaRef} onChange={setRecaptchaToken} />
        <button className="button button-primary button-wide" disabled={submitting} type="submit">
          {submitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
        {GOOGLE_CLIENT_ID && (
          <>
            <div className="auth-divider"><span>o</span></div>
            <GoogleSignInButton onCredential={handleGoogle} onError={setError} disabled={submitting} />
          </>
        )}
        <p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link></p>
      </form>
    </main>
  );
}

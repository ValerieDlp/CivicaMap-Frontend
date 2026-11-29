import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterView() {
  const { register } = useAuth();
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
    setSubmitting(true);
    try {
      await register({
        nombre,
        correo,
        password,
      });
      navigate('/login', {
        replace: true,
        state: { message: 'Tu cuenta se creó correctamente. Inicia sesión para continuar.' },
      });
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
        <button className="button button-primary button-wide" disabled={submitting} type="submit">
          {submitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
        <p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link></p>
      </form>
    </main>
  );
}

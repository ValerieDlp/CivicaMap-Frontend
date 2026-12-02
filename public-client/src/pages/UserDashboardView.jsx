import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AvatarUploader from '../components/AvatarUploader.jsx';
import { getApartados, getPedidos, getReservaciones } from '../services/clientApiService.js';

function isUpcoming(item) {
  const date = new Date(`${item.fecha}T${String(item.hora || '23:59').slice(0, 5)}:00`);
  return !Number.isNaN(date.getTime())
    && date >= new Date()
    && ['Pendiente', 'Confirmado'].includes(item.estado);
}

export default function UserDashboardView() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ pedidos: 0, apartados: 0, reservaciones: 0 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      getPedidos(user.id),
      getApartados(user.id),
      getReservaciones(user.id),
    ])
      .then(([pedidos, apartados, reservaciones]) => {
        if (!active) return;
        setCounts({
          pedidos: pedidos.length,
          apartados: apartados.filter((item) => ['Pendiente', 'Confirmado'].includes(item.estado)).length,
          reservaciones: reservaciones.filter(isUpcoming).length,
        });
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user.id]);

  const modules = [
    { to: '/mis-pedidos', title: 'Mis pedidos', count: counts.pedidos, icon: '▤' },
    { to: '/mis-apartados', title: 'Mis apartados', count: counts.apartados, icon: '◷' },
    { to: '/mis-reservaciones', title: 'Mis reservaciones', count: counts.reservaciones, icon: '▦' },
  ];

  return (
    <main className="page-shell inner-page">
      <div className="page-heading">
        <div><span className="eyebrow">Tu cuenta CivicaMap</span><h1>Hola, {user.nombre}</h1><p className="muted">{user.correo}</p></div>
      </div>
      <AvatarUploader />
      {error && <p className="inline-error" role="alert">{error}</p>}
      {loading ? (
        <div className="state-panel">Cargando el resumen de tu cuenta...</div>
      ) : (
        <section className="account-grid" aria-label="Resumen de la cuenta">
          {modules.map((module) => (
            <Link className="account-card" to={module.to} key={module.to}>
              <span className="form-icon" aria-hidden="true">{module.icon}</span>
              <span className="account-card-copy"><strong>{module.title}</strong><small>{module.count} {module.count === 1 ? 'registro' : 'registros'}</small></span>
              <span className="account-card-arrow" aria-hidden="true">→</span>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}

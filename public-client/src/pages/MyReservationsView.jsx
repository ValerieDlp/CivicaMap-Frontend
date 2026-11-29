import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useInteraction } from '../context/InteractionContext.jsx';
import { createReservacion, getReservaciones } from '../services/clientApiService.js';

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function displayDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-MX');
}

export default function MyReservationsView() {
  const { user } = useAuth();
  const { catalog } = useInteraction();
  const availableResources = useMemo(() => catalog.filter((item) => item.disponible), [catalog]);
  const [items, setItems] = useState([]);
  const [catalogoId, setCatalogoId] = useState('');
  const [fecha, setFecha] = useState(tomorrow);
  const [hora, setHora] = useState('09:00');
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!catalogoId && availableResources.length) setCatalogoId(String(availableResources[0].id));
  }, [catalogoId, availableResources]);

  async function load() {
    setItems(await getReservaciones(user.id));
  }

  useEffect(() => {
    let active = true;
    getReservaciones(user.id)
      .then((rows) => { if (active) setItems(rows); })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.id]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      await createReservacion({
        catalogo_id: Number(catalogoId),
        fecha,
        hora,
        observaciones: observaciones.trim() || null,
      });
      setMessage('Tu reservación quedó registrada.');
      setObservaciones('');
      await load();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page-shell inner-page">
      <div className="page-heading"><div><span className="eyebrow">Tu cuenta</span><h1>Mis reservaciones</h1></div></div>
      <div className="reservation-layout">
        <form className="form-card" onSubmit={submit}>
          <div className="form-card-heading"><span className="form-icon">▦</span><div><h2>Agendar servicio</h2><p>El horario se confirmará según la disponibilidad.</p></div></div>
          {availableResources.length === 0 ? <div className="state-panel">No hay servicios disponibles para reservar.</div> : (
            <>
              <label className="form-field"><span>Servicio</span><select required value={catalogoId} onChange={(event) => setCatalogoId(event.target.value)}>{availableResources.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select></label>
              <div className="form-row">
                <label className="form-field"><span>Fecha</span><input type="date" min={tomorrow()} value={fecha} onChange={(event) => setFecha(event.target.value)} required /></label>
                <label className="form-field"><span>Hora</span><input type="time" value={hora} onChange={(event) => setHora(event.target.value)} required /></label>
              </div>
              <label className="form-field"><span>Observaciones <em>(opcional)</em></span><textarea rows="3" maxLength="500" value={observaciones} onChange={(event) => setObservaciones(event.target.value)} /></label>
              {error && <p className="inline-error" role="alert">{error}</p>}
              {message && <p className="success-message" role="status">{message}</p>}
              <button className="button button-primary button-wide" type="submit" disabled={saving}>{saving ? 'Guardando...' : 'Crear reservación'}</button>
            </>
          )}
        </form>
        <section className="private-list">
          <div className="section-heading"><div><span className="eyebrow">Agenda</span><h2>Reservaciones</h2></div><span className="result-count">{items.length}</span></div>
          {loading ? <div className="state-panel">Cargando reservaciones...</div>
            : items.length === 0 ? <div className="empty-compact"><span className="empty-icon">▦</span><p>No tienes reservaciones todavía.</p></div>
              : items.map((item) => (
                <article className="private-card" key={item.id}>
                  <div className="private-card-heading"><div><h2>{item.catalogo?.nombre || item.servicio?.nombre || `Servicio ${item.catalogo_id}`}</h2><span className="muted">{displayDate(item.fecha)} · {String(item.hora || '').slice(0, 5)}</span></div><span className="status-pill">{item.estado}</span></div>
                  {item.observaciones && <p className="muted">{item.observaciones}</p>}
                </article>
              ))}
        </section>
      </div>
    </main>
  );
}

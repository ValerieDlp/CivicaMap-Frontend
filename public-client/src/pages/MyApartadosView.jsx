import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useInteraction } from '../context/InteractionContext.jsx';
import {
  cancelApartado,
  createApartado,
  getApartados,
} from '../services/clientApiService.js';

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function displayDate(value) {
  if (!value) return '—';
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-MX');
}

export default function MyApartadosView() {
  const { user } = useAuth();
  const { catalog } = useInteraction();
  const availableResources = useMemo(() => catalog.filter((item) => item.disponible), [catalog]);
  const [items, setItems] = useState([]);
  const [catalogoId, setCatalogoId] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [fechaLimite, setFechaLimite] = useState(tomorrow);
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!catalogoId && availableResources.length) setCatalogoId(String(availableResources[0].id));
  }, [catalogoId, availableResources]);

  async function load() {
    setItems(await getApartados(user.id));
  }

  useEffect(() => {
    let active = true;
    getApartados(user.id)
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
      await createApartado({
        catalogo_id: Number(catalogoId),
        cantidad: Number(cantidad),
        fecha_limite: fechaLimite,
        observaciones: observaciones.trim() || null,
      });
      setMessage('El apartado quedó registrado en tu cuenta.');
      setObservaciones('');
      await load();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  async function cancel(id) {
    setError('');
    try {
      await cancelApartado(id);
      await load();
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <main className="page-shell inner-page">
      <div className="page-heading"><div><span className="eyebrow">Tu cuenta</span><h1>Mis apartados</h1></div></div>
      <div className="reservation-layout">
        <form className="form-card" onSubmit={submit}>
          <div className="form-card-heading"><span className="form-icon">◷</span><div><h2>Crear un apartado</h2><p>Guarda un servicio en tu cuenta hasta la fecha límite.</p></div></div>
          {availableResources.length === 0 ? <div className="state-panel">No hay servicios disponibles para apartar.</div> : (
            <>
              <label className="form-field"><span>Servicio</span><select required value={catalogoId} onChange={(event) => setCatalogoId(event.target.value)}>{availableResources.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select></label>
              <div className="form-row">
                <label className="form-field"><span>Cantidad</span><input type="number" min="1" step="1" value={cantidad} onChange={(event) => setCantidad(event.target.value)} required /></label>
                <label className="form-field"><span>Fecha límite</span><input type="date" min={tomorrow()} value={fechaLimite} onChange={(event) => setFechaLimite(event.target.value)} required /></label>
              </div>
              <label className="form-field"><span>Observaciones <em>(opcional)</em></span><textarea rows="3" maxLength="500" value={observaciones} onChange={(event) => setObservaciones(event.target.value)} /></label>
              {error && <p className="inline-error" role="alert">{error}</p>}
              {message && <p className="success-message" role="status">{message}</p>}
              <button className="button button-primary button-wide" type="submit" disabled={saving}>{saving ? 'Guardando...' : 'Crear apartado'}</button>
            </>
          )}
        </form>
        <section className="private-list">
          <div className="section-heading"><div><span className="eyebrow">Guardados en tu cuenta</span><h2>Apartados registrados</h2></div><span className="result-count">{items.length}</span></div>
          {loading ? <div className="state-panel">Cargando apartados...</div>
            : items.length === 0 ? <div className="empty-compact"><span className="empty-icon">◷</span><p>No tienes apartados persistentes.</p></div>
              : items.map((item) => (
                <article className="private-card" key={item.id}>
                  <div className="private-card-heading"><div><h2>{item.catalogo?.nombre || item.servicio?.nombre || `Servicio ${item.catalogo_id}`}</h2><span className="muted">Cantidad: {item.cantidad}</span></div><span className="status-pill">{item.estado}</span></div>
                  <div className="private-card-footer"><span>Fecha límite <strong>{displayDate(item.fecha_limite)}</strong></span>
                    {['Pendiente', 'Confirmado'].includes(item.estado) && <button className="text-button text-danger" onClick={() => cancel(item.id)}>Cancelar apartado</button>}
                  </div>
                  {item.observaciones && <p className="muted">{item.observaciones}</p>}
                </article>
              ))}
        </section>
      </div>
    </main>
  );
}

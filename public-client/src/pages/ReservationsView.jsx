import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInteraction } from '../context/InteractionContext.jsx';

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function initialDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return localDateString(date);
}

export default function ReservationsView() {
  const { catalog, reservationItems, createReservation, cancelReservation } = useInteraction();
  const [searchParams] = useSearchParams();
  const [id, setId] = useState(searchParams.get('id') || '');
  const [cantidad, setCantidad] = useState(1);
  const [fecha, setFecha] = useState(initialDate);
  const [horario, setHorario] = useState('');
  const [nota, setNota] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const availableResources = useMemo(() => catalog.filter((item) => item.disponible), [catalog]);

  useEffect(() => {
    if (!id && availableResources.length) setId(String(availableResources[0].id));
  }, [id, availableResources]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await createReservation({ id, cantidad: Number(cantidad), fecha, horario, nota });
      setMessage('Tu apartado temporal quedó registrado por 48 horas.');
      setNota('');
    } catch (failure) {
      setError(failure.message);
    }
  }

  const today = localDateString(new Date());

  return (
    <main className="page-shell inner-page">
      <div className="page-heading">
        <div><span className="eyebrow">Selección temporal, sin iniciar sesión</span><h1>Apartados</h1></div>
      </div>
      <div className="reservation-layout">
        <form className="form-card" onSubmit={submit}>
          <div className="form-card-heading">
            <span className="form-icon">◷</span>
            <div><h2>Crear un apartado</h2><p>Tu apartado se conserva en esta pestaña durante 48 horas.</p></div>
          </div>
          {availableResources.length === 0 ? (
            <div className="state-panel">No hay servicios disponibles para apartar.</div>
          ) : (
            <>
              <label className="form-field">
                <span>Servicio</span>
                <select required value={id} onChange={(event) => setId(event.target.value)}>
                  {availableResources.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
                </select>
              </label>
              <div className="form-row">
                <label className="form-field">
                  <span>Cantidad</span>
                  <input type="number" min="1" step="1" value={cantidad} onChange={(event) => setCantidad(event.target.value)} required />
                </label>
                <label className="form-field">
                  <span>Fecha</span>
                  <input type="date" min={today} value={fecha} onChange={(event) => setFecha(event.target.value)} required />
                </label>
              </div>
              <label className="form-field">
                <span>Horario</span>
                <input type="time" value={horario} onChange={(event) => setHorario(event.target.value)} required />
              </label>
              <label className="form-field">
                <span>Nota <em>(opcional)</em></span>
                <textarea rows="3" maxLength="300" value={nota} onChange={(event) => setNota(event.target.value)} placeholder="Agrega una indicación útil..." />
              </label>
              {error && <p className="inline-error" role="alert">{error}</p>}
              {message && <p className="success-message" role="status">{message}</p>}
              <button className="button button-primary button-wide" type="submit">Apartar temporalmente</button>
            </>
          )}
        </form>

        <section className="reservation-list">
          <div className="section-heading">
            <div><span className="eyebrow">Vigencia limitada</span><h2>Apartados activos</h2></div>
            <span className="result-count">{reservationItems.length}</span>
          </div>
          {reservationItems.length === 0 ? (
            <div className="empty-compact">
              <span className="empty-icon">◷</span>
              <p>No tienes apartados activos.</p>
            </div>
          ) : (
            reservationItems.map((item) => (
              <article className="reservation-card" key={`${item.id}-${item.fechaLimiteExpira}`}>
                <div className="reservation-card-top">
                  <div>
                    <Link className="resource-title" to={`/catalogo/${item.id}`}>{item.recurso.nombre}</Link>
                    <span className="reservation-state">{item.estado}</span>
                  </div>
                  <button className="remove-button" onClick={() => cancelReservation(item.id)} aria-label={`Cancelar apartado de ${item.recurso.nombre}`}>×</button>
                </div>
                <div className="reservation-details">
                  <span>Fecha <strong>{new Date(`${item.fechaReserva}T00:00:00`).toLocaleDateString('es-MX')}</strong></span>
                  <span>Horario <strong>{item.horario}</strong></span>
                  <span>Cantidad <strong>{item.cantidad}</strong></span>
                  <span>Vence <strong>{new Date(item.fechaLimiteExpira).toLocaleString('es-MX')}</strong></span>
                </div>
                {item.nota && <p className="reservation-note">{item.nota}</p>}
                <button className="text-button text-danger" onClick={() => cancelReservation(item.id)}>Cancelar apartado</button>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}

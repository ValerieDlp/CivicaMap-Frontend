import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useInteraction } from '../context/InteractionContext.jsx';
import { getDetalleRecurso } from '../services/clientApiService.js';

export default function ProductDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleFavorite, isFavorite, catalog } = useInteraction();
  const [resource, setResource] = useState(catalog.find((item) => String(item.id) === id));
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    getDetalleRecurso(id)
      .then((item) => {
        if (active) setResource(item);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      });
    return () => { active = false; };
  }, [id]);

  async function run(action) {
    setActionError('');
    try {
      await action();
    } catch (actionFailure) {
      setActionError(actionFailure.message);
    }
  }

  if (error) {
    return (
      <main className="page-shell">
        <div className="state-panel state-error" role="alert">{error}</div>
        <Link className="text-link" to="/">← Volver al catálogo</Link>
      </main>
    );
  }
  if (!resource) return <main className="page-shell"><div className="state-panel">Cargando servicio…</div></main>;

  return (
    <main className="page-shell detail-page">
      <Link className="back-link" to="/">← Volver al catálogo</Link>
      <section className="detail-layout">
        <div className="detail-image-wrap">
          {resource.imagen
            ? <img className="detail-image" src={resource.imagen} alt={resource.nombre} />
            : <div className="image-placeholder detail-placeholder">CM</div>}
        </div>
        <div className="detail-copy">
          <span className="category-pill">{resource.tipo || 'Servicio público'}</span>
          <h1>{resource.nombre}</h1>
          <p className="detail-description">{resource.descripcion || 'Información del servicio público.'}</p>
          <div className="detail-price">{resource.precio > 0 ? `$${resource.precio.toFixed(2)}` : 'Sin costo'}</div>
          <p className={resource.disponible ? 'availability' : 'availability unavailable'}>
            {resource.disponible ? '● Disponible actualmente' : '● No disponible actualmente'}
          </p>
          <div className="detail-actions">
            <button
              className="button button-primary"
              disabled={!resource.disponible}
              onClick={() => run(() => addToCart(resource.id, 1))}
            >
              Agregar al carrito
            </button>
            <button
              className={`button button-secondary ${isFavorite(resource.id) ? 'is-favorite' : ''}`}
              onClick={() => run(() => toggleFavorite(resource.id))}
            >
              {isFavorite(resource.id) ? '♥ Guardado' : '♡ Guardar en favoritos'}
            </button>
            <button
              className="button button-outline"
              onClick={() => navigate(`/apartados?id=${resource.id}`)}
            >
              Apartar / Reservar
            </button>
          </div>
          {actionError && <p className="inline-error" role="alert">{actionError}</p>}
          {resource.especificaciones && (
            <div className="specifications">
              <h2>Información</h2>
              {Object.entries(resource.especificaciones).map(([label, value]) => (
                <p key={label}><span>{label}</span><strong>{String(value)}</strong></p>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

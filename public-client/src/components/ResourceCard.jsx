import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useInteraction } from '../context/InteractionContext.jsx';

export default function ResourceCard({ resource }) {
  const { addToCart, toggleFavorite, isFavorite } = useInteraction();
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setActionError('');
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="resource-card">
      <Link to={`/catalogo/${resource.id}`} className="resource-image-link">
        {resource.imagen ? (
          <img className="resource-image" src={resource.imagen} alt="" loading="lazy" />
        ) : (
          <div className="image-placeholder" aria-hidden="true">CM</div>
        )}
      </Link>
      <div className="resource-card-content">
        <div className="resource-meta">
          <span className="category-pill">{resource.tipo || resource.categoria || 'Servicio'}</span>
          <span className={resource.disponible ? 'availability' : 'availability unavailable'}>
            {resource.disponible ? 'Disponible' : 'No disponible'}
          </span>
        </div>
        <Link className="resource-title" to={`/catalogo/${resource.id}`}>{resource.nombre}</Link>
        <p className="resource-description">{resource.descripcion || 'Consulta los detalles de este servicio público.'}</p>
        <div className="card-bottom">
          <strong className="price">{resource.precio > 0 ? `$${resource.precio.toFixed(2)}` : 'Sin costo'}</strong>
          <Link className="text-link" to={`/catalogo/${resource.id}`}>Ver detalles →</Link>
        </div>
        <div className="card-actions">
          <button
            className="button button-primary button-small"
            disabled={busy || !resource.disponible}
            onClick={() => run(() => addToCart(resource.id, 1))}
          >
            Agregar al carrito
          </button>
          <button
            className={`button button-icon ${isFavorite(resource.id) ? 'is-favorite' : ''}`}
            aria-label={isFavorite(resource.id) ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            title={isFavorite(resource.id) ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            disabled={busy}
            onClick={() => run(() => toggleFavorite(resource.id))}
          >
            ♥
          </button>
          <Link className="button button-secondary button-small" to={`/apartados?id=${resource.id}`}>
            Apartar
          </Link>
        </div>
        {actionError && <p className="inline-error" role="alert">{actionError}</p>}
      </div>
    </article>
  );
}

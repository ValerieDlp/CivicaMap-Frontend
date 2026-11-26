import { Link } from 'react-router-dom';
import { useState } from 'react';
import ResourceCard from '../components/ResourceCard.jsx';
import { useInteraction } from '../context/InteractionContext.jsx';

export default function WishlistView() {
  const { wishlistItems, removeFavorite, addToCart } = useInteraction();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function moveToCart(resource) {
    setMessage('');
    setError('');
    try {
      await addToCart(resource.id, 1);
      setMessage(`${resource.nombre} se agregó al carrito.`);
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <main className="page-shell inner-page">
      <div className="page-heading">
        <div><span className="eyebrow">Guardados en este navegador</span><h1>Favoritos</h1></div>
        <span className="result-count">{wishlistItems.length} guardados</span>
      </div>
      {message && <p className="success-message" role="status">{message}</p>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {wishlistItems.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon heart-icon">♥</span>
          <h2>Aún no guardas favoritos</h2>
          <p>Guarda servicios que quieras consultar más adelante. Se conservarán durante 7 días.</p>
          <Link className="button button-primary" to="/">Explorar catálogo</Link>
        </div>
      ) : (
        <div className="resource-grid">
          {wishlistItems.map(({ recurso, fechaAgregado }) => (
            <div className="wishlist-card-wrap" key={recurso.id}>
              <ResourceCard resource={recurso} />
              <div className="wishlist-extra">
                <span>Guardado el {new Date(fechaAgregado).toLocaleDateString('es-MX')}</span>
                <Link to={`/catalogo/${recurso.id}`}>Ver detalle</Link>
                <button className="text-button" onClick={() => moveToCart(recurso)}>Mover al carrito</button>
                <button className="text-button text-danger" onClick={() => removeFavorite(recurso.id)}>Quitar de favoritos</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

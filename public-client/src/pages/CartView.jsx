import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useInteraction } from '../context/InteractionContext.jsx';

const currency = (amount) => `$${amount.toFixed(2)}`;

export default function CartView() {
  const { cartItems, subtotal, total, updateCartQty, removeFromCart, clearCart } = useInteraction();
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  async function changeQty(id, quantity) {
    setError('');
    try {
      await updateCartQty(id, quantity);
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <main className="page-shell inner-page">
      <div className="page-heading">
        <div><span className="eyebrow">Tu selección</span><h1>Carrito</h1></div>
        {cartItems.length > 0 && <button className="button button-quiet" onClick={clearCart}>Vaciar carrito</button>}
      </div>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {cartItems.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">◇</span>
          <h2>Tu carrito está vacío</h2>
          <p>Explora los servicios públicos y agrega aquí los que te interesan.</p>
          <Link className="button button-primary" to="/">Explorar catálogo</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-list" aria-label="Elementos del carrito">
            {cartItems.map(({ recurso, cantidad, importeParcial }) => (
              <article className="cart-item" key={recurso.id}>
                {recurso.imagen
                  ? <img className="cart-thumb" src={recurso.imagen} alt="" />
                  : <div className="cart-thumb image-placeholder">CM</div>}
                <div className="cart-item-main">
                  <Link className="resource-title" to={`/catalogo/${recurso.id}`}>{recurso.nombre}</Link>
                  <span className="muted">{currency(recurso.precio)} por unidad</span>
                  {!recurso.disponible && <span className="inline-error">No disponible actualmente</span>}
                </div>
                <div className="quantity-control" aria-label={`Cantidad de ${recurso.nombre}`}>
                  <button disabled={cantidad <= 1} onClick={() => changeQty(recurso.id, cantidad - 1)} aria-label="Reducir cantidad">−</button>
                  <span>{cantidad}</span>
                  <button onClick={() => changeQty(recurso.id, cantidad + 1)} aria-label="Aumentar cantidad">+</button>
                </div>
                <strong className="line-total">{currency(importeParcial)}</strong>
                <button className="remove-button" onClick={() => removeFromCart(recurso.id)} aria-label={`Eliminar ${recurso.nombre}`}>×</button>
              </article>
            ))}
          </section>
          <aside className="summary-card">
            <h2>Resumen</h2>
            <div className="summary-row"><span>Subtotal</span><strong>{currency(subtotal)}</strong></div>
            <div className="summary-row"><span>Total</span><strong>{currency(total)}</strong></div>
            <button className="button button-primary button-wide" onClick={() => setConfirming(true)}>
              Continuar / Confirmar
            </button>
            <p className="fine-print">Para confirmar tu solicitud será necesario iniciar sesión.</p>
          </aside>
        </div>
      )}
      {confirming && (
        <div className="modal-backdrop" role="presentation" onClick={() => setConfirming(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="login-required-title" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setConfirming(false)} aria-label="Cerrar">×</button>
            <span className="modal-icon">↗</span>
            <h2 id="login-required-title">Inicia sesión para continuar</h2>
            <p>Tu selección queda guardada en esta pestaña. La confirmación de solicitudes estará disponible al iniciar sesión.</p>
            <button className="button button-primary button-wide" onClick={() => setConfirming(false)}>Entendido</button>
          </div>
        </div>
      )}
    </main>
  );
}

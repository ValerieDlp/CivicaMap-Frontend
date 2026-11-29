import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getPedidos } from '../services/clientApiService.js';

const currency = (amount) => `$${(Number(amount) || 0).toFixed(2)}`;

function dateLabel(value) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-MX');
}

export default function MyOrdersView() {
  const { user } = useAuth();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPedidos(user.id)
      .then((items) => { if (active) setOrders(items); })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.id]);

  return (
    <main className="page-shell inner-page">
      <div className="page-heading">
        <div><span className="eyebrow">Historial de compras</span><h1>Mis pedidos</h1></div>
        <Link className="button button-secondary" to="/">Explorar catálogo</Link>
      </div>
      {location.state?.successMessage && <p className="success-message" role="status">{location.state.successMessage}</p>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {loading ? <div className="state-panel">Cargando tus pedidos...</div>
        : orders.length === 0 ? (
          <div className="empty-state"><span className="empty-icon">▤</span><h2>Aún no tienes pedidos</h2><p>Los pedidos que confirmes aparecerán aquí.</p><Link className="button button-primary" to="/">Ver catálogo</Link></div>
        ) : (
          <section className="private-list">
            {orders.map((order) => {
              const details = order.pedido_detalles || order.detalles || [];
              return (
                <article className="private-card" key={order.id}>
                  <div className="private-card-heading">
                    <div><span className="eyebrow">{order.folio || `Pedido ${order.id}`}</span><h2>{dateLabel(order.fecha || order.created_at)}</h2></div>
                    <span className="status-pill">{order.estado || 'Pendiente'}</span>
                  </div>
                  <div className="private-items">
                    {details.map((detail) => (
                      <div className="private-item-row" key={detail.id || `${detail.catalogo_id}-${detail.nombre_producto}`}>
                        <span>{detail.nombre_producto || detail.catalogo?.nombre || `Servicio ${detail.catalogo_id}`} × {detail.cantidad}</span>
                        <strong>{currency(detail.importe ?? (Number(detail.precio) * Number(detail.cantidad)))}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="private-card-footer">
                    <span>Pago: <strong>{order.payment_status === 'pagado' ? 'Pagado' : 'Pendiente de pago'}</strong></span>
                    <strong>Total {currency(order.total)}</strong>
                  </div>
                  {order.observaciones && <p className="muted">{order.observaciones}</p>}
                </article>
              );
            })}
          </section>
        )}
    </main>
  );
}

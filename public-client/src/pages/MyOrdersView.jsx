import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import CheckoutPanel from '../components/CheckoutPanel.jsx';
import { getPedidos } from '../services/clientApiService.js';

const currency = (amount) => `$${(Number(amount) || 0).toFixed(2)}`;

function dateLabel(value) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-MX');
}

function canPay(order) {
  const orderStatus = String(order.estado || '').toLowerCase();
  const paymentStatus = String(order.payment_status || '').toLowerCase();
  return ['pendiente', 'pendiente_pago'].includes(orderStatus)
    && !['aprobado', 'pagado', 'procesando'].includes(paymentStatus);
}

function orderStatusLabel(status) {
  const normalized = String(status || '').toLowerCase();
  if (['pendiente', 'pendiente_pago'].includes(normalized)) return 'Pendiente de pago';
  return status || 'Pendiente';
}

function paymentStatusLabel(status) {
  const normalized = String(status || '').toLowerCase();
  if (['pendiente', 'pendiente_pago'].includes(normalized)) return 'Pendiente de pago';
  if (['aprobado', 'pagado'].includes(normalized)) return 'Pagado';
  if (normalized === 'procesando') return 'Procesando';
  if (normalized === 'rechazado') return 'Rechazado';
  return status || 'Pendiente de pago';
}

export default function MyOrdersView() {
  const { user } = useAuth();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let active = true;
    getPedidos(user.id)
      .then((items) => { if (active) setOrders(items); })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.id]);

  function openCheckout(order) {
    setCheckoutOrder(order);
    setReceipt(null);
  }

  const sameOrder = (order, target) => (order.id_pedido || order.id) === (target.id_pedido || target.id);

  function handleApproved(payment) {
    const target = checkoutOrder;
    setReceipt(payment);
    setOrders((current) => current.map((order) => (
      sameOrder(order, target)
        ? {
          ...order,
          estado: 'PAGADO',
          payment_status: 'Aprobado',
          payment_method: 'tarjeta',
          paid_at: payment.pagado_en,
          transaction_confirmation: payment.numero_transaccion,
        }
        : order
    )));
  }

  function handleProcessing() {
    const target = checkoutOrder;
    setOrders((current) => current.map((order) => (
      sameOrder(order, target) ? { ...order, payment_status: 'Procesando' } : order
    )));
  }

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
              const orderId = order.id_pedido || order.id;
              return (
                <article className="private-card" key={orderId}>
                  <div className="private-card-heading">
                    <div><span className="eyebrow">{order.folio || `Pedido ${orderId}`}</span><h2>{dateLabel(order.fecha || order.created_at)}</h2></div>
                    <span className="status-pill">{orderStatusLabel(order.estado)}</span>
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
                    <span>Pago: <strong>{paymentStatusLabel(order.payment_status)}</strong></span>
                    <strong>Total {currency(order.total)}</strong>
                  </div>
                  {order.transaction_confirmation && (
                    <p className="success-message" role="status">Transacción: {order.transaction_confirmation}</p>
                  )}
                  {order.observaciones && <p className="muted">{order.observaciones}</p>}
                  {canPay(order) && (
                    <button className="button button-primary" onClick={() => openCheckout(order)}>
                      Pagar Pedido
                    </button>
                  )}
                </article>
              );
            })}
          </section>
        )}

      {checkoutOrder && (
        <div className="modal-backdrop">
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
            {!receipt && (
              <button className="modal-close" onClick={() => setCheckoutOrder(null)} aria-label="Cerrar">×</button>
            )}
            {receipt ? (
              <>
                <span className="modal-icon" aria-hidden="true">✓</span>
                <h2 id="checkout-title">Pago aprobado</h2>
                <p>Tu transacción fue confirmada por la pasarela.</p>
                <p className="success-message"><strong>{receipt.numero_transaccion}</strong></p>
                <button className="button button-primary button-wide" onClick={() => setCheckoutOrder(null)}>Listo</button>
              </>
            ) : (
              <CheckoutPanel order={checkoutOrder} onApproved={handleApproved} onProcessing={handleProcessing} />
            )}
          </section>
        </div>
      )}
    </main>
  );
}

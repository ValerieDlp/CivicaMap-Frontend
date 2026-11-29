import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getPedidos, procesarPago } from '../services/clientApiService.js';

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
  const [method, setMethod] = useState('tarjeta');
  const [scenario, setScenario] = useState('test_success');
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [paymentBusy, setPaymentBusy] = useState(false);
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
    setMethod('tarjeta');
    setScenario('test_success');
    setPaymentMethodId('');
    setPaymentError('');
    setReceipt(null);
  }

  async function submitPayment(event) {
    event.preventDefault();
    if (!checkoutOrder || paymentBusy) return;
    setPaymentError('');
    setPaymentBusy(true);
    try {
      const result = await procesarPago({
        pedido_id: checkoutOrder.id_pedido || checkoutOrder.id,
        metodo_pago: method,
        datos_pago: {
          token: scenario,
          ...(paymentMethodId.trim() ? { payment_method_id: paymentMethodId.trim() } : {}),
        },
      });
      const payment = result.pago;
      if (payment.estado === 'Aprobado') {
        setReceipt(payment);
        setOrders((current) => current.map((order) => (
          (order.id_pedido || order.id) === (checkoutOrder.id_pedido || checkoutOrder.id)
            ? {
              ...order,
              estado: 'PAGADO',
              payment_status: 'Aprobado',
              payment_method: method,
              paid_at: payment.pagado_en,
              transaction_confirmation: payment.numero_transaccion,
            }
            : order
        )));
      } else {
        if (payment.estado === 'Procesando') {
          setOrders((current) => current.map((order) => (
            (order.id_pedido || order.id) === (checkoutOrder.id_pedido || checkoutOrder.id)
              ? { ...order, payment_status: 'Procesando' }
              : order
          )));
        }
        setPaymentError(payment.mensaje_pasarela || 'El pago no fue aprobado.');
      }
    } catch (failure) {
      if (failure.status === 503) {
        setOrders((current) => current.map((order) => (
          (order.id_pedido || order.id) === (checkoutOrder.id_pedido || checkoutOrder.id)
            ? { ...order, payment_status: 'Procesando' }
            : order
        )));
      }
      setPaymentError(failure.message);
    } finally {
      setPaymentBusy(false);
    }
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
              <form onSubmit={submitPayment}>
                <h2 id="checkout-title">Pagar pedido</h2>
                <p>Pedido {checkoutOrder.id_pedido || checkoutOrder.id}. El monto se obtiene del pedido registrado y no se puede editar.</p>
                <div className="summary-card">
                  <div className="summary-row"><span>Total</span><strong>{currency(checkoutOrder.total)}</strong></div>
                </div>
                <label className="form-field">
                  <span>Método de pago</span>
                  <select value={method} onChange={(event) => setMethod(event.target.value)}>
                    <option value="tarjeta">Tarjeta de Crédito/Débito</option>
                    <option value="paypal">PayPal</option>
                    <option value="transferencia">Transferencia Bancaria</option>
                  </select>
                </label>
                {method === 'tarjeta' && (
                  <label className="form-field">
                    <span>Identificador seguro de Stripe (opcional)</span>
                    <input
                      type="text"
                      autoComplete="off"
                      value={paymentMethodId}
                      onChange={(event) => setPaymentMethodId(event.target.value)}
                      placeholder="Déjalo vacío en sandbox"
                    />
                  </label>
                )}
                <label className="form-field">
                  <span>Escenario de prueba (simulador)</span>
                  <select value={scenario} onChange={(event) => setScenario(event.target.value)}>
                    <option value="test_success">Simular Pago Exitoso</option>
                    <option value="test_insufficient_funds">Simular Fondos Insuficientes</option>
                    <option value="test_declined">Simular rechazo del banco</option>
                    <option value="test_gateway_error">Simular error de comunicación</option>
                  </select>
                </label>
                <p className="fine-print">En modo sandbox no se realizan cargos. Para Stripe real solo se acepta un identificador tokenizado `pm_...`; nunca ingreses números de tarjeta ni códigos de seguridad.</p>
                {paymentError && <p className="inline-error" role="alert">{paymentError}</p>}
                <button className="button button-primary button-wide" type="submit" disabled={paymentBusy}>
                  {paymentBusy ? 'Procesando pago...' : 'Confirmar Pago'}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

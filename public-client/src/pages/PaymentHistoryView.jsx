import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getHistorialPagos } from '../services/clientApiService.js';

const currency = (amount) => `$${(Number(amount) || 0).toFixed(2)}`;

function dateTimeLabel(value) {
  if (!value) return 'Sin fecha de pago';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('es-MX');
}

function badgeStyle(status) {
  const colors = {
    Aprobado: ['#edf6ef', '#23734f'],
    Rechazado: ['#fff0ee', '#b33b32'],
    Procesando: ['#fff6df', '#8a6400'],
    Pendiente: ['#eef3f8', '#536c83'],
    Cancelado: ['#f1f1f1', '#666'],
    Reembolsado: ['#f1eafd', '#6846a5'],
  };
  const [backgroundColor, color] = colors[status] || colors.Pendiente;
  return { backgroundColor, color };
}

export default function PaymentHistoryView() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getHistorialPagos(user.id)
      .then((items) => { if (active) setPayments(items); })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.id]);

  return (
    <main className="page-shell inner-page">
      <div className="page-heading">
        <div><span className="eyebrow">Cuenta</span><h1>Historial de Pagos</h1></div>
        <Link className="button button-secondary" to="/mis-pedidos">Mis pedidos</Link>
      </div>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {loading ? <div className="state-panel">Cargando tus pagos...</div>
        : payments.length === 0 ? (
          <div className="empty-state"><h2>Aún no tienes pagos</h2><p>Las transacciones de tus pedidos aparecerán aquí.</p></div>
        ) : (
          <section className="private-list" aria-label="Pagos realizados">
            {payments.map((payment) => (
              <article className="private-card" key={payment.id}>
                <div className="private-card-heading">
                  <div>
                    <span className="eyebrow">N° de Transacción</span>
                    <h2>{payment.numero_transaccion}</h2>
                  </div>
                  <span className="status-pill" style={badgeStyle(payment.estado)}>{payment.estado}</span>
                </div>
                <div className="private-items">
                  <div className="private-item-row">
                    <span>Folio de Pedido</span>
                    <strong>Pedido {payment.pedido?.id_pedido ?? payment.pedido_id}</strong>
                  </div>
                  <div className="private-item-row">
                    <span>Fecha y Hora de Pago</span>
                    <strong>{dateTimeLabel(payment.pagado_en || payment.created_at)}</strong>
                  </div>
                  <div className="private-item-row">
                    <span>Método Utilizado</span>
                    <strong>{payment.metodo_pago}</strong>
                  </div>
                  <div className="private-item-row">
                    <span>Monto</span>
                    <strong>{currency(payment.monto)}</strong>
                  </div>
                </div>
                <p className="muted">{payment.mensaje_pasarela || 'Sin mensaje de la pasarela.'}</p>
              </article>
            ))}
          </section>
        )}
    </main>
  );
}

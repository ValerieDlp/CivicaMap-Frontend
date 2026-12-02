import { useRef, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import RecaptchaBox from './RecaptchaBox.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { procesarPago } from '../services/clientApiService.js';
import { RECAPTCHA_SITE_KEY, STRIPE_PUBLISHABLE_KEY } from '../config.js';

const stripePromise = STRIPE_PUBLISHABLE_KEY ? loadStripe(STRIPE_PUBLISHABLE_KEY) : null;
const currency = (amount) => `$${(Number(amount) || 0).toFixed(2)}`;

const CARD_STYLE = {
  hidePostalCode: true,
  style: {
    base: { fontSize: '15px', color: '#212529', '::placeholder': { color: '#9aa79f' } },
    invalid: { color: '#c64f5a' },
  },
};

/**
 * Cobro del pedido. Con Stripe configurado, los datos de la tarjeta se capturan en el
 * iframe de Stripe Elements y solo viaja al backend el identificador pm_... (tokenizado).
 * Sin clave de Stripe se usa el simulador del backend (desarrollo local).
 */
function useCheckout({ order, onApproved, onProcessing }) {
  const recaptchaRef = useRef(null);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function pay(datosPago, metodoPago = 'tarjeta') {
    if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
      setError('Confirma que no eres un robot con la casilla reCAPTCHA.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await procesarPago({
        pedido_id: order.id_pedido || order.id,
        metodo_pago: metodoPago,
        datos_pago: datosPago,
        recaptcha_token: recaptchaToken || undefined,
      });
      const payment = result.pago;
      if (payment.estado === 'Aprobado') {
        onApproved(payment);
      } else {
        if (payment.estado === 'Procesando') onProcessing();
        setError(payment.mensaje_pasarela || 'El pago no fue aprobado.');
      }
    } catch (failure) {
      if (failure.status === 503) onProcessing();
      setError(failure.message);
    } finally {
      setBusy(false);
      recaptchaRef.current?.reset();
    }
  }

  return { recaptchaRef, setRecaptchaToken, busy, error, setError, pay };
}

function StripeForm(props) {
  const { order } = props;
  const { user } = useAuth();
  const stripe = useStripe();
  const elements = useElements();
  const checkout = useCheckout(props);
  const [cardReady, setCardReady] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!stripe || !elements || checkout.busy) return;
    const card = elements.getElement(CardElement);
    const { paymentMethod, error: stripeError } = await stripe.createPaymentMethod({
      type: 'card',
      card,
      billing_details: { name: user?.nombre, email: user?.correo },
    });
    if (stripeError) {
      checkout.setError(stripeError.message);
      return;
    }
    await checkout.pay({ payment_method_id: paymentMethod.id });
  }

  return (
    <form onSubmit={submit}>
      <h2 id="checkout-title">Pagar pedido</h2>
      <p>Pedido {order.id_pedido || order.id}. El monto se obtiene del pedido registrado.</p>
      <div className="summary-card">
        <div className="summary-row"><span>Total</span><strong>{currency(order.total)}</strong></div>
      </div>
      <div className="form-field">
        <span>Tarjeta de crédito/débito</span>
        <div className="stripe-card-box">
          <CardElement options={CARD_STYLE} onChange={(event) => setCardReady(event.complete)} />
        </div>
      </div>
      <RecaptchaBox ref={checkout.recaptchaRef} onChange={checkout.setRecaptchaToken} />
      <p className="fine-print">Modo de prueba de Stripe: usa la tarjeta 4242 4242 4242 4242, cualquier fecha futura y cualquier CVC. Los datos de tu tarjeta nunca pasan por nuestros servidores.</p>
      {checkout.error && <p className="inline-error" role="alert">{checkout.error}</p>}
      <button className="button button-primary button-wide" type="submit" disabled={checkout.busy || !stripe || !cardReady}>
        {checkout.busy ? 'Procesando pago...' : `Pagar ${currency(order.total)}`}
      </button>
    </form>
  );
}

function SimulatedForm(props) {
  const { order } = props;
  const checkout = useCheckout(props);
  const [method, setMethod] = useState('tarjeta');
  const [scenario, setScenario] = useState('test_success');

  function submit(event) {
    event.preventDefault();
    if (checkout.busy) return;
    checkout.pay({ token: scenario }, method);
  }

  return (
    <form onSubmit={submit}>
      <h2 id="checkout-title">Pagar pedido</h2>
      <p>Pedido {order.id_pedido || order.id}. Pasarela simulada: define VITE_STRIPE_PUBLISHABLE_KEY para usar Stripe.</p>
      <div className="summary-card">
        <div className="summary-row"><span>Total</span><strong>{currency(order.total)}</strong></div>
      </div>
      <label className="form-field">
        <span>Método de pago</span>
        <select value={method} onChange={(event) => setMethod(event.target.value)}>
          <option value="tarjeta">Tarjeta de Crédito/Débito</option>
          <option value="paypal">PayPal</option>
          <option value="transferencia">Transferencia Bancaria</option>
        </select>
      </label>
      <label className="form-field">
        <span>Escenario de prueba (simulador)</span>
        <select value={scenario} onChange={(event) => setScenario(event.target.value)}>
          <option value="test_success">Simular Pago Exitoso</option>
          <option value="test_insufficient_funds">Simular Fondos Insuficientes</option>
          <option value="test_declined">Simular rechazo del banco</option>
          <option value="test_gateway_error">Simular error de comunicación</option>
        </select>
      </label>
      <RecaptchaBox ref={checkout.recaptchaRef} onChange={checkout.setRecaptchaToken} />
      {checkout.error && <p className="inline-error" role="alert">{checkout.error}</p>}
      <button className="button button-primary button-wide" type="submit" disabled={checkout.busy}>
        {checkout.busy ? 'Procesando pago...' : 'Confirmar Pago'}
      </button>
    </form>
  );
}

export default function CheckoutPanel(props) {
  if (stripePromise) {
    return (
      <Elements stripe={stripePromise} options={{ locale: 'es' }}>
        <StripeForm {...props} />
      </Elements>
    );
  }
  return <SimulatedForm {...props} />;
}

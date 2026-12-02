import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RECAPTCHA_SITE_KEY } from '../config.js';

let scriptPromise = null;

function loadRecaptcha() {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit&hl=es';
      script.async = true;
      script.defer = true;
      script.onload = () => window.grecaptcha.ready(() => resolve(window.grecaptcha));
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('No se pudo cargar reCAPTCHA. Revisa tu conexión.'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Casilla "No soy un robot" (reCAPTCHA v2). Entrega el token mediante onChange;
 * el backend lo valida contra la API siteverify de Google.
 * Si no hay VITE_RECAPTCHA_SITE_KEY no se muestra nada.
 */
const RecaptchaBox = forwardRef(function RecaptchaBox({ onChange }, ref) {
  const container = useRef(null);
  const widgetId = useRef(null);
  const onChangeRef = useRef(onChange);
  const [loadError, setLoadError] = useState('');

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useImperativeHandle(ref, () => ({
    reset() {
      if (widgetId.current !== null && window.grecaptcha) window.grecaptcha.reset(widgetId.current);
      onChangeRef.current('');
    },
  }));

  useEffect(() => {
    if (!RECAPTCHA_SITE_KEY) return undefined;
    let cancelled = false;
    loadRecaptcha()
      .then((grecaptcha) => {
        if (cancelled || !container.current || widgetId.current !== null) return;
        widgetId.current = grecaptcha.render(container.current, {
          sitekey: RECAPTCHA_SITE_KEY,
          callback: (token) => onChangeRef.current(token),
          'expired-callback': () => onChangeRef.current(''),
          'error-callback': () => onChangeRef.current(''),
        });
      })
      .catch((failure) => { if (!cancelled) setLoadError(failure.message); });
    return () => { cancelled = true; };
  }, []);

  if (!RECAPTCHA_SITE_KEY) return null;
  return (
    <div className="recaptcha-wrap">
      <div ref={container} />
      {loadError && <p className="inline-error" role="alert">{loadError}</p>}
    </div>
  );
});

export default RecaptchaBox;

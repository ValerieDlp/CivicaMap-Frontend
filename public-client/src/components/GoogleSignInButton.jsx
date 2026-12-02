import { useEffect, useRef } from 'react';
import { GOOGLE_CLIENT_ID } from '../config.js';

let scriptPromise = null;

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(window.google);
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('No se pudo cargar Google Sign-In.'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Botón oficial "Continuar con Google" (Google Identity Services, OAuth 2.0).
 * Entrega el ID token (credential) a onCredential; el backend lo verifica y
 * responde con un token Sanctum.
 */
export default function GoogleSignInButton({ onCredential, onError, disabled = false }) {
  const container = useRef(null);
  const handlers = useRef({ onCredential, onError });

  useEffect(() => { handlers.current = { onCredential, onError }; }, [onCredential, onError]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;
    let cancelled = false;
    loadGoogleIdentity()
      .then((google) => {
        if (cancelled || !container.current) return;
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => handlers.current.onCredential(response.credential),
        });
        container.current.innerHTML = '';
        google.accounts.id.renderButton(container.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          locale: 'es',
          width: 320,
        });
      })
      .catch((failure) => handlers.current.onError?.(failure.message));
    return () => { cancelled = true; };
  }, []);

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <div className={`google-btn-wrap${disabled ? ' is-disabled' : ''}`} aria-disabled={disabled}>
      <div ref={container} />
    </div>
  );
}

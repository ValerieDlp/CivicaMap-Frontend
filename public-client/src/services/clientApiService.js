import axios from 'axios';

const CLIENT_API_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1/client'
).replace(/\/+$/, '');
const API_ROOT = CLIENT_API_URL.replace(/\/client$/, '');
const TOKEN_KEY = 'civicamap_auth_token';

export class ClientApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = 'ClientApiError';
    this.status = status;
    this.errors = errors;
  }
}

const api = axios.create({
  baseURL: API_ROOT,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = window.sessionStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status || 0;
    const body = error.response?.data;
    if (status === 401 && window.sessionStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event('civicamap:unauthorized'));
    }

    let message = body?.message;
    if (status === 401) message = 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.';
    else if (status === 403) message = body?.message || 'No tienes permiso para consultar esta información.';
    else if (status === 409) message = message || 'Ese horario ya no está disponible.';
    else if (status === 422) {
      message = Object.values(body?.errors || {}).flat()[0] || message || 'Revisa los datos ingresados.';
    } else if (status === 502 || status === 503) {
      message = body?.message || 'Error de comunicación con la pasarela de pago.';
    } else if (status >= 500) message = body?.message || 'Ocurrió un error en el servidor. Intenta de nuevo más tarde.';
    else if (!status) message = 'No fue posible conectar con CivicaMap. Verifica que la API esté disponible.';
    else message = message || 'No se pudo completar la solicitud.';

    return Promise.reject(new ClientApiError(message, status, body?.errors || null));
  },
);

async function request(method, path, data) {
  const response = await api.request({ method, url: path, data });
  const result = response.data;
  if (result?.success === false) {
    throw new ClientApiError(
      result.message || 'No se pudo completar la solicitud.',
      response.status,
    );
  }
  return result && Object.prototype.hasOwnProperty.call(result, 'data')
    ? result.data
    : result;
}

function listFrom(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export function resolveImageUrl(image) {
  if (!image || typeof image !== 'string') return '';

  try {
    return new URL(image, `${CLIENT_API_URL}/`).toString();
  } catch {
    return '';
  }
}

export async function getCatalogoPublico() {
  const data = await request('get', '/client/catalogo');
  if (!Array.isArray(data)) {
    throw new ClientApiError('El catálogo recibido tiene un formato inválido.', 502);
  }
  return data.map((item) => ({
    ...item,
    imagen: resolveImageUrl(item.imagen_url),
    precio: Number(item.costo) || 0,
    disponible: item.disponible === true || item.estado === true,
  }));
}

export async function getDetalleRecurso(id) {
  const item = await request('get', `/client/catalogo/${encodeURIComponent(id)}`);
  if (!item || typeof item !== 'object') {
    throw new ClientApiError('El recurso recibido tiene un formato inválido.', 502);
  }
  return {
    ...item,
    imagen: resolveImageUrl(item.imagen_url),
    precio: Number(item.costo) || 0,
    disponible: item.disponible === true || item.estado === true,
  };
}

export function loginClient(credentials) {
  return request('post', '/client/login', credentials);
}

export function loginWithGoogleCredential(credential) {
  return request('post', '/client/auth/google', { credential });
}

export function uploadAvatar(file) {
  const form = new FormData();
  form.append('avatar', file);
  return request('post', '/client/perfil/avatar', form);
}

export function deleteAvatar() {
  return request('delete', '/client/perfil/avatar');
}

export function registerClient(userData) {
  return request('post', '/client/register', userData);
}

export function getClientPerfil() {
  return request('get', '/client/perfil');
}

export function logoutClient() {
  return request('post', '/client/logout');
}

export function syncGuestData(guestData) {
  return request('post', '/client/sync-guest-data', guestData);
}

export async function getPedidos(userId) {
  return listFrom(await request('get', `/pedidos/usuario/${encodeURIComponent(userId)}`));
}

export async function createPedido(productos) {
  return request('post', '/pedidos', { productos });
}

export function procesarPago({ pedido_id, metodo_pago, datos_pago, recaptcha_token }) {
  return request('post', '/pagos/procesar', { pedido_id, metodo_pago, datos_pago, recaptcha_token });
}

export async function getHistorialPagos(userId) {
  return listFrom(await request('get', `/pagos/usuario/${encodeURIComponent(userId)}`));
}

export async function getApartados(userId) {
  return listFrom(await request('get', `/apartados/usuario/${encodeURIComponent(userId)}`));
}

export function createApartado(apartado) {
  return request('post', '/apartados', apartado);
}

export function cancelApartado(id) {
  return request('patch', `/apartados/${encodeURIComponent(id)}/cancelar`);
}

export async function getReservaciones(userId) {
  return listFrom(await request('get', `/reservaciones/usuario/${encodeURIComponent(userId)}`));
}

export function createReservacion(reservacion) {
  return request('post', '/reservaciones', reservacion);
}

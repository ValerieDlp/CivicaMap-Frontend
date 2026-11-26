const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1/client'
).replace(/\/+$/, '');

export class ClientApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ClientApiError';
    this.status = status;
  }
}

async function request(path) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    throw new ClientApiError(
      'No fue posible conectar con el catálogo. Verifica que la API esté disponible.',
      0,
    );
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new ClientApiError('La API devolvió una respuesta inválida.', response.status);
  }

  if (!response.ok || result?.success === false) {
    throw new ClientApiError(
      result?.message || 'No se pudo completar la consulta del catálogo.',
      response.status,
    );
  }

  return result?.data;
}

export function resolveImageUrl(image) {
  if (!image || typeof image !== 'string') return '';

  try {
    return new URL(image, `${API_BASE_URL}/`).toString();
  } catch {
    return '';
  }
}

export async function getCatalogoPublico() {
  const data = await request('/catalogo');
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
  const item = await request(`/catalogo/${encodeURIComponent(id)}`);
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

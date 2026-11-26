const CART_KEY = 'civicamap_cart_session';
const RESERVATIONS_KEY = 'civicamap_reservations_session';
const WISHLIST_KEY = 'civicamap_wishlist_cookie';
const COOKIE_MAX_AGE = 604800;

function validId(id) {
  return (
    (typeof id === 'number' && Number.isFinite(id) && id > 0) ||
    (typeof id === 'string' && id.trim().length > 0)
  );
}

function readSession(key, validate) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return [];
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) throw new TypeError('Expected an array');
    const unique = [];
    const byId = new Map();
    for (const item of value.filter(validate)) {
      const id = String(item.id);
      const existing = byId.get(id);
      if (existing && key === CART_KEY) {
        existing.cantidad += item.cantidad;
      } else if (!existing) {
        byId.set(id, item);
        unique.push(item);
      }
    }
    if (unique.length !== value.length) writeSession(key, unique);
    return unique;
  } catch {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      return [];
    }
    return [];
  }
}

function writeSession(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    throw new Error('No fue posible guardar los datos temporales de esta pestaña.', {
      cause: error,
    });
  }
}

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const entry = document.cookie.split('; ').find((cookie) => cookie.startsWith(prefix));
  return entry ? entry.slice(prefix.length) : null;
}

function removeCookie(name) {
  if (typeof document !== 'undefined') {
    document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

function readWishlist() {
  const raw = readCookie(WISHLIST_KEY);
  if (!raw) return [];
  try {
    const value = JSON.parse(decodeURIComponent(raw));
    if (!Array.isArray(value)) throw new TypeError('Expected an array');
    const valid = value.filter(
      (item) => item && validId(item.id) && typeof item.fechaAgregado === 'string',
    );
    const unique = [...new Map(valid.map((item) => [String(item.id), item])).values()];
    if (unique.length !== value.length) writeWishlist(unique);
    return unique;
  } catch {
    removeCookie(WISHLIST_KEY);
    return [];
  }
}

function writeWishlist(value) {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${WISHLIST_KEY}=${encodeURIComponent(
      JSON.stringify(value),
    )}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  } catch (error) {
    throw new Error('No fue posible guardar los favoritos en este navegador.', {
      cause: error,
    });
  }
}

function isCartEntry(item) {
  return (
    item &&
    validId(item.id) &&
    Number.isInteger(item.cantidad) &&
    item.cantidad > 0 &&
    typeof item.fechaAgregado === 'string'
  );
}

function isReservation(item) {
  if (
    !item ||
    !validId(item.id) ||
    !Number.isInteger(item.cantidad) ||
    item.cantidad < 1 ||
    typeof item.fechaReserva !== 'string' ||
    typeof item.horario !== 'string' ||
    typeof item.fechaLimiteExpira !== 'string' ||
    item.estado !== 'Apartado Temporal'
  ) {
    return false;
  }
  return Date.parse(item.fechaLimiteExpira) > Date.now();
}

export function getCart() {
  return readSession(CART_KEY, isCartEntry);
}

export function saveCart(cart) {
  writeSession(CART_KEY, cart);
}

export function getReservations() {
  return readSession(RESERVATIONS_KEY, isReservation);
}

export function saveReservations(reservations) {
  writeSession(RESERVATIONS_KEY, reservations);
}

export function getWishlist() {
  return readWishlist();
}

export function saveWishlist(wishlist) {
  writeWishlist(wishlist);
}

export function exportPendingGuestData() {
  return {
    carrito: getCart(),
    favoritos: getWishlist(),
    apartados: getReservations(),
  };
}

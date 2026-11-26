import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ClientApiError,
  getCatalogoPublico,
  getDetalleRecurso,
} from '../services/clientApiService.js';
import {
  getCart,
  getReservations,
  getWishlist,
  saveCart,
  saveReservations,
  saveWishlist,
} from '../services/storageService.js';

const InteractionContext = createContext(null);

function requireQuantity(quantity) {
  if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
    throw new Error('La cantidad debe ser un número entero mayor que cero.');
  }
  return Number(quantity);
}

function sameId(left, right) {
  return String(left) === String(right);
}

export function InteractionProvider({ children }) {
  const [catalog, setCatalog] = useState([]);
  const [cart, setCart] = useState(getCart);
  const [wishlist, setWishlist] = useState(getWishlist);
  const [reservations, setReservations] = useState(getReservations);
  const [resourcesById, setResourcesById] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    async function hydrate() {
      setLoading(true);
      setError('');
      try {
        const freshCatalog = await getCatalogoPublico();
        const refs = {
          cart: getCart(),
          wishlist: getWishlist(),
          reservations: getReservations(),
        };
        const ids = [
          ...new Set(
            [...refs.cart, ...refs.wishlist, ...refs.reservations].map((item) =>
              String(item.id),
            ),
          ),
        ];
        const details = await Promise.all(
          ids.map(async (id) => {
            try {
              return [id, await getDetalleRecurso(id)];
            } catch (itemError) {
              if (itemError instanceof ClientApiError && itemError.status === 404) {
                return [id, null];
              }
              throw itemError;
            }
          }),
        );
        if (!active) return;
        const map = Object.fromEntries(details.filter(([, item]) => item));
        const exists = (item) => Boolean(map[String(item.id)]);
        const nextCart = refs.cart.filter(exists);
        const nextWishlist = refs.wishlist.filter(exists);
        const nextReservations = refs.reservations.filter(exists);
        if (nextCart.length !== refs.cart.length) saveCart(nextCart);
        if (nextWishlist.length !== refs.wishlist.length) saveWishlist(nextWishlist);
        if (nextReservations.length !== refs.reservations.length) {
          saveReservations(nextReservations);
        }
        setCatalog(freshCatalog);
        setResourcesById(map);
        setCart(nextCart);
        setWishlist(nextWishlist);
        setReservations(nextReservations);
      } catch (loadError) {
        if (active) {
          setError(loadError.message || 'No se pudo cargar el catálogo.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const getResource = useCallback(
    async (id) => {
      const cached = resourcesById[String(id)] || catalog.find((item) => sameId(item.id, id));
      if (cached) return cached;
      const resource = await getDetalleRecurso(id);
      setResourcesById((current) => ({ ...current, [String(id)]: resource }));
      return resource;
    },
    [catalog, resourcesById],
  );

  const setMessage = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  }, []);

  const addToCart = useCallback(
    async (id, qty = 1) => {
      const quantity = requireQuantity(Number(qty));
      const resource = await getResource(id);
      if (!resource.disponible) throw new Error('Este servicio no está disponible actualmente.');
      const current = getCart();
      const existing = current.find((item) => sameId(item.id, id));
      const next = existing
        ? current.map((item) =>
            sameId(item.id, id) ? { ...item, cantidad: item.cantidad + quantity } : item,
          )
        : [...current, { id: resource.id, cantidad: quantity, fechaAgregado: new Date().toISOString() }];
      saveCart(next);
      setCart(next);
      setMessage(`${resource.nombre} se agregó al carrito.`);
    },
    [getResource, setMessage],
  );

  const updateCartQty = useCallback(
    async (id, qty) => {
      const quantity = requireQuantity(Number(qty));
      const resource = await getResource(id);
      if (!resource.disponible) throw new Error('Este servicio ya no está disponible.');
      const current = getCart();
      if (!current.some((item) => sameId(item.id, id))) return;
      const next = current.map((item) =>
        sameId(item.id, id) ? { ...item, cantidad: quantity } : item,
      );
      saveCart(next);
      setCart(next);
    },
    [getResource],
  );

  const removeFromCart = useCallback((id) => {
    const next = getCart().filter((item) => !sameId(item.id, id));
    saveCart(next);
    setCart(next);
  }, []);

  const clearCart = useCallback(() => {
    saveCart([]);
    setCart([]);
  }, []);

  const toggleFavorite = useCallback(
    async (id) => {
      const resource = await getResource(id);
      const current = getWishlist();
      const exists = current.some((item) => sameId(item.id, id));
      const next = exists
        ? current.filter((item) => !sameId(item.id, id))
        : [...current, { id: resource.id, fechaAgregado: new Date().toISOString() }];
      saveWishlist(next);
      setWishlist(next);
      setMessage(exists ? 'Se quitó de tus favoritos.' : `${resource.nombre} se guardó en favoritos.`);
    },
    [getResource, setMessage],
  );

  const removeFavorite = useCallback((id) => {
    const next = getWishlist().filter((item) => !sameId(item.id, id));
    saveWishlist(next);
    setWishlist(next);
  }, []);

  const isFavorite = useCallback(
    (id) => wishlist.some((item) => sameId(item.id, id)),
    [wishlist],
  );

  const createReservation = useCallback(
    async ({ id, cantidad, fecha, horario, nota = '' }) => {
      const quantity = requireQuantity(Number(cantidad));
      if (!fecha || !horario) throw new Error('Selecciona una fecha y un horario.');
      const scheduledTime = new Date(`${fecha}T${horario}:00`);
      if (Number.isNaN(scheduledTime.getTime()) || scheduledTime <= new Date()) {
        throw new Error('Selecciona una fecha y horario futuros.');
      }
      const resource = await getResource(id);
      if (!resource.disponible) throw new Error('Este servicio no está disponible para apartar.');
      const current = getReservations();
      if (current.some((reservation) => sameId(reservation.id, id))) {
        throw new Error('Ya tienes un apartado activo para este servicio.');
      }
      const next = [
        ...current,
        {
          id: resource.id,
          cantidad: quantity,
          fechaReserva: fecha,
          horario,
          nota: String(nota).trim(),
          fechaLimiteExpira: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
          estado: 'Apartado Temporal',
        },
      ];
      saveReservations(next);
      setReservations(next);
      setMessage(`${resource.nombre} quedó apartado temporalmente por 48 horas.`);
    },
    [getResource, setMessage],
  );

  const cancelReservation = useCallback((id) => {
    const next = getReservations().filter((item) => !sameId(item.id, id));
    saveReservations(next);
    setReservations(next);
    setMessage('Se canceló el apartado temporal.');
  }, [setMessage]);

  const cartItems = useMemo(
    () =>
      cart
        .map((item) => ({
          ...item,
          recurso: resourcesById[String(item.id)] || catalog.find((entry) => sameId(entry.id, item.id)),
        }))
        .filter((item) => item.recurso)
        .map((item) => ({ ...item, importeParcial: item.recurso.precio * item.cantidad })),
    [cart, catalog, resourcesById],
  );
  const wishlistItems = useMemo(
    () =>
      wishlist
        .map((item) => ({
          ...item,
          recurso: resourcesById[String(item.id)] || catalog.find((entry) => sameId(entry.id, item.id)),
        }))
        .filter((item) => item.recurso),
    [wishlist, catalog, resourcesById],
  );
  const reservationItems = useMemo(
    () =>
      reservations
        .map((item) => ({
          ...item,
          recurso: resourcesById[String(item.id)] || catalog.find((entry) => sameId(entry.id, item.id)),
        }))
        .filter((item) => item.recurso),
    [reservations, catalog, resourcesById],
  );
  const subtotal = cartItems.reduce((sum, item) => sum + item.importeParcial, 0);

  const value = {
    catalog,
    loading,
    error,
    notice,
    cart,
    cartItems,
    wishlist,
    wishlistItems,
    reservations,
    reservationItems,
    subtotal,
    total: subtotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    toggleFavorite,
    removeFavorite,
    isFavorite,
    createReservation,
    cancelReservation,
  };

  return <InteractionContext.Provider value={value}>{children}</InteractionContext.Provider>;
}

export function useInteraction() {
  const context = useContext(InteractionContext);
  if (!context) throw new Error('useInteraction debe usarse dentro de InteractionProvider.');
  return context;
}

import { NavLink } from 'react-router-dom';
import { useInteraction } from '../context/InteractionContext.jsx';

function Badge({ count }) {
  return count > 0 ? <span className="nav-badge">{count}</span> : null;
}

export default function Navbar() {
  const { cart, wishlist, reservations } = useInteraction();
  const cartCount = cart.reduce((total, item) => total + item.cantidad, 0);

  return (
    <header className="site-header">
      <NavLink className="brand" to="/" aria-label="CívicaMap inicio">
        <span className="brand-mark"><i className="bi bi-map-fill" aria-hidden="true" /></span>
        <span>CivicaMap</span>
      </NavLink>
      <nav className="main-nav" aria-label="Navegación principal">
        <NavLink to="/" end>Catálogo</NavLink>
        <NavLink to="/carrito">Carrito <Badge count={cartCount} /></NavLink>
        <NavLink to="/favoritos">Favoritos <Badge count={wishlist.length} /></NavLink>
        <NavLink to="/apartados">Apartados <Badge count={reservations.length} /></NavLink>
      </nav>
    </header>
  );
}

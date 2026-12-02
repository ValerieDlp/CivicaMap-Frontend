import { NavLink, useNavigate } from 'react-router-dom';
import { useInteraction } from '../context/InteractionContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function Badge({ count }) {
  return count > 0 ? <span className="nav-badge">{count}</span> : null;
}

export default function Navbar() {
  const { cart, wishlist, reservations } = useInteraction();
  const { isAuthenticated, user, logout, setAuthMessage } = useAuth();
  const navigate = useNavigate();
  const cartCount = cart.reduce((total, item) => total + item.cantidad, 0);

  async function handleLogout() {
    const warning = await logout();
    setAuthMessage(warning || 'Sesión cerrada.');
    navigate('/login', { replace: true });
  }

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
        {isAuthenticated ? (
          <>
            <NavLink to="/panel" className="nav-profile">
              {user.avatarThumb && <img className="nav-avatar" src={user.avatarThumb} alt="" />}
              Mi panel
            </NavLink>
            <NavLink to="/mis-pedidos">Pedidos</NavLink>
            <NavLink to="/mis-pagos">Historial de Pagos</NavLink>
            <NavLink to="/mis-apartados">Mis apartados</NavLink>
            <NavLink to="/mis-reservaciones">Reservaciones</NavLink>
            <button className="nav-logout" onClick={handleLogout} title={`Cerrar sesión de ${user.nombre}`}>Cerrar sesión</button>
          </>
        ) : <NavLink to="/login">Iniciar sesión</NavLink>}
      </nav>
    </header>
  );
}

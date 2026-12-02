import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { useInteraction } from './context/InteractionContext.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { COURSE_NAME, TEAM_MEMBERS, TEAM_NAME } from './config.js';
import CartView from './pages/CartView.jsx';
import CatalogView from './pages/CatalogView.jsx';
import ProductDetailView from './pages/ProductDetailView.jsx';
import ReservationsView from './pages/ReservationsView.jsx';
import WishlistView from './pages/WishlistView.jsx';
import LoginView from './pages/LoginView.jsx';
import RegisterView from './pages/RegisterView.jsx';
import PrivateRoute from './components/PrivateRoute.jsx';
import UserDashboardView from './pages/UserDashboardView.jsx';
import MyOrdersView from './pages/MyOrdersView.jsx';
import PaymentHistoryView from './pages/PaymentHistoryView.jsx';
import MyApartadosView from './pages/MyApartadosView.jsx';
import MyReservationsView from './pages/MyReservationsView.jsx';

function Layout() {
  const { notice } = useInteraction();
  const { authMessage, setAuthMessage } = useAuth();
  return (
    <>
      <Navbar />
      {notice && <div className="toast-message" role="status">{notice}</div>}
      {authMessage && (
        <div className="toast-message" role="status">
          {authMessage}
          <button className="toast-dismiss" onClick={() => setAuthMessage('')} aria-label="Cerrar aviso">×</button>
        </div>
      )}
      <Routes>
        <Route path="/" element={<CatalogView />} />
        <Route path="/catalogo/:id" element={<ProductDetailView />} />
        <Route path="/carrito" element={<CartView />} />
        <Route path="/favoritos" element={<WishlistView />} />
        <Route path="/apartados" element={<ReservationsView />} />
        <Route path="/login" element={<LoginView />} />
        <Route path="/registro" element={<RegisterView />} />
        <Route path="/panel" element={<PrivateRoute><UserDashboardView /></PrivateRoute>} />
        <Route path="/mis-pedidos" element={<PrivateRoute><MyOrdersView /></PrivateRoute>} />
        <Route path="/mis-pagos" element={<PrivateRoute><PaymentHistoryView /></PrivateRoute>} />
        <Route path="/mis-apartados" element={<PrivateRoute><MyApartadosView /></PrivateRoute>} />
        <Route path="/mis-reservaciones" element={<PrivateRoute><MyReservationsView /></PrivateRoute>} />
        <Route path="*" element={<CatalogView />} />
      </Routes>
      <footer className="site-footer">
        <span className="brand-mark"><i className="bi bi-map-fill" aria-hidden="true" /></span>
        <span>CívicaMap · Servicios públicos para una comunidad activa</span>
        <span className="team-credits">
          {COURSE_NAME} · {TEAM_NAME}: {TEAM_MEMBERS.join(' · ')}
        </span>
      </footer>
    </>
  );
}

export default function App() {
  return <Layout />;
}

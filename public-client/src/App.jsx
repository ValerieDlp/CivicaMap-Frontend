import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { useInteraction } from './context/InteractionContext.jsx';
import CartView from './pages/CartView.jsx';
import CatalogView from './pages/CatalogView.jsx';
import ProductDetailView from './pages/ProductDetailView.jsx';
import ReservationsView from './pages/ReservationsView.jsx';
import WishlistView from './pages/WishlistView.jsx';

function Layout() {
  const { notice } = useInteraction();
  return (
    <>
      <Navbar />
      {notice && <div className="toast-message" role="status">{notice}</div>}
      <Routes>
        <Route path="/" element={<CatalogView />} />
        <Route path="/catalogo/:id" element={<ProductDetailView />} />
        <Route path="/carrito" element={<CartView />} />
        <Route path="/favoritos" element={<WishlistView />} />
        <Route path="/apartados" element={<ReservationsView />} />
        <Route path="*" element={<CatalogView />} />
      </Routes>
      <footer className="site-footer">
        <span className="brand-mark"><i className="bi bi-map-fill" aria-hidden="true" /></span>
        <span>CívicaMap · Servicios públicos para una comunidad activa</span>
      </footer>
    </>
  );
}

export default function App() {
  return <Layout />;
}

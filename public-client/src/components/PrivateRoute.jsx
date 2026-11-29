import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function PrivateRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <main className="page-shell inner-page"><div className="state-panel">Verificando tu sesión...</div></main>;
  }
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          notice: 'Debes iniciar sesión con una cuenta activa para acceder a esta sección',
        }}
      />
    );
  }
  return children;
}

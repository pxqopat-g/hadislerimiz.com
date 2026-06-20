import { Navigate } from 'react-router-dom';

export function Favorites() {
  return <Navigate to="/giris?section=favorites" replace />;
}

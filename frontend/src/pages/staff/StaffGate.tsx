import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function StaffGate() {
  const { user } = useAuth();
  if (!user) return null;
  const destination =
    user.role === 'admin' ? '/admin/dashboard' :
    user.role === 'officer' ? '/dept/dashboard' : '/access-denied';
  return <Navigate to={destination} replace />;
}

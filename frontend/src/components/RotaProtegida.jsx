import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Carregando } from './PageFeedback'

export function RotaProtegida({ administrador = false }) {
  const { usuario, carregando } = useAuth()

  if (carregando) return <Carregando />
  if (!usuario) return <Navigate to="/login" replace />
  if (administrador && !usuario.is_staff) return <Navigate to="/" replace />

  return <Outlet />
}

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Requires Admin or Staff (manager operations). */
export function ManagerRoute() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    )
  }

  const ok = !!user && (user.roles.includes('Admin') || user.roles.includes('Staff'))
  if (!ok) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

/** Requires Admin role */
export function AdminRoute() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    )
  }

  if (!user?.roles.includes('Admin')) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

/** Requires the current path to be in user's allowed pages (from API). Admin always allowed for /admin/*. */
export function PagePermissionRoute({ path }: { path: string }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (user.roles.includes('Admin') || user.roles.includes('Staff')) {
    return <Outlet />
  }

  const allowed = user.allowedPages ?? []
  if (allowed.length > 0 && !allowed.includes(path)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

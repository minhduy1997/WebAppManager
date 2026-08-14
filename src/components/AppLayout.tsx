import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { useAuth } from '../context/AuthContext'
import { OpsNotificationsProvider } from '../context/OpsNotificationsContext'
import { adminApi, type PageDto } from '../api/admin'
import './AppLayout.css'

const SIDEBAR_KEY = 'webapp_sidebar_collapsed'

function isMobileViewport() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches
}

export function AppLayout() {
  const { user } = useAuth()
  const location = useLocation()
  const [pages, setPages] = useState<PageDto[]>([])
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_KEY)
    return saved === null ? true : saved === '1'
  })

  useEffect(() => {
    if (!user?.token) return
    adminApi
      .getMyPages(user.token)
      .then(setPages)
      .catch(() => setPages([]))
  }, [user?.token, user?.roles.join(',')])

  useEffect(() => {
    if (isMobileViewport() && !collapsed) {
      setCollapsed(true)
      localStorage.setItem(SIDEBAR_KEY, '1')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  function toggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
      return next
    })
  }

  function closeSidebar() {
    if (!collapsed) {
      setCollapsed(true)
      localStorage.setItem(SIDEBAR_KEY, '1')
    }
  }

  return (
    <OpsNotificationsProvider>
      <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {!collapsed && (
        <button
          type="button"
          className="sidebar-mobile-backdrop"
          aria-label="Close menu"
          onClick={closeSidebar}
        />
      )}
      <Sidebar
        pages={pages}
        collapsed={collapsed}
        onToggle={toggleSidebar}
        onNavigate={closeSidebar}
      />
      <div className="app-shell-main">
        <Header onMenuClick={toggleSidebar} menuOpen={!collapsed} />
        <div className="app-shell-content">
          <Outlet />
        </div>
      </div>
      </div>
    </OpsNotificationsProvider>
  )
}

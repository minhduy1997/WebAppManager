import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { useAuth } from '../context/AuthContext'
import { adminApi, type PageDto } from '../api/admin'
import './AppLayout.css'

const SIDEBAR_KEY = 'webapp_sidebar_collapsed'

export function AppLayout() {
  const { user } = useAuth()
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

  function toggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
      return next
    })
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar pages={pages} collapsed={collapsed} />
      <div className="app-shell-main">
        <Header sidebarCollapsed={collapsed} onToggleSidebar={toggleSidebar} />
        <div className="app-shell-content">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

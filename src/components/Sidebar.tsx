import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { PageDto } from '../api/admin'
import { navLabelKey } from '../i18n/navLabels'
import './Sidebar.css'

interface SidebarProps {
  pages: PageDto[]
  collapsed: boolean
}

type MenuItem =
  | { type: 'link'; page: PageDto; icon: string }
  | { type: 'group'; key: string; label: string; icon: string; children: PageDto[] }

function iconForPath(path: string): string {
  if (path === '/') return 'home'
  if (path.startsWith('/profile')) return 'user'
  if (path.startsWith('/admin/users')) return 'users'
  if (path.startsWith('/admin/pages')) return 'pages'
  if (path.startsWith('/admin/roles')) return 'roles'
  if (path.startsWith('/admin/permissions')) return 'lock'
  if (path.startsWith('/test')) return 'test'
  return 'dot'
}

function buildMenu(pages: PageDto[], adminLabel: string, testLabel: string): MenuItem[] {
  const sorted = [...pages].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
  const admin: PageDto[] = []
  const test: PageDto[] = []
  const items: MenuItem[] = []

  for (const page of sorted) {
    if (page.path.startsWith('/admin')) admin.push(page)
    else if (page.path.startsWith('/test')) test.push(page)
    else items.push({ type: 'link', page, icon: iconForPath(page.path) })
  }

  if (admin.length > 0) {
    items.push({ type: 'group', key: 'admin', label: adminLabel, icon: 'settings', children: admin })
  }
  if (test.length > 0) {
    items.push({ type: 'group', key: 'test', label: testLabel, icon: 'test', children: test })
  }

  return items
}

function MenuIcon({ name }: { name: string }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }

  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 10v10h14V10" />
        </svg>
      )
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 19c1.8-3.2 4-4.5 7-4.5s5.2 1.3 7 4.5" />
        </svg>
      )
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M3 19c1.5-3 3.5-4.2 6-4.2s4.5 1.2 6 4.2" />
          <path d="M14.5 14.8c1.6-.3 3.1.3 4.5 2.2" />
        </svg>
      )
    case 'pages':
      return (
        <svg {...common}>
          <path d="M7 3h7l5 5v13H7z" />
          <path d="M14 3v5h5" />
        </svg>
      )
    case 'roles':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3" />
          <path d="M6 19c1.6-3 3.7-4.2 6-4.2s4.4 1.2 6 4.2" />
          <path d="M16.5 7.5 18 6l1.5 1.5" />
        </svg>
      )
    case 'lock':
      return (
        <svg {...common}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      )
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v2.2M12 18.8V21M4.9 6.5l1.6 1.5M17.5 16l1.6 1.5M3 12h2.2M18.8 12H21M4.9 17.5l1.6-1.5M17.5 8l1.6-1.5" />
        </svg>
      )
    case 'test':
      return (
        <svg {...common}>
          <path d="M9 3h6" />
          <path d="M10 3v6l-4.5 9.5A2 2 0 0 0 7.3 21h9.4a2 2 0 0 0 1.8-2.5L14 9V3" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
        </svg>
      )
  }
}

export function Sidebar({ pages, collapsed }: SidebarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const menu = useMemo(
    () => buildMenu(pages, t('nav.admin'), t('nav.testPages')),
    [pages, t],
  )
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const [flyoutKey, setFlyoutKey] = useState<string | null>(null)
  const flyoutRef = useRef<HTMLDivElement>(null)

  function pageLabel(page: PageDto) {
    const key = navLabelKey(page.path)
    return key ? t(key) : page.name
  }

  useEffect(() => {
    // Auto-expand group containing current route when sidebar is expanded
    const next: Record<string, boolean> = {}
    for (const item of menu) {
      if (item.type === 'group') {
        const active = item.children.some(
          (c) => location.pathname === c.path || location.pathname.startsWith(c.path + '/'),
        )
        if (active) next[item.key] = true
      }
    }
    setOpenGroups((prev) => ({ ...prev, ...next }))
  }, [location.pathname, menu])

  useEffect(() => {
    if (!collapsed) setFlyoutKey(null)
  }, [collapsed])

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (flyoutRef.current && !flyoutRef.current.contains(e.target as Node)) {
        setFlyoutKey(null)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  function toggleGroup(key: string) {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function isChildActive(children: PageDto[]) {
    return children.some(
      (c) => location.pathname === c.path || (c.path !== '/' && location.pathname.startsWith(c.path)),
    )
  }

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : 'expanded'}`}>
      <div className="sidebar-brand">
        <div className="brand-mark">W</div>
        {!collapsed && (
          <div className="brand-text">
            <strong>WebApp</strong>
            <span>Manager</span>
          </div>
        )}
      </div>

      <nav className="sidebar-nav" ref={flyoutRef}>
        {menu.map((item) => {
          if (item.type === 'link') {
            return (
              <NavLink
                key={item.page.id}
                to={item.page.path}
                end={item.page.path === '/'}
                title={pageLabel(item.page)}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <span className="nav-icon">
                  <MenuIcon name={item.icon} />
                </span>
                {!collapsed && <span className="nav-label">{pageLabel(item.page)}</span>}
              </NavLink>
            )
          }

          const groupActive = isChildActive(item.children)
          const expanded = !!openGroups[item.key]
          const flyoutOpen = flyoutKey === item.key

          if (collapsed) {
            return (
              <div key={item.key} className="nav-group-mini">
                <button
                  type="button"
                  title={item.label}
                  className={`nav-item group-trigger ${groupActive || flyoutOpen ? 'active' : ''}`}
                  onClick={() => setFlyoutKey(flyoutOpen ? null : item.key)}
                >
                  <span className="nav-icon">
                    <MenuIcon name={item.icon} />
                  </span>
                </button>
                {flyoutOpen && (
                  <div className="nav-flyout">
                    <div className="nav-flyout-title">{item.label}</div>
                    {item.children.map((child) => (
                      <NavLink
                        key={child.id}
                        to={child.path}
                        className={({ isActive }) => `flyout-link ${isActive ? 'active' : ''}`}
                        onClick={() => setFlyoutKey(null)}
                      >
                        {pageLabel(child)}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )
          }

          return (
            <div key={item.key} className="nav-group">
              <button
                type="button"
                className={`nav-item group-trigger ${groupActive ? 'active' : ''}`}
                onClick={() => toggleGroup(item.key)}
              >
                <span className="nav-icon">
                  <MenuIcon name={item.icon} />
                </span>
                <span className="nav-label">{item.label}</span>
                <span className={`group-chevron ${expanded ? 'open' : ''}`}>▾</span>
              </button>
              {expanded && (
                <div className="nav-children">
                  {item.children.map((child) => (
                    <NavLink
                      key={child.id}
                      to={child.path}
                      className={({ isActive }) => `nav-child ${isActive ? 'active' : ''}`}
                    >
                      {pageLabel(child)}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}

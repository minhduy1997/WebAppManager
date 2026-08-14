import { useMemo } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { PageDto } from '../api/admin'
import { navLabelKey } from '../i18n/navLabels'
import { badgeCountForPath, useOpsNotifications } from '../context/OpsNotificationsContext'
import './Sidebar.css'
import './OpsNotificationBell.css'

interface SidebarProps {
  pages: PageDto[]
  collapsed: boolean
  onToggle: () => void
  onNavigate?: () => void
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
  if (path.startsWith('/catalog/vehicle-categories')) return 'list'
  if (path.startsWith('/catalog/vehicle-models')) return 'car'
  if (path.startsWith('/catalog/vehicles')) return 'car'
  if (path.startsWith('/catalog/locations')) return 'home'
  if (path.startsWith('/catalog/home-banners')) return 'pages'
  if (path.startsWith('/ops/customers')) return 'users'
  if (path.startsWith('/ops/customer-documents')) return 'pages'
  if (path.startsWith('/ops/bookings')) return 'car'
  if (path.startsWith('/ops')) return 'users'
  if (path.startsWith('/catalog')) return 'list'
  return 'dot'
}

function buildMenu(
  pages: PageDto[],
  adminLabel: string,
  catalogLabel: string,
  opsLabel: string,
): MenuItem[] {
  const sorted = [...pages].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
  const admin: PageDto[] = []
  const catalog: PageDto[] = []
  const ops: PageDto[] = []
  const items: MenuItem[] = []

  for (const page of sorted) {
    if (page.path.startsWith('/admin')) admin.push(page)
    else if (page.path.startsWith('/catalog')) catalog.push(page)
    else if (page.path.startsWith('/ops')) ops.push(page)
    else if (page.path.startsWith('/test')) continue
    else items.push({ type: 'link', page, icon: iconForPath(page.path) })
  }

  if (admin.length > 0) {
    items.push({ type: 'group', key: 'admin', label: adminLabel, icon: 'settings', children: admin })
  }
  if (catalog.length > 0) {
    items.push({ type: 'group', key: 'catalog', label: catalogLabel, icon: 'list', children: catalog })
  }
  if (ops.length > 0) {
    items.push({ type: 'group', key: 'ops', label: opsLabel, icon: 'users', children: ops })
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
    case 'flask':
      return (
        <svg {...common}>
          <path d="M9 3h6" />
          <path d="M10 3v5.5L5.8 18.2A2 2 0 0 0 7.6 21h8.8a2 2 0 0 0 1.8-2.8L13.8 8.5V3" />
          <path d="M8.5 14h7" />
        </svg>
      )
    case 'list':
      return (
        <svg {...common}>
          <path d="M8 6h13M8 12h13M8 18h13" />
          <path d="M3 6h.01M3 12h.01M3 18h.01" />
        </svg>
      )
    case 'car':
      return (
        <svg {...common}>
          <path d="M5 16 7 10h10l2 6" />
          <path d="M7 16h10" />
          <circle cx="8.5" cy="16.5" r="1.5" />
          <circle cx="15.5" cy="16.5" r="1.5" />
          <path d="M5 16H3v-2l2-4h2" />
        </svg>
      )
    case 'chevron':
      return (
        <svg {...common} width={16} height={16}>
          <path d="M9 6l6 6-6 6" />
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

export function Sidebar({ pages, collapsed, onToggle, onNavigate }: SidebarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const { summary } = useOpsNotifications()
  const menu = useMemo(
    () =>
      buildMenu(
        pages,
        t('nav.admin'),
        t('nav.catalog'),
        t('nav.ops'),
      ),
    [pages, t],
  )

  function pageLabel(page: PageDto) {
    const key = navLabelKey(page.path)
    return key ? t(key) : page.name
  }

  function isChildActive(children: PageDto[]) {
    return children.some(
      (child) =>
        location.pathname === child.path || location.pathname.startsWith(`${child.path}/`),
    )
  }

  function renderLink(page: PageDto, icon: string) {
    const label = pageLabel(page)
    const count = badgeCountForPath(page.path, summary)
    return (
      <NavLink
        key={page.id}
        to={page.path}
        end={page.path === '/'}
        title={label}
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => onNavigate?.()}
      >
        <span className="nav-icon">
          <MenuIcon name={icon} />
        </span>
        {!collapsed && <span className="nav-label">{label}</span>}
        {count > 0 && (
          <span className="nav-badge" aria-label={`${count} pending`}>
            {count > 99 ? '99+' : count}
          </span>
        )}
      </NavLink>
    )
  }

  function renderGroup(item: Extract<MenuItem, { type: 'group' }>) {
    const groupActive = isChildActive(item.children)
    const groupPending = item.children.some((child) => badgeCountForPath(child.path, summary) > 0)

    return (
      <div key={item.key} className={`nav-group ${groupActive ? 'has-active' : ''}${groupPending ? ' has-pending' : ''}`}>
        <div
          className={`nav-item group-header ${groupActive ? 'active' : ''}`}
          title={item.label}
          tabIndex={0}
          role="button"
          aria-haspopup="menu"
        >
          <span className="nav-icon">
            <MenuIcon name={item.icon} />
          </span>
          {!collapsed && (
            <>
              <span className="nav-label">{item.label}</span>
              <span className="nav-chevron" aria-hidden="true">
                <MenuIcon name="chevron" />
              </span>
            </>
          )}
        </div>

        <div className="nav-flyout" role="menu">
          {item.children.map((child) => {
            const count = badgeCountForPath(child.path, summary)
            return (
            <NavLink
              key={child.id}
              to={child.path}
              title={pageLabel(child)}
              role="menuitem"
              className={({ isActive }) => `nav-flyout-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate?.()}
            >
              <span>{pageLabel(child)}</span>
              {count > 0 && (
                <span className="nav-badge" aria-label={`${count} pending`}>
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </NavLink>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : 'expanded'}`}>
      <div className="sidebar-brand">
        <button
          type="button"
          className="brand-mark"
          onClick={onToggle}
          title={collapsed ? t('header.expandMenu') : t('header.collapseMenu')}
          aria-label={t('header.toggleSidebar')}
        >
          W
        </button>
        {!collapsed && (
          <button type="button" className="brand-text" onClick={onToggle}>
            <strong>WebApp</strong>
            <span>Manager</span>
          </button>
        )}
      </div>

      <nav className="sidebar-nav">
        {menu.map((item) =>
          item.type === 'link' ? renderLink(item.page, item.icon) : renderGroup(item),
        )}
      </nav>
    </aside>
  )
}

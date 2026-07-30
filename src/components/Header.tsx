import { useTranslation } from 'react-i18next'
import { UserMenu } from './UserMenu'
import { LocaleThemeControls } from './LocaleThemeControls'
import './Header.css'

interface HeaderProps {
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
}

export function Header({ sidebarCollapsed, onToggleSidebar }: HeaderProps) {
  const { t } = useTranslation()

  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? t('header.expandMenu') : t('header.collapseMenu')}
          aria-label={t('header.toggleSidebar')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <div className="header-brand">{t('header.brand')}</div>
      </div>
      <div className="header-right">
        <LocaleThemeControls />
        <UserMenu />
      </div>
    </header>
  )
}

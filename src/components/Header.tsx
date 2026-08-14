import { useTranslation } from 'react-i18next'
import { UserMenu } from './UserMenu'
import { LocaleThemeControls } from './LocaleThemeControls'
import { OpsNotificationBell } from './OpsNotificationBell'
import './Header.css'

type Props = {
  onMenuClick?: () => void
  menuOpen?: boolean
}

export function Header({ onMenuClick, menuOpen = false }: Props) {
  const { t } = useTranslation()

  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="header-menu-btn"
          aria-label={t('header.toggleSidebar')}
          aria-expanded={menuOpen}
          onClick={onMenuClick}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <div className="header-brand">{t('header.brand')}</div>
      </div>
      <div className="header-right">
        <LocaleThemeControls />
        <OpsNotificationBell />
        <UserMenu />
      </div>
    </header>
  )
}

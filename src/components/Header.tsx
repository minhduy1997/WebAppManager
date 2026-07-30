import { useTranslation } from 'react-i18next'
import { UserMenu } from './UserMenu'
import { LocaleThemeControls } from './LocaleThemeControls'
import './Header.css'

export function Header() {
  const { t } = useTranslation()

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="header-brand">{t('header.brand')}</div>
      </div>
      <div className="header-right">
        <LocaleThemeControls />
        <UserMenu />
      </div>
    </header>
  )
}

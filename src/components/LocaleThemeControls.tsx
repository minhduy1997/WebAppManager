import { useTranslation } from 'react-i18next'
import { useTheme } from '../context/ThemeContext'
import './LocaleThemeControls.css'

export function LocaleThemeControls() {
  const { i18n, t } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const nextLang = i18n.language.startsWith('vi') ? 'en' : 'vi'

  return (
    <div className="locale-theme-controls">
      <button
        type="button"
        className="ctrl-btn"
        onClick={() => void i18n.changeLanguage(nextLang)}
        title={t('header.switchLanguage')}
        aria-label={t('header.switchLanguage')}
      >
        {i18n.language.startsWith('vi') ? 'EN' : 'VI'}
      </button>
      <button
        type="button"
        className="ctrl-btn"
        onClick={toggleTheme}
        title={t('header.toggleTheme')}
        aria-label={t('header.toggleTheme')}
      >
        {theme === 'light' ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 14.5A8.5 8.5 0 1 1 12.5 3 7 7 0 0 0 21 14.5z" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        )}
      </button>
    </div>
  )
}

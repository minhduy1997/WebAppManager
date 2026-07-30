import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { displayName } from '../utils/userDisplay'
import './HomePage.css'

export function HomePage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  return (
    <div className="home-page">
      <h2>{t('home.welcome')}</h2>
      <p>
        {t('home.signedInAs')}{' '}
        <strong>{user ? displayName(user.email, user.fullName) : ''}</strong>
      </p>
      <p>
        {t('home.email')} <strong>{user?.email}</strong>
      </p>
      <p>
        {t('home.role')} <strong>{user?.roles.join(', ') || t('common.user')}</strong>
      </p>
    </div>
  )
}

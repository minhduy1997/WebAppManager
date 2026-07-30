import { useTranslation } from 'react-i18next'
import './admin/admin.css'

export function TestPageA() {
  const { t } = useTranslation()
  return (
    <div className="test-page">
      <h2>{t('test.pageATitle')}</h2>
      <p>{t('test.pageADesc')}</p>
    </div>
  )
}

export function TestPageB() {
  const { t } = useTranslation()
  return (
    <div className="test-page">
      <h2>{t('test.pageBTitle')}</h2>
      <p>{t('test.pageBDesc')}</p>
    </div>
  )
}

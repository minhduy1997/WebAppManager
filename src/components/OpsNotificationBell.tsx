import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useOpsNotifications } from '../context/OpsNotificationsContext'
import './OpsNotificationBell.css'

export function OpsNotificationBell() {
  const { t } = useTranslation()
  const { summary, browserNotifyEnabled, setBrowserNotifyEnabled, liveConnected } = useOpsNotifications()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const total = summary?.total ?? 0

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  if (!summary) return null

  const items = [
    {
      key: 'deposit',
      count: summary.bookingsDepositToConfirm,
      label: t('notifications.bookingsDepositToConfirm', { count: summary.bookingsDepositToConfirm }),
      to: '/ops/bookings',
    },
    {
      key: 'new',
      count: summary.bookingsNew,
      label: t('notifications.bookingsNew', { count: summary.bookingsNew }),
      to: '/ops/bookings',
    },
    {
      key: 'docs',
      count: summary.customerDocumentsPending,
      label: t('notifications.documentsPending', { count: summary.customerDocumentsPending }),
      to: '/ops/customer-documents',
    },
    {
      key: 'return',
      count: summary.returnsToConfirm,
      label: t('notifications.returnsToConfirm', { count: summary.returnsToConfirm }),
      to: '/ops/bookings',
    },
  ].filter((x) => x.count > 0)

  return (
    <div className="ops-notify" ref={rootRef}>
      <button
        type="button"
        className="ops-notify__btn"
        aria-label={t('notifications.title')}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15 17H9l-1-4H5a4 4 0 0 1 4-4V8a5 5 0 0 1 10 0v1a4 4 0 0 1-1 3.9L17 17Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M10 20a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        {total > 0 && (
          <span className="ops-notify__badge">{total > 99 ? '99+' : total}</span>
        )}
      </button>

      {open && (
        <div className="ops-notify__panel" role="dialog" aria-label={t('notifications.title')}>
          <div className="ops-notify__head">
            <strong>{t('notifications.title')}</strong>
            {liveConnected ? (
              <span className="ops-notify__live">{t('notifications.live')}</span>
            ) : (
              <span className="muted ops-notify__live">{t('notifications.polling')}</span>
            )}
            {total === 0 && <span className="muted">{t('notifications.empty')}</span>}
          </div>

          {items.length > 0 && (
            <ul className="ops-notify__list">
              {items.map((item) => (
                <li key={item.key}>
                  <Link to={item.to} className="ops-notify__item" onClick={() => setOpen(false)}>
                    <span className="ops-notify__count">{item.count}</span>
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <label className="ops-notify__toggle">
            <input
              type="checkbox"
              checked={browserNotifyEnabled}
              onChange={(e) => void setBrowserNotifyEnabled(e.target.checked)}
            />
            <span>{t('notifications.browserEnable')}</span>
          </label>
        </div>
      )}
    </div>
  )
}

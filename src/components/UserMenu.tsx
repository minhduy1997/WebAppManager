import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trans, useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { resolveFileUrl } from '../api/auth'
import { displayName, initials } from '../utils/userDisplay'
import './UserMenu.css'

export function UserMenu() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  if (!user) return null

  const roleLabel = user.roles.length > 0 ? user.roles.join(', ') : t('common.user')
  const name = displayName(user.email, user.fullName)
  const avatarSrc = resolveFileUrl(user.avatarUrl)

  return (
    <div className="user-menu" ref={menuRef}>
      <button
        type="button"
        className="user-menu-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {avatarSrc ? (
          <img className="user-avatar-img" src={avatarSrc} alt={name} />
        ) : (
          <div className="user-avatar">{initials(user.email, user.fullName)}</div>
        )}
        <div className="user-meta">
          <span className="user-greeting">
            <Trans i18nKey="userMenu.hi" values={{ name }} components={{ strong: <strong /> }} />
          </span>
          <span className="user-role">{roleLabel}</span>
        </div>
        <span className={`chevron ${open ? 'open' : ''}`}>▾</span>
      </button>

      {open && (
        <div className="user-dropdown">
          <button
            type="button"
            className="dropdown-item"
            onClick={() => {
              setOpen(false)
              navigate('/profile')
            }}
          >
            <span className="item-icon">👤</span>
            {t('userMenu.myProfile')}
          </button>
          <button
            type="button"
            className="dropdown-item"
            onClick={() => {
              setOpen(false)
              logout()
            }}
          >
            <span className="item-icon">⎋</span>
            {t('userMenu.logout')}
          </button>
          <div className="dropdown-version">{t('common.version', { version: '1.0.0' })}</div>
        </div>
      )}
    </div>
  )
}

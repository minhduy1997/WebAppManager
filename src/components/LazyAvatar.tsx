import { useState } from 'react'
import { resolveFileUrl } from '../api/auth'
import { displayName, initials } from '../utils/userDisplay'
import './LazyAvatar.css'

interface LazyAvatarProps {
  email: string
  fullName?: string | null
  avatarUrl?: string | null
  size?: number
}

export function LazyAvatar({ email, fullName, avatarUrl, size = 36 }: LazyAvatarProps) {
  const src = resolveFileUrl(avatarUrl)
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const label = displayName(email, fullName)
  const letters = initials(email, fullName)

  const showImage = !!src && !failed

  return (
    <div
      className="lazy-avatar"
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      title={label}
    >
      {(!showImage || !loaded) && <span className="lazy-avatar-fallback">{letters}</span>}
      {showImage && (
        <img
          className={`lazy-avatar-img ${loaded ? 'is-loaded' : ''}`}
          src={src}
          alt={label}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}

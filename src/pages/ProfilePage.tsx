import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { changePasswordApi, resolveFileUrl } from '../api/auth'
import { displayName, initials, usernameFromEmail } from '../utils/userDisplay'
import './ProfilePage.css'

export function ProfilePage() {
  const { t } = useTranslation()
  const { user, logout, updateProfile, uploadAvatar } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [showEditForm, setShowEditForm] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  if (!user) return null

  const name = displayName(user.email, user.fullName)
  const username = usernameFromEmail(user.email)
  const role = user.roles.length > 0 ? user.roles.join(', ') : t('common.user')
  const avatarSrc = resolveFileUrl(user.avatarUrl)

  function openEditForm() {
    setFullName(user!.fullName?.trim() || displayName(user!.email))
    setEmail(user!.email)
    setShowEditForm(true)
    setShowPasswordForm(false)
    setError('')
    setSuccess('')
  }

  async function onAvatarSelected(file: File | undefined) {
    if (!file) return
    setError('')
    setSuccess('')
    setUploadingAvatar(true)
    try {
      await uploadAvatar(file)
      setSuccess(t('profile.avatarUpdated'))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('profile.avatarFailed'))
    } finally {
      setUploadingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function onUpdateProfile(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!fullName.trim()) {
      setError(t('profile.fullNameRequired'))
      return
    }

    setSubmitting(true)
    try {
      await updateProfile({
        email: email.trim(),
        fullName: fullName.trim(),
      })
      setSuccess(t('profile.profileUpdated'))
      setShowEditForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('profile.profileFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (newPassword !== confirmPassword) {
      setError(t('profile.passwordMismatch'))
      return
    }

    if (newPassword.length < 6) {
      setError(t('profile.passwordTooShort'))
      return
    }

    setSubmitting(true)
    try {
      await changePasswordApi(user!.token, {
        currentPassword,
        newPassword,
      })
      setSuccess(t('profile.passwordChanged'))
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowPasswordForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('profile.passwordFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-card">
        <div className="profile-avatar-block">
          {avatarSrc ? (
            <img className="profile-avatar-img" src={avatarSrc} alt={name} />
          ) : (
            <div className="profile-avatar">{initials(user.email, user.fullName)}</div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            hidden
            onChange={(e) => onAvatarSelected(e.target.files?.[0])}
          />
          <button
            type="button"
            className="avatar-btn"
            disabled={uploadingAvatar}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadingAvatar ? t('profile.uploading') : t('profile.changeAvatar')}
          </button>
        </div>

        <div className="profile-rows">
          <div className="profile-row">
            <span className="label">{t('profile.name')}</span>
            <span className="value">{name}</span>
          </div>
          <div className="profile-row">
            <span className="label">{t('profile.username')}</span>
            <span className="value">{username}</span>
          </div>
          <div className="profile-row">
            <span className="label">{t('profile.email')}</span>
            <span className="value">{user.email}</span>
          </div>
          <div className="profile-row">
            <span className="label">{t('profile.role')}</span>
            <span className="value">{role}</span>
          </div>
        </div>

        {success && <div className="profile-success">{success}</div>}
        {error && !showPasswordForm && !showEditForm && (
          <div className="profile-error">{error}</div>
        )}

        <div className="profile-actions three">
          <button type="button" className="action-btn" onClick={openEditForm}>
            {t('profile.editProfile')}
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={() => {
              setShowPasswordForm((v) => !v)
              setShowEditForm(false)
              setError('')
              setSuccess('')
            }}
          >
            {t('profile.changePassword')}
          </button>
          <button type="button" className="action-btn" onClick={logout}>
            {t('profile.logout')}
          </button>
        </div>

        {showEditForm && (
          <form className="password-form" onSubmit={onUpdateProfile}>
            <h3>{t('profile.editProfile')}</h3>
            {error && <div className="profile-error">{error}</div>}

            <label>
              {t('profile.fullName')}
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={100}
              />
            </label>

            <label>
              {t('common.email')}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>

            <div className="password-form-actions">
              <button type="submit" disabled={submitting}>
                {submitting ? t('common.saving') : t('common.save')}
              </button>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setShowEditForm(false)
                  setError('')
                }}
              >
                {t('common.cancel')}
              </button>
            </div>
          </form>
        )}

        {showPasswordForm && (
          <form className="password-form" onSubmit={onChangePassword}>
            <h3>{t('profile.changePassword')}</h3>
            {error && <div className="profile-error">{error}</div>}

            <label>
              {t('profile.currentPassword')}
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </label>

            <label>
              {t('profile.newPassword')}
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </label>

            <label>
              {t('profile.confirmPassword')}
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </label>

            <div className="password-form-actions">
              <button type="submit" disabled={submitting}>
                {submitting ? t('common.saving') : t('common.save')}
              </button>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setShowPasswordForm(false)
                  setError('')
                }}
              >
                {t('common.cancel')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

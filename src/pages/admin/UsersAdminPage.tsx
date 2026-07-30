import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { adminApi, type RoleDto, type UserDto } from '../../api/admin'
import { LazyAvatar } from '../../components/LazyAvatar'
import './admin.css'

const emptyForm = {
  email: '',
  fullName: '',
  password: '',
  isActive: true,
  roles: ['Staff'] as string[],
}

export function UsersAdminPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [users, setUsers] = useState<UserDto[]>([])
  const [roles, setRoles] = useState<RoleDto[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'create' | 'edit' | 'reset' | null>(null)
  const [editing, setEditing] = useState<UserDto | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [resetPassword, setResetPassword] = useState('')
  const [saving, setSaving] = useState(false)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [u, r] = await Promise.all([adminApi.getUsers(token), adminApi.getRoles(token)])
      setUsers(u)
      setRoles(r)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [token, t])

  useEffect(() => {
    void load()
  }, [load])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setModal('create')
    setError('')
    setSuccess('')
  }

  function openEdit(u: UserDto) {
    setEditing(u)
    setForm({
      email: u.email,
      fullName: u.fullName ?? '',
      password: '',
      isActive: u.isActive,
      roles: [...u.roles],
    })
    setModal('edit')
    setError('')
    setSuccess('')
  }

  function openReset(u: UserDto) {
    setEditing(u)
    setResetPassword('')
    setModal('reset')
    setError('')
    setSuccess('')
  }

  function toggleRole(roleName: string) {
    setForm((prev) => ({
      ...prev,
      roles: prev.roles.includes(roleName)
        ? prev.roles.filter((r) => r !== roleName)
        : [...prev.roles, roleName],
    }))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (modal === 'create') {
        await adminApi.createUser(token, {
          email: form.email.trim(),
          password: form.password,
          fullName: form.fullName.trim() || undefined,
          roles: form.roles,
        })
        setSuccess(t('users.created'))
      } else if (modal === 'edit' && editing) {
        await adminApi.updateUser(token, editing.id, {
          email: form.email.trim(),
          fullName: form.fullName.trim() || undefined,
          isActive: form.isActive,
          roles: form.roles,
        })
        setSuccess(t('users.updated'))
      }
      setModal(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onReset(e: FormEvent) {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    setError('')
    try {
      await adminApi.resetPassword(token, editing.id, resetPassword)
      setSuccess(t('users.passwordReset', { email: editing.email }))
      setModal(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('users.resetFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(u: UserDto) {
    setError('')
    try {
      await adminApi.setActive(token, u.id, !u.isActive)
      setSuccess(u.isActive ? t('users.deactivated') : t('users.activated'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.updateFailed'))
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('users.title')}</h2>
      <p className="subtitle">{t('users.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
        <button type="button" className="admin-btn primary" onClick={openCreate}>
          {t('users.createUser')}
        </button>
        <button type="button" className="admin-btn" onClick={() => void load()}>
          {t('common.refresh')}
        </button>
      </div>

      <div className="admin-table-wrap">
        {loading ? (
          <p style={{ padding: 16 }}>{t('common.loading')}</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t('common.user')}</th>
                <th>{t('common.email')}</th>
                <th>{t('common.roles')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="user-cell">
                      <LazyAvatar
                        email={u.email}
                        fullName={u.fullName}
                        avatarUrl={u.avatarUrl}
                        size={36}
                      />
                      <span className="user-cell-name">{u.fullName || t('common.emDash')}</span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    {u.roles.map((r) => (
                      <span key={r} className="badge">
                        {r}
                      </span>
                    ))}
                  </td>
                  <td>
                    <span className={`badge ${u.isActive ? 'ok' : 'off'}`}>
                      {u.isActive ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="admin-btn" onClick={() => openEdit(u)}>
                        {t('common.edit')}
                      </button>
                      <button type="button" className="admin-btn" onClick={() => openReset(u)}>
                        {t('users.resetPw')}
                      </button>
                      <button type="button" className="admin-btn" onClick={() => void toggleActive(u)}>
                        {u.isActive ? t('users.deactivate') : t('users.activate')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(modal === 'create' || modal === 'edit') && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <h3>{modal === 'create' ? t('users.createTitle') : t('users.editTitle')}</h3>
            <form className="admin-form" onSubmit={onSubmit}>
              {error && <div className="admin-msg error">{error}</div>}
              <label>
                {t('common.fullName')}
                <input
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </label>
              <label>
                {t('common.email')}
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              {modal === 'create' && (
                <label>
                  {t('common.password')}
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </label>
              )}
              {modal === 'edit' && (
                <label className="role-checks">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  {t('common.active')}
                </label>
              )}
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{t('common.roles')}</div>
                <div className="role-checks">
                  {roles.map((r) => (
                    <label key={r.id}>
                      <input
                        type="checkbox"
                        checked={form.roles.includes(r.name)}
                        onChange={() => toggleRole(r.name)}
                      />
                      {r.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="modal-actions">
                <button type="submit" className="admin-btn primary" disabled={saving}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
                <button type="button" className="admin-btn" onClick={() => setModal(null)}>
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === 'reset' && editing && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <h3>{t('users.resetTitle', { email: editing.email })}</h3>
            <form className="admin-form" onSubmit={onReset}>
              {error && <div className="admin-msg error">{error}</div>}
              <label>
                {t('users.newPassword')}
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                />
              </label>
              <div className="modal-actions">
                <button type="submit" className="admin-btn primary" disabled={saving}>
                  {saving ? t('common.saving') : t('users.reset')}
                </button>
                <button type="button" className="admin-btn" onClick={() => setModal(null)}>
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

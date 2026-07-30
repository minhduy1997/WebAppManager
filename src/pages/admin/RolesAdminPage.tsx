import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { adminApi, type RoleDto, type UserDto } from '../../api/admin'
import './admin.css'

export function RolesAdminPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [roles, setRoles] = useState<RoleDto[]>([])
  const [users, setUsers] = useState<UserDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [newRole, setNewRole] = useState('')
  const [editingRole, setEditingRole] = useState<RoleDto | null>(null)
  const [editName, setEditName] = useState('')
  const [assignUserId, setAssignUserId] = useState('')
  const [assignRoles, setAssignRoles] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [r, u] = await Promise.all([adminApi.getRoles(token), adminApi.getUsers(token)])
      setRoles(r)
      setUsers(u)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [token, t])

  useEffect(() => {
    void load()
  }, [load])

  async function onCreateRole(e: FormEvent) {
    e.preventDefault()
    if (!newRole.trim()) return
    setSaving(true)
    setError('')
    try {
      await adminApi.createRole(token, newRole.trim())
      setNewRole('')
      setSuccess(t('roles.created'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.createFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onUpdateRole(e: FormEvent) {
    e.preventDefault()
    if (!editingRole) return
    setSaving(true)
    setError('')
    try {
      await adminApi.updateRole(token, editingRole.id, editName.trim())
      setEditingRole(null)
      setSuccess(t('roles.updated'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.updateFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onDeleteRole(role: RoleDto) {
    if (!confirm(t('roles.confirmDelete', { name: role.name }))) return
    try {
      await adminApi.deleteRole(token, role.id)
      setSuccess(t('roles.deleted'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  function startAssign(u: UserDto) {
    setAssignUserId(u.id)
    setAssignRoles([...u.roles])
    setError('')
    setSuccess('')
  }

  function toggleAssignRole(name: string) {
    setAssignRoles((prev) =>
      prev.includes(name) ? prev.filter((r) => r !== name) : [...prev, name],
    )
  }

  async function saveAssign() {
    if (!assignUserId) return
    setSaving(true)
    setError('')
    try {
      await adminApi.setUserRoles(token, assignUserId, assignRoles)
      setAssignUserId('')
      setSuccess(t('roles.userRolesUpdated'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('roles.assignFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('roles.title')}</h2>
      <p className="subtitle">{t('roles.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <form className="admin-toolbar" onSubmit={onCreateRole}>
        <input
          placeholder={t('roles.newRolePlaceholder')}
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          style={{
            padding: '8px 10px',
            borderRadius: 6,
            border: '1px solid var(--border-btn)',
            background: 'var(--input-bg)',
            color: 'var(--text)',
          }}
        />
        <button type="submit" className="admin-btn primary" disabled={saving}>
          {t('roles.createRole')}
        </button>
        <button type="button" className="admin-btn" onClick={() => void load()}>
          {t('common.refresh')}
        </button>
      </form>

      <div className="admin-table-wrap" style={{ marginBottom: 20 }}>
        {loading ? (
          <p style={{ padding: 16 }}>{t('common.loading')}</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t('roles.role')}</th>
                <th>{t('roles.usersCount')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.id}>
                  <td>
                    {editingRole?.id === r.id ? (
                      <form onSubmit={onUpdateRole} style={{ display: 'flex', gap: 8 }}>
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          style={{ padding: 6 }}
                        />
                        <button type="submit" className="admin-btn primary" disabled={saving}>
                          {t('common.save')}
                        </button>
                        <button type="button" className="admin-btn" onClick={() => setEditingRole(null)}>
                          {t('common.cancel')}
                        </button>
                      </form>
                    ) : (
                      r.name
                    )}
                  </td>
                  <td>{r.userCount}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="admin-btn"
                        onClick={() => {
                          setEditingRole(r)
                          setEditName(r.name)
                        }}
                      >
                        {t('roles.rename')}
                      </button>
                      <button
                        type="button"
                        className="admin-btn danger"
                        onClick={() => void onDeleteRole(r)}
                        disabled={r.name === 'Admin' || r.name === 'Staff' || r.name === 'Customer'}
                      >
                        {t('common.delete')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h3 style={{ margin: '0 0 10px' }}>{t('roles.assignSection')}</h3>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t('common.user')}</th>
              <th>{t('roles.currentRoles')}</th>
              <th>{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <div>{u.fullName || t('common.emDash')}</div>
                  <div style={{ color: 'var(--admin-subtitle)', fontSize: 12 }}>{u.email}</div>
                </td>
                <td>
                  {assignUserId === u.id ? (
                    <div className="role-checks">
                      {roles.map((r) => (
                        <label key={r.id}>
                          <input
                            type="checkbox"
                            checked={assignRoles.includes(r.name)}
                            onChange={() => toggleAssignRole(r.name)}
                          />
                          {r.name}
                        </label>
                      ))}
                    </div>
                  ) : (
                    u.roles.map((r) => (
                      <span key={r} className="badge">
                        {r}
                      </span>
                    ))
                  )}
                </td>
                <td>
                  {assignUserId === u.id ? (
                    <div className="row-actions">
                      <button
                        type="button"
                        className="admin-btn primary"
                        disabled={saving}
                        onClick={() => void saveAssign()}
                      >
                        {t('common.save')}
                      </button>
                      <button type="button" className="admin-btn" onClick={() => setAssignUserId('')}>
                        {t('common.cancel')}
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="admin-btn" onClick={() => startAssign(u)}>
                      {t('roles.assignRoles')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import {
  adminApi,
  type PageDto,
  type RolePagePermissionDto,
  type UserDto,
} from '../../api/admin'
import './admin.css'

export function PermissionsAdminPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [pages, setPages] = useState<PageDto[]>([])
  const [matrix, setMatrix] = useState<RolePagePermissionDto[]>([])
  const [users, setUsers] = useState<UserDto[]>([])
  const [selectedUserId, setSelectedUserId] = useState('')
  const [userPages, setUserPages] = useState<PageDto[]>([])
  const [draft, setDraft] = useState<Record<string, number[]>>({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, m, u] = await Promise.all([
        adminApi.getPages(token),
        adminApi.getRolePages(token),
        adminApi.getUsers(token),
      ])
      setPages(p)
      setMatrix(m)
      setUsers(u)
      const next: Record<string, number[]> = {}
      m.forEach((row) => {
        next[row.roleId] = [...row.pageIds]
      })
      setDraft(next)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [token, t])

  useEffect(() => {
    void load()
  }, [load])

  function togglePage(roleId: string, pageId: number) {
    setDraft((prev) => {
      const current = prev[roleId] ?? []
      const next = current.includes(pageId)
        ? current.filter((id) => id !== pageId)
        : [...current, pageId]
      return { ...prev, [roleId]: next }
    })
  }

  async function saveRole(roleId: string) {
    setSavingRoleId(roleId)
    setError('')
    try {
      await adminApi.setRolePages(token, roleId, draft[roleId] ?? [])
      setSuccess(t('permissions.saved'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSavingRoleId(null)
    }
  }

  async function loadUserPages(userId: string) {
    setSelectedUserId(userId)
    if (!userId) {
      setUserPages([])
      return
    }
    try {
      setUserPages(await adminApi.getUserPages(token, userId))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('permissions.loadUserFailed'))
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('permissions.title')}</h2>
      <p className="subtitle">{t('permissions.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      {loading ? (
        <p>{t('common.loading')}</p>
      ) : (
        <div className="perm-grid">
          {matrix.map((row) => (
            <div key={row.roleId} className="perm-card">
              <h4>{t('permissions.roleLabel', { name: row.roleName })}</h4>
              <div className="perm-pages">
                {pages.map((p) => (
                  <label key={p.id}>
                    <input
                      type="checkbox"
                      checked={(draft[row.roleId] ?? []).includes(p.id)}
                      onChange={() => togglePage(row.roleId, p.id)}
                    />
                    {p.name} <span style={{ color: 'var(--muted-soft)' }}>({p.path})</span>
                  </label>
                ))}
              </div>
              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="admin-btn primary"
                  disabled={savingRoleId === row.roleId}
                  onClick={() => void saveRole(row.roleId)}
                >
                  {savingRoleId === row.roleId ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h3 style={{ margin: '24px 0 10px' }}>{t('permissions.effectiveTitle')}</h3>
      <select
        value={selectedUserId}
        onChange={(e) => void loadUserPages(e.target.value)}
        style={{
          padding: '8px 10px',
          borderRadius: 6,
          border: '1px solid var(--border-btn)',
          marginBottom: 12,
          background: 'var(--input-bg)',
          color: 'var(--text)',
        }}
      >
        <option value="">{t('permissions.selectUser')}</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.fullName ? `${u.fullName} (${u.email})` : u.email}
          </option>
        ))}
      </select>

      {selectedUserId && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t('permissions.page')}</th>
                <th>{t('common.path')}</th>
              </tr>
            </thead>
            <tbody>
              {userPages.length === 0 ? (
                <tr>
                  <td colSpan={2}>{t('permissions.noPages')}</td>
                </tr>
              ) : (
                userPages.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>
                      <code>{p.path}</code>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

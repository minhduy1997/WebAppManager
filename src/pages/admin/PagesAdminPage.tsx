import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { adminApi, type PageDto } from '../../api/admin'
import './admin.css'

const emptyForm = {
  name: '',
  path: '',
  description: '',
  sortOrder: 0,
  isActive: true,
}

export function PagesAdminPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [pages, setPages] = useState<PageDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<PageDto | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setPages(await adminApi.getPages(token))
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
    setModal(true)
    setError('')
  }

  function openEdit(p: PageDto) {
    setEditing(p)
    setForm({
      name: p.name,
      path: p.path,
      description: p.description ?? '',
      sortOrder: p.sortOrder,
      isActive: p.isActive,
    })
    setModal(true)
    setError('')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const body = {
        name: form.name.trim(),
        path: form.path.trim(),
        description: form.description.trim() || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
      }
      if (editing) {
        await adminApi.updatePage(token, editing.id, body)
        setSuccess(t('pages.updated'))
      } else {
        await adminApi.createPage(token, body)
        setSuccess(t('pages.created'))
      }
      setModal(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(p: PageDto) {
    if (!confirm(t('pages.confirmDelete', { name: p.name }))) return
    try {
      await adminApi.deletePage(token, p.id)
      setSuccess(t('pages.deleted'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('pages.title')}</h2>
      <p className="subtitle">{t('pages.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
        <button type="button" className="admin-btn primary" onClick={openCreate}>
          {t('pages.addPage')}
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
                <th>{t('common.name')}</th>
                <th>{t('common.path')}</th>
                <th>{t('pages.sort')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.description')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>
                    <code>{p.path}</code>
                  </td>
                  <td>{p.sortOrder}</td>
                  <td>
                    <span className={`badge ${p.isActive ? 'ok' : 'off'}`}>
                      {p.isActive ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td>{p.description || t('common.emDash')}</td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="admin-btn" onClick={() => openEdit(p)}>
                        {t('common.edit')}
                      </button>
                      <button type="button" className="admin-btn danger" onClick={() => void onDelete(p)}>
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

      {modal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <h3>{editing ? t('pages.editTitle') : t('pages.addTitle')}</h3>
            <form className="admin-form" onSubmit={onSubmit}>
              {error && <div className="admin-msg error">{error}</div>}
              <label>
                {t('common.name')}
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label>
                {t('common.path')}
                <input
                  required
                  placeholder="/example"
                  value={form.path}
                  onChange={(e) => setForm({ ...form, path: e.target.value })}
                />
              </label>
              <label>
                {t('pages.sortOrder')}
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                />
              </label>
              <label>
                {t('common.description')}
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
              <label className="role-checks">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                {t('common.active')}
              </label>
              <div className="modal-actions">
                <button type="submit" className="admin-btn primary" disabled={saving}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
                <button type="button" className="admin-btn" onClick={() => setModal(false)}>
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

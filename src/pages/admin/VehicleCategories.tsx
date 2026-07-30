import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { vehicleApi, type VehicleCategoryDto } from '../../api/admin'
import './admin.css'

const emptyForm = {
  name: '',
  description: '',
  isActive: true,
}

export function VehicleCategories() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [items, setItems] = useState<VehicleCategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<VehicleCategoryDto | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await vehicleApi.getVehicleCategories(token))
      setError('')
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
    setSuccess('')
  }

  function openEdit(item: VehicleCategoryDto) {
    setEditing(item)
    setForm({
      name: item.name,
      description: item.description,
      isActive: item.isActive,
    })
    setModal(true)
    setError('')
    setSuccess('')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        isActive: form.isActive,
      }
      if (editing) {
        await vehicleApi.updateVehicleCategory(token, editing.id, body)
        setSuccess(t('vehicleCategories.updated'))
      } else {
        await vehicleApi.createVehicleCategory(token, body)
        setSuccess(t('vehicleCategories.created'))
      }
      setModal(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(item: VehicleCategoryDto) {
    if (!confirm(t('vehicleCategories.confirmDelete', { name: item.name }))) return
    try {
      await vehicleApi.deleteVehicleCategory(token, item.id)
      setSuccess(t('vehicleCategories.deleted'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('vehicleCategories.title')}</h2>
      <p className="subtitle">{t('vehicleCategories.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
        <button type="button" className="admin-btn primary" onClick={openCreate}>
          {t('vehicleCategories.add')}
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
                <th>{t('common.description')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4}>{t('vehicleCategories.empty')}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.description || t('common.emDash')}</td>
                    <td>
                      <span className={`badge ${item.isActive ? 'ok' : 'off'}`}>
                        {item.isActive ? t('common.active') : t('common.inactive')}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="admin-btn" onClick={() => openEdit(item)}>
                          {t('common.edit')}
                        </button>
                        <button
                          type="button"
                          className="admin-btn danger"
                          onClick={() => void onDelete(item)}
                        >
                          {t('common.delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <h3>
              {editing ? t('vehicleCategories.editTitle') : t('vehicleCategories.addTitle')}
            </h3>
            <form className="admin-form" onSubmit={onSubmit}>
              {error && <div className="admin-msg error">{error}</div>}
              <label>
                {t('common.name')}
                <input
                  required
                  maxLength={50}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label>
                {t('common.description')}
                <textarea
                  required
                  maxLength={250}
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

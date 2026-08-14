import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { locationApi, type LocationDto, type LocationRequest } from '../../api/admin'
import './admin.css'

const emptyForm: LocationRequest = {
  code: '',
  name: '',
  addressLine: '',
  ward: '',
  province: '',
  phoneNumber: '',
  latitude: null,
  longitude: null,
  note: '',
  isActive: true,
  sortOrder: 0,
}

function optionalNumber(value: string): number | null {
  if (value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export function LocationsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [items, setItems] = useState<LocationDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<LocationDto | null>(null)
  const [form, setForm] = useState<LocationRequest>(emptyForm)
  const [saving, setSaving] = useState(false)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await locationApi.getAll(token))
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

  function openEdit(item: LocationDto) {
    setEditing(item)
    setForm({
      code: item.code,
      name: item.name,
      addressLine: item.addressLine ?? '',
      ward: item.ward ?? '',
      province: item.province ?? '',
      phoneNumber: item.phoneNumber ?? '',
      latitude: item.latitude ?? null,
      longitude: item.longitude ?? null,
      note: item.note ?? '',
      isActive: item.isActive,
      sortOrder: item.sortOrder,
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
      const body: LocationRequest = {
        code: form.code.trim(),
        name: form.name.trim(),
        addressLine: form.addressLine?.trim() || null,
        ward: form.ward?.trim() || null,
        province: form.province?.trim() || null,
        phoneNumber: form.phoneNumber?.trim() || null,
        latitude: form.latitude,
        longitude: form.longitude,
        note: form.note?.trim() || null,
        isActive: form.isActive,
        sortOrder: form.sortOrder,
      }
      if (editing) {
        await locationApi.update(token, editing.id, body)
        setSuccess(t('locations.updated'))
      } else {
        await locationApi.create(token, body)
        setSuccess(t('locations.created'))
      }
      setModal(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(item: LocationDto) {
    if (!confirm(t('locations.confirmDelete', { name: item.name }))) return
    try {
      await locationApi.delete(token, item.id)
      setSuccess(t('locations.deleted'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('locations.title')}</h2>
      <p className="subtitle">{t('locations.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
        <button type="button" className="admin-btn primary" onClick={openCreate}>
          {t('locations.add')}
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
                <th>{t('locations.code')}</th>
                <th>{t('common.name')}</th>
                <th>{t('locations.address')}</th>
                <th>{t('locations.phone')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6}>{t('locations.empty')}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <code>{item.code}</code>
                    </td>
                    <td>{item.name}</td>
                    <td>
                      {[item.addressLine, item.ward, item.province].filter(Boolean).join(', ') ||
                        t('common.emDash')}
                    </td>
                    <td>{item.phoneNumber || t('common.emDash')}</td>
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
          <div className="admin-modal admin-modal-wide">
            <h3>{editing ? t('locations.editTitle') : t('locations.addTitle')}</h3>
            <form className="admin-form" onSubmit={onSubmit}>
              {error && <div className="admin-msg error">{error}</div>}
              <div className="form-grid">
                <label>
                  {t('locations.code')} *
                  <input
                    required
                    maxLength={30}
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                  />
                </label>
                <label>
                  {t('common.name')} *
                  <input
                    required
                    maxLength={150}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>
                <label className="full-span">
                  {t('locations.address')}
                  <input
                    maxLength={300}
                    value={form.addressLine ?? ''}
                    onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                  />
                </label>
                <label>
                  {t('locations.ward')}
                  <input
                    maxLength={100}
                    value={form.ward ?? ''}
                    onChange={(e) => setForm({ ...form, ward: e.target.value })}
                  />
                </label>
                <label>
                  {t('locations.province')}
                  <input
                    maxLength={100}
                    value={form.province ?? ''}
                    onChange={(e) => setForm({ ...form, province: e.target.value })}
                  />
                </label>
                <label>
                  {t('locations.phone')}
                  <input
                    maxLength={20}
                    value={form.phoneNumber ?? ''}
                    onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  />
                </label>
                <label>
                  {t('locations.sortOrder')}
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
                  />
                </label>
                <label>
                  {t('locations.latitude')}
                  <input
                    type="number"
                    step="0.000001"
                    value={form.latitude ?? ''}
                    onChange={(e) => setForm({ ...form, latitude: optionalNumber(e.target.value) })}
                  />
                </label>
                <label>
                  {t('locations.longitude')}
                  <input
                    type="number"
                    step="0.000001"
                    value={form.longitude ?? ''}
                    onChange={(e) => setForm({ ...form, longitude: optionalNumber(e.target.value) })}
                  />
                </label>
                <label className="full-span">
                  {t('locations.note')}
                  <textarea
                    maxLength={500}
                    value={form.note ?? ''}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
                </label>
              </div>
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

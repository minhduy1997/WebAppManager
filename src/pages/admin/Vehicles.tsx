import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { resolveFileUrl } from '../../api/auth'
import {
  fleetVehicleApi,
  type VehicleDto,
  type VehicleImageDto,
  type VehicleLookupsDto,
  type VehicleRequest,
} from '../../api/admin'
import './admin.css'

const emptyForm: VehicleRequest = {
  vehicleModelId: '',
  licensePlate: '',
  vinNumber: '',
  engineNumber: '',
  color: '',
  manufactureYear: undefined,
  registrationDate: null,
  currentOdometer: 0,
  fuelLevel: undefined,
  locationId: null,
  status: 'AVAILABLE',
  registrationExpiredAt: null,
  insuranceExpiredAt: null,
  maintenanceDueAt: null,
  maintenanceDueOdometer: undefined,
  purchaseDate: null,
  purchasePrice: undefined,
  rentalDailyPriceOverride: undefined,
  note: '',
  isActive: true,
}

type PendingImage = {
  id: string
  file: File
  previewUrl: string
}

function optionalNumber(value: string): number | null {
  if (value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function optionalDate(value: string): string | null {
  return value.trim() === '' ? null : value
}

function primaryImageUrl(item: VehicleDto): string | null {
  const images = item.images ?? []
  const primary = images.find((img) => img.isPrimary) ?? images[0]
  return resolveFileUrl(primary?.url)
}

export function Vehicles() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [items, setItems] = useState<VehicleDto[]>([])
  const [lookups, setLookups] = useState<VehicleLookupsDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<VehicleDto | null>(null)
  const [form, setForm] = useState<VehicleRequest>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [existingImages, setExistingImages] = useState<VehicleImageDto[]>([])
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([])
  const [galleryVehicle, setGalleryVehicle] = useState<VehicleDto | null>(null)
  const [galleryIndex, setGalleryIndex] = useState(0)

  const token = user!.token

  const clearPendingImages = useCallback((list: PendingImage[]) => {
    for (const img of list) URL.revokeObjectURL(img.previewUrl)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, lookupData] = await Promise.all([
        fleetVehicleApi.getAll(token),
        fleetVehicleApi.getLookups(token),
      ])
      setItems(list)
      setLookups(lookupData)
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

  function resetImageState(nextExisting: VehicleImageDto[] = []) {
    setPendingImages((prev) => {
      clearPendingImages(prev)
      return []
    })
    setExistingImages(nextExisting)
  }

  function closeModal() {
    setModal(false)
    resetImageState()
  }

  function openCreate() {
    setEditing(null)
    setForm({
      ...emptyForm,
      vehicleModelId: lookups?.models[0]?.id ?? '',
      status: lookups?.statuses[0] ?? 'AVAILABLE',
    })
    resetImageState()
    setModal(true)
    setError('')
    setSuccess('')
  }

  function openEdit(item: VehicleDto) {
    setEditing(item)
    setForm({
      vehicleModelId: item.vehicleModelId,
      licensePlate: item.licensePlate,
      vinNumber: item.vinNumber ?? '',
      engineNumber: item.engineNumber ?? '',
      color: item.color ?? '',
      manufactureYear: item.manufactureYear ?? null,
      registrationDate: item.registrationDate ?? null,
      currentOdometer: item.currentOdometer,
      fuelLevel: item.fuelLevel ?? null,
      locationId: item.locationId ?? null,
      status: item.status,
      registrationExpiredAt: item.registrationExpiredAt ?? null,
      insuranceExpiredAt: item.insuranceExpiredAt ?? null,
      maintenanceDueAt: item.maintenanceDueAt ?? null,
      maintenanceDueOdometer: item.maintenanceDueOdometer ?? null,
      purchaseDate: item.purchaseDate ?? null,
      purchasePrice: item.purchasePrice ?? null,
      rentalDailyPriceOverride: item.rentalDailyPriceOverride ?? null,
      note: item.note ?? '',
      isActive: item.isActive,
    })
    resetImageState([...(item.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder))
    setModal(true)
    setError('')
    setSuccess('')
  }

  function onPickFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    const next: PendingImage[] = []
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) continue
      next.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }
    setPendingImages((prev) => [...prev, ...next])
  }

  function removePending(id: string) {
    setPendingImages((prev) => {
      const target = prev.find((x) => x.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((x) => x.id !== id)
    })
  }

  async function removeExistingImage(image: VehicleImageDto) {
    if (!editing) return
    if (!confirm(t('vehicles.confirmDeleteImage'))) return
    try {
      await fleetVehicleApi.deleteImage(token, editing.id, image.id)
      setExistingImages((prev) => prev.filter((x) => x.id !== image.id))
      setSuccess(t('vehicles.imageDeleted'))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.vehicleModelId) {
      setError(t('vehicles.modelRequired'))
      return
    }
    setSaving(true)
    setError('')
    try {
      const body: VehicleRequest = {
        ...form,
        licensePlate: form.licensePlate.trim(),
        vinNumber: form.vinNumber?.trim() || null,
        engineNumber: form.engineNumber?.trim() || null,
        color: form.color?.trim() || null,
        note: form.note?.trim() || null,
        locationId: form.locationId || null,
        registrationDate: form.registrationDate || null,
        registrationExpiredAt: form.registrationExpiredAt || null,
        insuranceExpiredAt: form.insuranceExpiredAt || null,
        maintenanceDueAt: form.maintenanceDueAt || null,
        purchaseDate: form.purchaseDate || null,
      }

      let vehicleId = editing?.id
      if (editing) {
        await fleetVehicleApi.update(token, editing.id, body)
        setSuccess(t('vehicles.updated'))
      } else {
        const created = await fleetVehicleApi.create(token, body)
        vehicleId = created.id
        setSuccess(t('vehicles.created'))
      }

      if (vehicleId && pendingImages.length > 0) {
        await fleetVehicleApi.uploadImages(
          token,
          vehicleId,
          pendingImages.map((x) => x.file),
        )
        setSuccess(t('vehicles.savedWithImages'))
      }

      closeModal()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(item: VehicleDto) {
    if (!confirm(t('vehicles.confirmDelete', { name: item.licensePlate }))) return
    try {
      await fleetVehicleApi.delete(token, item.id)
      setSuccess(t('vehicles.deleted'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  function statusLabel(status: string) {
    const key = `vehicles.status.${status}`
    const translated = t(key)
    return translated === key ? status : translated
  }

  function openGallery(item: VehicleDto) {
    const images = [...(item.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
    if (images.length === 0) return
    const primaryIdx = images.findIndex((img) => img.isPrimary)
    setGalleryVehicle({ ...item, images })
    setGalleryIndex(primaryIdx >= 0 ? primaryIdx : 0)
  }

  function closeGallery() {
    setGalleryVehicle(null)
    setGalleryIndex(0)
  }

  const galleryImages = galleryVehicle?.images ?? []
  const galleryCurrent = galleryImages[galleryIndex]
  const galleryCurrentSrc = resolveFileUrl(galleryCurrent?.url)

  return (
    <div className="admin-page">
      <h2>{t('vehicles.title')}</h2>
      <p className="subtitle">{t('vehicles.subtitle')}</p>

      {error && !modal && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
        <button type="button" className="admin-btn primary" onClick={openCreate}>
          {t('vehicles.add')}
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
                <th>{t('vehicles.images')}</th>
                <th>{t('vehicles.code')}</th>
                <th>{t('vehicles.licensePlate')}</th>
                <th>{t('vehicles.model')}</th>
                <th>{t('vehicles.color')}</th>
                <th>{t('vehicles.location')}</th>
                <th>{t('vehicles.odometer')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9}>{t('vehicles.empty')}</td>
                </tr>
              ) : (
                items.map((item) => {
                  const thumb = primaryImageUrl(item)
                  const imageCount = item.images?.length ?? 0
                  return (
                    <tr key={item.id}>
                      <td>
                        {thumb ? (
                          <button
                            type="button"
                            className="vehicle-thumb-btn"
                            onClick={() => openGallery(item)}
                            title={t('vehicles.viewImages')}
                          >
                            <img className="vehicle-thumb" src={thumb} alt={item.licensePlate} />
                            {imageCount > 1 && (
                              <span className="vehicle-thumb-count">{imageCount}</span>
                            )}
                          </button>
                        ) : (
                          <span className="vehicle-thumb placeholder">{t('common.emDash')}</span>
                        )}
                      </td>
                      <td>
                        <code>{item.code}</code>
                      </td>
                      <td>{item.licensePlate}</td>
                      <td>
                        {item.vehicleModelName}
                        <div className="muted">
                          <code>{item.vehicleModelCode}</code>
                        </div>
                      </td>
                      <td>{item.color || t('common.emDash')}</td>
                      <td>{item.locationName || t('common.emDash')}</td>
                      <td>{item.currentOdometer.toLocaleString()}</td>
                      <td>
                        <span className={`badge ${item.isActive ? 'ok' : 'off'}`}>
                          {statusLabel(item.status)}
                        </span>
                        {!item.isActive && (
                          <span className="badge off">{t('common.inactive')}</span>
                        )}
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
                  )
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal admin-modal-wide">
            <h3>{editing ? t('vehicles.editTitle') : t('vehicles.addTitle')}</h3>
            <form className="admin-form" onSubmit={onSubmit}>
              {error && <div className="admin-msg error">{error}</div>}

              {editing && (
                <label className="full-span">
                  {t('vehicles.code')}
                  <input value={editing.code} readOnly disabled />
                  <span className="field-hint">{t('vehicles.codeHintEdit')}</span>
                </label>
              )}
              {!editing && (
                <p className="field-hint full-span">{t('vehicles.codeHintCreate')}</p>
              )}

              <div className="form-grid">
                <label>
                  {t('vehicles.model')} *
                  <select
                    required
                    value={form.vehicleModelId}
                    onChange={(e) => setForm({ ...form, vehicleModelId: e.target.value })}
                  >
                    <option value="">{t('vehicles.selectModel')}</option>
                    {(lookups?.models ?? []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('vehicles.licensePlate')} *
                  <input
                    required
                    maxLength={20}
                    value={form.licensePlate}
                    onChange={(e) => setForm({ ...form, licensePlate: e.target.value })}
                  />
                </label>
                <label>
                  {t('common.status')} *
                  <select
                    required
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    {(lookups?.statuses ?? []).map((s) => (
                      <option key={s} value={s}>
                        {statusLabel(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('vehicles.location')}
                  <select
                    value={form.locationId ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, locationId: e.target.value || null })
                    }
                  >
                    <option value="">{t('locations.selectLocation')}</option>
                    {(lookups?.locations ?? []).map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('vehicles.odometer')} *
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.1"
                    value={form.currentOdometer}
                    onChange={(e) => setForm({ ...form, currentOdometer: Number(e.target.value) })}
                  />
                </label>
                <label>
                  {t('vehicles.color')}
                  <input
                    maxLength={50}
                    value={form.color ?? ''}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                  />
                </label>
                <label>
                  {t('vehicles.year')}
                  <input
                    type="number"
                    min={1990}
                    max={2100}
                    value={form.manufactureYear ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, manufactureYear: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.vin')}
                  <input
                    maxLength={50}
                    value={form.vinNumber ?? ''}
                    onChange={(e) => setForm({ ...form, vinNumber: e.target.value })}
                  />
                </label>
                <label>
                  {t('vehicles.engineNumber')}
                  <input
                    maxLength={50}
                    value={form.engineNumber ?? ''}
                    onChange={(e) => setForm({ ...form, engineNumber: e.target.value })}
                  />
                </label>
                <label>
                  {t('vehicles.fuelLevel')}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.fuelLevel ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, fuelLevel: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.registrationDate')}
                  <input
                    type="date"
                    value={form.registrationDate ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, registrationDate: optionalDate(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.registrationExpired')}
                  <input
                    type="date"
                    value={form.registrationExpiredAt ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        registrationExpiredAt: optionalDate(e.target.value),
                      })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.insuranceExpired')}
                  <input
                    type="date"
                    value={form.insuranceExpiredAt ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, insuranceExpiredAt: optionalDate(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.maintenanceDue')}
                  <input
                    type="date"
                    value={form.maintenanceDueAt ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, maintenanceDueAt: optionalDate(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.maintenanceOdometer')}
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={form.maintenanceDueOdometer ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        maintenanceDueOdometer: optionalNumber(e.target.value),
                      })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.purchaseDate')}
                  <input
                    type="date"
                    value={form.purchaseDate ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, purchaseDate: optionalDate(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.purchasePrice')}
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={form.purchasePrice ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, purchasePrice: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicles.priceOverride')}
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={form.rentalDailyPriceOverride ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        rentalDailyPriceOverride: optionalNumber(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="full-span">
                  {t('vehicles.note')}
                  <textarea
                    maxLength={1000}
                    value={form.note ?? ''}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
                </label>
              </div>

              <div className="vehicle-images-section">
                <div className="vehicle-images-header">
                  <strong>{t('vehicles.images')}</strong>
                  <span className="field-hint">{t('vehicles.imagesHint')}</span>
                </div>

                <label className="vehicle-upload-btn">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    multiple
                    onChange={(e) => {
                      onPickFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />
                  {t('vehicles.addImages')}
                </label>

                {(existingImages.length > 0 || pendingImages.length > 0) && (
                  <div className="vehicle-image-grid">
                    {existingImages.map((img) => {
                      const src = resolveFileUrl(img.url)
                      return (
                        <div key={img.id} className="vehicle-image-card">
                          {src && <img src={src} alt={img.originalFileName ?? img.id} />}
                          {img.isPrimary && (
                            <span className="image-badge">{t('vehicles.primaryImage')}</span>
                          )}
                          <button
                            type="button"
                            className="image-remove"
                            onClick={() => void removeExistingImage(img)}
                          >
                            ×
                          </button>
                        </div>
                      )
                    })}
                    {pendingImages.map((img) => (
                      <div key={img.id} className="vehicle-image-card pending">
                        <img src={img.previewUrl} alt={img.file.name} />
                        <span className="image-badge">{t('vehicles.pendingImage')}</span>
                        <button
                          type="button"
                          className="image-remove"
                          onClick={() => removePending(img.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="checkbox-row">
                <label className="role-checks">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  {t('common.active')}
                </label>
              </div>

              <div className="modal-actions">
                <button type="submit" className="admin-btn primary" disabled={saving}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
                <button type="button" className="admin-btn" onClick={closeModal}>
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {galleryVehicle && galleryCurrentSrc && (
        <div
          className="admin-modal-backdrop gallery-backdrop"
          onClick={closeGallery}
          role="presentation"
        >
          <div
            className="gallery-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={t('vehicles.galleryTitle')}
          >
            <div className="gallery-header">
              <div>
                <strong>{t('vehicles.galleryTitle')}</strong>
                <span className="muted">
                  {galleryVehicle.licensePlate} · {galleryVehicle.code} ·{' '}
                  {galleryIndex + 1}/{galleryImages.length}
                </span>
              </div>
              <button type="button" className="admin-btn" onClick={closeGallery}>
                {t('common.cancel')}
              </button>
            </div>

            <div className="gallery-stage">
              {galleryImages.length > 1 && (
                <button
                  type="button"
                  className="gallery-nav prev"
                  onClick={() =>
                    setGalleryIndex((i) => (i === 0 ? galleryImages.length - 1 : i - 1))
                  }
                  aria-label={t('vehicles.prevImage')}
                >
                  ‹
                </button>
              )}
              <img
                className="gallery-main"
                src={galleryCurrentSrc}
                alt={galleryCurrent?.originalFileName ?? galleryVehicle.licensePlate}
              />
              {galleryImages.length > 1 && (
                <button
                  type="button"
                  className="gallery-nav next"
                  onClick={() =>
                    setGalleryIndex((i) => (i === galleryImages.length - 1 ? 0 : i + 1))
                  }
                  aria-label={t('vehicles.nextImage')}
                >
                  ›
                </button>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="gallery-thumbs">
                {galleryImages.map((img, idx) => {
                  const src = resolveFileUrl(img.url)
                  if (!src) return null
                  return (
                    <button
                      key={img.id}
                      type="button"
                      className={`gallery-thumb ${idx === galleryIndex ? 'active' : ''}`}
                      onClick={() => setGalleryIndex(idx)}
                    >
                      <img src={src} alt={img.originalFileName ?? img.id} />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

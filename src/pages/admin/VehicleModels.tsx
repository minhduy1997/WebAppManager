import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import {
  vehicleModelApi,
  type VehicleModelDto,
  type VehicleModelLookupsDto,
  type VehicleModelRequest,
} from '../../api/admin'
import './admin.css'

const emptyForm: VehicleModelRequest = {
  code: '',
  brand: '',
  modelName: '',
  variantName: '',
  manufactureYear: new Date().getFullYear(),
  categoryId: 0,
  seatCount: 5,
  doorCount: 4,
  transmissionType: 'AT',
  fuelType: 'RONE10',
  engineCapacity: undefined,
  drivetrain: 'FWD',
  luggageCapacity: undefined,
  fuelConsumption: undefined,
  baseDailyPrice: 0,
  weekendDailyPrice: undefined,
  holidayDailyPrice: undefined,
  depositAmount: 0,
  includedKmPerDay: undefined,
  extraKmPrice: undefined,
  lateHourPrice: undefined,
  thumbnailUrl: '',
  description: '',
  isPublished: true,
  isActive: true,
  sortOrder: 10,
}

function optionalNumber(value: string): number | null {
  if (value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export function VehicleModels() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [items, setItems] = useState<VehicleModelDto[]>([])
  const [lookups, setLookups] = useState<VehicleModelLookupsDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<VehicleModelDto | null>(null)
  const [form, setForm] = useState<VehicleModelRequest>(emptyForm)
  const [saving, setSaving] = useState(false)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, lookupData] = await Promise.all([
        vehicleModelApi.getAll(token),
        vehicleModelApi.getLookups(token),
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

  function openCreate() {
    setEditing(null)
    setForm({
      ...emptyForm,
      categoryId: lookups?.categories[0]?.id ?? 0,
      transmissionType: lookups?.transmissionTypes[0] ?? 'AT',
      fuelType: lookups?.fuelTypes[0] ?? 'RONE10',
      drivetrain: lookups?.drivetrains[0] ?? 'FWD',
    })
    setModal(true)
    setError('')
    setSuccess('')
  }

  function openEdit(item: VehicleModelDto) {
    setEditing(item)
    setForm({
      code: item.code,
      brand: item.brand,
      modelName: item.modelName,
      variantName: item.variantName ?? '',
      manufactureYear: item.manufactureYear,
      categoryId: item.categoryId,
      seatCount: item.seatCount,
      doorCount: item.doorCount ?? null,
      transmissionType: item.transmissionType,
      fuelType: item.fuelType,
      engineCapacity: item.engineCapacity ?? null,
      drivetrain: item.drivetrain ?? '',
      luggageCapacity: item.luggageCapacity ?? null,
      fuelConsumption: item.fuelConsumption ?? null,
      baseDailyPrice: item.baseDailyPrice,
      weekendDailyPrice: item.weekendDailyPrice ?? null,
      holidayDailyPrice: item.holidayDailyPrice ?? null,
      depositAmount: item.depositAmount,
      includedKmPerDay: item.includedKmPerDay ?? null,
      extraKmPrice: item.extraKmPrice ?? null,
      lateHourPrice: item.lateHourPrice ?? null,
      thumbnailUrl: item.thumbnailUrl ?? '',
      description: item.description ?? '',
      isPublished: item.isPublished,
      isActive: item.isActive,
      sortOrder: item.sortOrder,
    })
    setModal(true)
    setError('')
    setSuccess('')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.categoryId) {
      setError(t('vehicleModels.categoryRequired'))
      return
    }
    setSaving(true)
    setError('')
    try {
      const body: VehicleModelRequest = {
        ...form,
        code: form.code.trim(),
        brand: form.brand.trim(),
        modelName: form.modelName.trim(),
        variantName: form.variantName?.trim() || null,
        drivetrain: form.drivetrain?.trim() || null,
        thumbnailUrl: form.thumbnailUrl?.trim() || null,
        description: form.description?.trim() || null,
      }
      if (editing) {
        await vehicleModelApi.update(token, editing.id, body)
        setSuccess(t('vehicleModels.updated'))
      } else {
        await vehicleModelApi.create(token, body)
        setSuccess(t('vehicleModels.created'))
      }
      setModal(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(item: VehicleModelDto) {
    if (!confirm(t('vehicleModels.confirmDelete', { name: `${item.brand} ${item.modelName}` }))) return
    try {
      await vehicleModelApi.delete(token, item.id)
      setSuccess(t('vehicleModels.deleted'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('vehicleModels.title')}</h2>
      <p className="subtitle">{t('vehicleModels.subtitle')}</p>

      {error && !modal && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
        <button type="button" className="admin-btn primary" onClick={openCreate}>
          {t('vehicleModels.add')}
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
                <th>{t('vehicleModels.code')}</th>
                <th>{t('vehicleModels.brand')}</th>
                <th>{t('vehicleModels.modelName')}</th>
                <th>{t('vehicleModels.category')}</th>
                <th>{t('vehicleModels.year')}</th>
                <th>{t('vehicleModels.basePrice')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8}>{t('vehicleModels.empty')}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <code>{item.code}</code>
                    </td>
                    <td>{item.brand}</td>
                    <td>
                      {item.modelName}
                      {item.variantName ? ` (${item.variantName})` : ''}
                    </td>
                    <td>{item.categoryName}</td>
                    <td>{item.manufactureYear}</td>
                    <td>{item.baseDailyPrice.toLocaleString()}</td>
                    <td>
                      <span className={`badge ${item.isActive ? 'ok' : 'off'}`}>
                        {item.isActive ? t('common.active') : t('common.inactive')}
                      </span>
                      {item.isPublished && (
                        <span className="badge ok">{t('vehicleModels.published')}</span>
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
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal admin-modal-wide">
            <h3>{editing ? t('vehicleModels.editTitle') : t('vehicleModels.addTitle')}</h3>
            <form className="admin-form" onSubmit={onSubmit}>
              {error && <div className="admin-msg error">{error}</div>}

              <div className="form-grid">
                <label>
                  {t('vehicleModels.code')} *
                  <input
                    required
                    maxLength={50}
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                  />
                </label>
                <label>
                  {t('vehicleModels.brand')} *
                  <input
                    required
                    maxLength={100}
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  />
                </label>
                <label>
                  {t('vehicleModels.modelName')} *
                  <input
                    required
                    maxLength={100}
                    value={form.modelName}
                    onChange={(e) => setForm({ ...form, modelName: e.target.value })}
                  />
                </label>
                <label>
                  {t('vehicleModels.variantName')}
                  <input
                    maxLength={100}
                    value={form.variantName ?? ''}
                    onChange={(e) => setForm({ ...form, variantName: e.target.value })}
                  />
                </label>
                <label>
                  {t('vehicleModels.year')} *
                  <input
                    type="number"
                    required
                    min={1990}
                    max={2100}
                    value={form.manufactureYear}
                    onChange={(e) => setForm({ ...form, manufactureYear: Number(e.target.value) })}
                  />
                </label>
                <label>
                  {t('vehicleModels.category')} *
                  <select
                    required
                    value={form.categoryId || ''}
                    onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
                  >
                    <option value="">{t('vehicleModels.selectCategory')}</option>
                    {(lookups?.categories ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('vehicleModels.seatCount')} *
                  <input
                    type="number"
                    required
                    min={1}
                    max={50}
                    value={form.seatCount}
                    onChange={(e) => setForm({ ...form, seatCount: Number(e.target.value) })}
                  />
                </label>
                <label>
                  {t('vehicleModels.doorCount')}
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={form.doorCount ?? ''}
                    onChange={(e) => setForm({ ...form, doorCount: optionalNumber(e.target.value) })}
                  />
                </label>
                <label>
                  {t('vehicleModels.transmission')} *
                  <select
                    required
                    value={form.transmissionType}
                    onChange={(e) => setForm({ ...form, transmissionType: e.target.value })}
                  >
                    {(lookups?.transmissionTypes ?? ['MT', 'AT']).map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('vehicleModels.fuelType')} *
                  <select
                    required
                    value={form.fuelType}
                    onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                  >
                    {(lookups?.fuelTypes ?? ['RONE10', 'DIESEL', 'ELECTRIC']).map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('vehicleModels.engineCapacity')}
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={form.engineCapacity ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, engineCapacity: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.drivetrain')}
                  <select
                    value={form.drivetrain ?? ''}
                    onChange={(e) => setForm({ ...form, drivetrain: e.target.value })}
                  >
                    <option value="">{t('common.emDash')}</option>
                    {(lookups?.drivetrains ?? ['FWD', 'RWD', 'AWD', '4WD']).map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('vehicleModels.luggageCapacity')}
                  <input
                    type="number"
                    min={0}
                    value={form.luggageCapacity ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, luggageCapacity: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.fuelConsumption')}
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={form.fuelConsumption ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, fuelConsumption: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.basePrice')} *
                  <input
                    type="number"
                    required
                    min={0}
                    step="1000"
                    value={form.baseDailyPrice}
                    onChange={(e) => setForm({ ...form, baseDailyPrice: Number(e.target.value) })}
                  />
                </label>
                <label>
                  {t('vehicleModels.weekendPrice')}
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={form.weekendDailyPrice ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, weekendDailyPrice: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.holidayPrice')}
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={form.holidayDailyPrice ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, holidayDailyPrice: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.deposit')} *
                  <input
                    type="number"
                    required
                    min={0}
                    step="1000"
                    value={form.depositAmount}
                    onChange={(e) => setForm({ ...form, depositAmount: Number(e.target.value) })}
                  />
                </label>
                <label>
                  {t('vehicleModels.includedKm')}
                  <input
                    type="number"
                    min={0}
                    value={form.includedKmPerDay ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, includedKmPerDay: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.extraKmPrice')}
                  <input
                    type="number"
                    min={0}
                    step="100"
                    value={form.extraKmPrice ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, extraKmPrice: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.lateHourPrice')}
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={form.lateHourPrice ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, lateHourPrice: optionalNumber(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t('vehicleModels.sortOrder')}
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                  />
                </label>
                <label className="full-span">
                  {t('vehicleModels.thumbnailUrl')}
                  <input
                    maxLength={500}
                    value={form.thumbnailUrl ?? ''}
                    onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                  />
                </label>
                <label className="full-span">
                  {t('common.description')}
                  <textarea
                    value={form.description ?? ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </label>
              </div>

              <div className="checkbox-row">
                <label className="role-checks">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  {t('vehicleModels.published')}
                </label>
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

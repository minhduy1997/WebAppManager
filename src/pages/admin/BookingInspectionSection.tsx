import { useCallback, useEffect, useRef, useState } from 'react'
import {
  bookingManagerApi,
  type BookingDto,
  type BookingInspectionDto,
} from '../../api/admin'
import { resolveFileUrl } from '../../api/auth'

type Props = {
  token: string
  booking: BookingDto
  onChanged: () => void
  onMessage?: (type: 'success' | 'error', text: string) => void
}

function statusBadgeClass(status: string) {
  if (status === 'CONFIRMED') return 'inspection-card__badge inspection-card__badge--confirmed'
  if (status === 'SUBMITTED') return 'inspection-card__badge inspection-card__badge--submitted'
  return 'inspection-card__badge'
}

export function BookingInspectionSection({ token, booking, onChanged, onMessage }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<BookingInspectionDto[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [odometer, setOdometer] = useState('')
  const [fuelLevel, setFuelLevel] = useState('')
  const [hasDamage, setHasDamage] = useState(false)
  const [conditionNote, setConditionNote] = useState('')
  const [staffNote, setStaffNote] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const notify = (type: 'success' | 'error', text: string) => {
    if (type === 'error') setLocalError(text)
    else setLocalError(null)
    onMessage?.(type, text)
  }

  function draftPayload() {
    return {
      odometer: odometer.trim() === '' ? null : Number(odometer),
      fuelLevel: fuelLevel.trim() === '' ? null : Number(fuelLevel),
      hasDamage,
      conditionNote: conditionNote.trim() || null,
      staffNote: staffNote.trim() || null,
    }
  }

  function loadFormFromItem(item: BookingInspectionDto) {
    setEditingId(item.id)
    setOdometer(item.odometer != null ? String(item.odometer) : '')
    setFuelLevel(item.fuelLevel != null ? String(item.fuelLevel) : '')
    setHasDamage(item.hasDamage)
    setConditionNote(item.conditionNote ?? '')
    setStaffNote(item.staffNote ?? '')
  }

  const refreshItems = useCallback(async () => {
    const list = await bookingManagerApi.listInspections(token, booking.id)
    setItems(list)
    return list
  }, [token, booking.id])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const list = await refreshItems()
      const draft = list.find((x) => x.status === 'DRAFT')
      if (draft) loadFormFromItem(draft)
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Không tải biên bản')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, booking.id, refreshItems])

  useEffect(() => {
    void load()
  }, [load])

  const pickup = items.find((x) => x.type === 'PICKUP')
  const ret = items.find((x) => x.type === 'RETURN')
  const editingItem = items.find((x) => x.id === editingId && x.status === 'DRAFT')

  async function create(type: 'PICKUP' | 'RETURN') {
    setBusy(true)
    try {
      await bookingManagerApi.createInspection(token, booking.id, { type, hasDamage: false })
      notify('success', `Đã tạo biên bản ${type === 'PICKUP' ? 'Nhận xe' : 'Trả xe'}`)
      await load()
      onChanged()
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Tạo thất bại')
    } finally {
      setBusy(false)
    }
  }

  async function saveAndSubmit(item: BookingInspectionDto) {
    if (item.status !== 'DRAFT') return
    setBusy(true)
    try {
      await bookingManagerApi.updateInspection(token, booking.id, item.id, draftPayload())
      await bookingManagerApi.submitInspection(token, booking.id, item.id)
      notify(
        'success',
        item.type === 'PICKUP'
          ? 'Đã xác nhận nhận xe — chuyển đang thuê'
          : 'Đã ghi nhận trả xe. Kiểm tra quyết toán rồi bấm Hoàn thành chuyến.',
      )
      setEditingId(null)
      await load()
      onChanged()
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Gửi thất bại')
    } finally {
      setBusy(false)
    }
  }

  async function upload(item: BookingInspectionDto, files: FileList | null) {
    if (item.status !== 'DRAFT' || !files?.length) return
    setBusy(true)
    try {
      await bookingManagerApi.updateInspection(token, booking.id, item.id, draftPayload())
      await bookingManagerApi.uploadInspectionMedia(
        token,
        booking.id,
        item.id,
        Array.from(files),
      )
      await refreshItems()
      notify('success', 'Đã tải bằng chứng')
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Upload thất bại')
    } finally {
      setBusy(false)
      if (cameraRef.current) cameraRef.current.value = ''
      if (galleryRef.current) galleryRef.current.value = ''
    }
  }

  if (loading) return <p className="muted">Đang tải biên bản nhận/trả…</p>

  const show = [
    'CONFIRMED',
    'VEHICLE_ASSIGNED',
    'READY_FOR_PICKUP',
    'IN_PROGRESS',
    'COMPLETED',
  ].includes(booking.status)
  if (!show) return null

  return (
    <section className="customer-doc-block inspection-ops">
      <strong className="inspection-ops__title">Nhận / trả xe</strong>
      <p className="muted inspection-ops__hint">Chụp ảnh xe, nhập km &amp; nhiên liệu, rồi xác nhận.</p>
      {localError && <p className="auth-card__error">{localError}</p>}

      <div className="inspection-ops__toolbar">
        {!pickup &&
          ['CONFIRMED', 'VEHICLE_ASSIGNED', 'READY_FOR_PICKUP'].includes(booking.status) && (
            <button
              type="button"
              className="admin-btn primary inspection-ops__cta"
              disabled={busy}
              onClick={() => void create('PICKUP')}
            >
              Bắt đầu check-in
            </button>
          )}
        {!ret && booking.status === 'IN_PROGRESS' && (
          <button
            type="button"
            className="admin-btn primary inspection-ops__cta"
            disabled={busy}
            onClick={() => void create('RETURN')}
          >
            Bắt đầu check-out
          </button>
        )}
        {(ret?.status === 'SUBMITTED' || ret?.status === 'CONFIRMED') &&
          booking.status === 'IN_PROGRESS' && (
          <p className="muted inspection-ops__hint">
            Đã ghi nhận trả xe. Bước duyệt của quản lý: kiểm tra quyết toán bên dưới rồi bấm
            &quot;Hoàn thành chuyến&quot;.
          </p>
        )}
      </div>

      {items.map((item) => (
        <div key={item.id} className="inspection-card">
          <div className="inspection-card__head">
            <div className="inspection-card__title">
              <strong>{item.type === 'PICKUP' ? 'Nhận xe' : 'Trả xe'}</strong>
              <span className={statusBadgeClass(item.status)}>{item.status}</span>
            </div>
            {item.status === 'DRAFT' && editingId !== item.id && (
              <button
                type="button"
                className="admin-btn inspection-card__edit"
                disabled={busy}
                onClick={() => loadFormFromItem(item)}
              >
                Sửa
              </button>
            )}
          </div>

          {editingId === item.id && item.status === 'DRAFT' ? (
            <div className="ops-form inspection-form">
              <div className="ops-form__grid inspection-form__grid">
                <label className="ops-form__field">
                  <span>Số km (odometer)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    placeholder="VD: 20000"
                    value={odometer}
                    disabled={busy}
                    onChange={(e) => setOdometer(e.target.value)}
                  />
                </label>
                <label className="ops-form__field">
                  <span>Nhiên liệu (%)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    placeholder="VD: 80"
                    value={fuelLevel}
                    disabled={busy}
                    onChange={(e) => setFuelLevel(e.target.value)}
                  />
                </label>
                <label className="ops-form__field ops-form__check ops-form__field--full">
                  <input
                    type="checkbox"
                    checked={hasDamage}
                    disabled={busy}
                    onChange={(e) => setHasDamage(e.target.checked)}
                  />
                  <span>Có hư hỏng / trầy xước</span>
                </label>
                <label className="ops-form__field ops-form__field--full">
                  <span>Ghi chú tình trạng xe</span>
                  <textarea
                    rows={3}
                    placeholder="Mô tả tình trạng ngoại thất, nội thất, vết xước…"
                    value={conditionNote}
                    disabled={busy}
                    onChange={(e) => setConditionNote(e.target.value)}
                  />
                </label>
                <label className="ops-form__field ops-form__field--full inspection-form__staff-note">
                  <span>Ghi chú nội bộ (khách không thấy)</span>
                  <textarea
                    rows={2}
                    placeholder="Ghi chú cho staff"
                    value={staffNote}
                    disabled={busy}
                    onChange={(e) => setStaffNote(e.target.value)}
                  />
                </label>
              </div>

              <div className="inspection-upload">
                <span className="inspection-upload__label">Ảnh / video bằng chứng</span>
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="inspection-upload__input"
                  disabled={busy}
                  onChange={(e) => void upload(item, e.target.files)}
                />
                <input
                  ref={galleryRef}
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  multiple
                  className="inspection-upload__input"
                  disabled={busy}
                  onChange={(e) => void upload(item, e.target.files)}
                />
                <div className="inspection-upload__actions">
                  <button
                    type="button"
                    className="admin-btn primary inspection-upload__btn"
                    disabled={busy}
                    onClick={() => cameraRef.current?.click()}
                  >
                    Chụp ảnh
                  </button>
                  <button
                    type="button"
                    className="admin-btn inspection-upload__btn"
                    disabled={busy}
                    onClick={() => galleryRef.current?.click()}
                  >
                    Chọn từ thư viện
                  </button>
                </div>
              </div>

              {item.media.length > 0 && (
                <div className="inspection-media-grid inspection-media-grid--form">
                  {item.media.map((m) => {
                    const src = resolveFileUrl(m.url)
                    return m.mediaType === 'VIDEO' ? (
                      <video key={m.id} src={src ?? undefined} controls />
                    ) : (
                      <a key={m.id} href={src ?? '#'} target="_blank" rel="noreferrer">
                        <img src={src ?? ''} alt="" />
                      </a>
                    )
                  })}
                </div>
              )}

              <div className="inspection-form__actions">
                <button
                  type="button"
                  className="admin-btn primary inspection-form__submit"
                  disabled={busy}
                  onClick={() => void saveAndSubmit(item)}
                >
                  {item.type === 'PICKUP' ? 'Xác nhận check-in' : 'Xác nhận check-out'}
                </button>
                <button
                  type="button"
                  className="admin-btn"
                  disabled={busy}
                  onClick={() => setEditingId(null)}
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : (
            <div className="inspection-card__summary">
              {item.odometer != null && <div>Km: {item.odometer.toLocaleString('vi-VN')}</div>}
              {item.fuelLevel != null && <div>Nhiên liệu: {item.fuelLevel}%</div>}
              <div>Hư hỏng: {item.hasDamage ? 'Có' : 'Không'}</div>
              {item.conditionNote && (
                <div style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{item.conditionNote}</div>
              )}
            </div>
          )}

          {editingId !== item.id && item.media.length > 0 && (
            <div className="inspection-media-grid">
              {item.media.map((m) => {
                const src = resolveFileUrl(m.url)
                return m.mediaType === 'VIDEO' ? (
                  <video key={m.id} src={src ?? undefined} controls />
                ) : (
                  <a key={m.id} href={src ?? '#'} target="_blank" rel="noreferrer">
                    <img src={src ?? ''} alt="" />
                  </a>
                )
              })}
            </div>
          )}
        </div>
      ))}

      {editingItem && (
        <div className="inspection-sticky-bar">
          <button
            type="button"
            className="admin-btn primary"
            disabled={busy}
            onClick={() => void saveAndSubmit(editingItem)}
          >
            {editingItem.type === 'PICKUP' ? 'Xác nhận check-in' : 'Xác nhận check-out'}
          </button>
        </div>
      )}
    </section>
  )
}

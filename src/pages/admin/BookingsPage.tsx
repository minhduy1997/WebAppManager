import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { useOpsNotifications } from '../../context/OpsNotificationsContext'
import {
  bookingManagerApi,
  type AssignableVehicleDto,
  type BookingDto,
} from '../../api/admin'
import { BookingInspectionSection } from './BookingInspectionSection'
import { BookingSettlementSection } from './BookingSettlementSection'
import './admin.css'

const BOOKING_STATUSES = [
  'PENDING_DEPOSIT',
  'CONFIRMED',
  'READY_FOR_PICKUP',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
  'DRAFT',
  'VEHICLE_ASSIGNED',
]

function formatDateTime(value: string) {
  const d = new Date(value)
  if (!Number.isFinite(d.getTime())) return value
  return d.toLocaleString('vi-VN')
}

function formatMoney(n: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n)
}

function bookingStatusBadgeClass(status: string) {
  if (status === 'CANCELLED') return 'badge booking-status--cancelled'
  if (status === 'COMPLETED') return 'badge booking-status--completed'
  return 'badge booking-status--progress'
}

export function BookingsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { refresh: refreshNotifications } = useOpsNotifications()
  const token = user!.token

  const [items, setItems] = useState<BookingDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [detail, setDetail] = useState<BookingDto | null>(null)
  const [assignable, setAssignable] = useState<AssignableVehicleDto[]>([])
  const [selectedVehicleId, setSelectedVehicleId] = useState('')
  const [showChangeVehicle, setShowChangeVehicle] = useState(false)
  const [depositPaid, setDepositPaid] = useState('')
  const [saving, setSaving] = useState(false)
  const [opsRefreshKey, setOpsRefreshKey] = useState(0)

  const refreshList = useCallback(async () => {
    try {
      setItems(await bookingManagerApi.getAll(token, statusFilter || undefined))
    } catch {
      // Giữ danh sách hiện tại nếu làm mới nền thất bại (modal vẫn mở).
    }
  }, [token, statusFilter])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await bookingManagerApi.getAll(token, statusFilter || undefined))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [token, t, statusFilter])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!detail) return
    document.body.classList.add('booking-modal-open')
    return () => document.body.classList.remove('booking-modal-open')
  }, [detail])

  function statusLabel(status: string) {
    const key = `bookings.status.${status}`
    const translated = t(key)
    return translated === key ? status : translated
  }

  async function openDetail(item: BookingDto) {
    setError('')
    setSuccess('')
    setShowChangeVehicle(false)
    try {
      const full = await bookingManagerApi.getById(token, item.id)
      setDetail(full)
      setDepositPaid(String(full.depositRequired))
      setSelectedVehicleId(full.vehicleId ?? '')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
    }
  }

  async function refreshDetail(id: string) {
    const full = await bookingManagerApi.getById(token, id)
    setDetail(full)
    setDepositPaid(String(full.depositPaid || full.depositRequired))
    setSelectedVehicleId(full.vehicleId ?? '')
    setOpsRefreshKey((k) => k + 1)
    await refreshList()
    await refreshNotifications()
  }

  async function loadAssignable() {
    if (!detail) return
    setAssignable(await bookingManagerApi.getAssignableVehicles(token, detail.id))
    setShowChangeVehicle(true)
  }

  async function confirmDeposit() {
    if (!detail) return
    setSaving(true)
    setError('')
    try {
      const paid = depositPaid.trim() === '' ? undefined : Number(depositPaid)
      await bookingManagerApi.confirmDeposit(token, detail.id, {
        depositPaid: Number.isFinite(paid) ? paid : undefined,
      })
      setSuccess(t('bookings.depositConfirmed'))
      await refreshDetail(detail.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function assignVehicle() {
    if (!detail || !selectedVehicleId) {
      setError(t('bookings.selectVehicleRequired'))
      return
    }
    setSaving(true)
    setError('')
    try {
      await bookingManagerApi.assignVehicle(token, detail.id, selectedVehicleId)
      setSuccess(t('bookings.vehicleChanged'))
      setShowChangeVehicle(false)
      await refreshDetail(detail.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function setStatus(status: string) {
    if (!detail) return
    setSaving(true)
    setError('')
    try {
      await bookingManagerApi.updateStatus(token, detail.id, { status })
      setSuccess(t('bookings.statusUpdated'))
      await refreshDetail(detail.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function cancelBooking() {
    if (!detail) return
    const reasonRaw = prompt(t('bookings.cancelReasonPrompt'), '')
    if (reasonRaw === null) return
    const reason = reasonRaw.trim()
    setSaving(true)
    setError('')
    try {
      await bookingManagerApi.cancel(token, detail.id, reason || undefined)
      setSuccess(t('bookings.cancelled'))
      await refreshDetail(detail.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('bookings.title')}</h2>
      <p className="subtitle">{t('bookings.subtitle')}</p>

      {error && !detail && <div className="admin-msg error">{error}</div>}
      {success && !detail && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar bookings-toolbar">
        <div className="admin-select-wrap">
          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={t('bookings.allStatuses')}
          >
            <option value="">{t('bookings.allStatuses')}</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="admin-btn admin-toolbar__refresh" onClick={() => void load()}>
          {t('common.refresh')}
        </button>
      </div>

      <div className="admin-table-wrap bookings-table-desktop">
        {loading ? (
          <p style={{ padding: 16 }}>{t('common.loading')}</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t('bookings.code')}</th>
                <th>{t('bookings.customer')}</th>
                <th>{t('bookings.vehicle')}</th>
                <th>{t('bookings.schedule')}</th>
                <th>{t('bookings.amount')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7}>{t('bookings.empty')}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <code>{item.bookingCode}</code>
                    </td>
                    <td>
                      {item.customerName}
                      <div className="muted">
                        <code>{item.customerCode}</code>
                      </div>
                    </td>
                    <td>
                      <div>{item.vehicleModelName}</div>
                      <div className="muted">
                        {item.licensePlate || t('common.emDash')}
                        {item.vehicleColor ? ` · ${item.vehicleColor}` : ''}
                      </div>
                    </td>
                    <td>
                      <div>{formatDateTime(item.pickupAt)}</div>
                      <div className="muted">{formatDateTime(item.expectedReturnAt)}</div>
                    </td>
                    <td>
                      <div>{formatMoney(item.quotedAmount)}</div>
                      <div className="muted">
                        {t('bookings.deposit')}: {formatMoney(item.depositPaid)}/
                        {formatMoney(item.depositRequired)}
                      </div>
                    </td>
                    <td>
                      <span className={bookingStatusBadgeClass(item.status)}>
                        {statusLabel(item.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn primary"
                        onClick={() => void openDetail(item)}
                      >
                        {t('bookings.manage')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="bookings-mobile-list">
        {loading ? (
          <p className="bookings-mobile-empty">{t('common.loading')}</p>
        ) : items.length === 0 ? (
          <p className="bookings-mobile-empty">{t('bookings.empty')}</p>
        ) : (
          items.map((item) => (
            <article key={item.id} className="booking-mobile-card">
              <div className="booking-mobile-card__head">
                <code>{item.bookingCode}</code>
                <span className={bookingStatusBadgeClass(item.status)}>
                  {statusLabel(item.status)}
                </span>
              </div>
              <div className="booking-mobile-card__vehicle">{item.vehicleModelName}</div>
              <div className="booking-mobile-card__meta muted">
                {item.licensePlate || t('common.emDash')}
                {item.vehicleColor ? ` · ${item.vehicleColor}` : ''}
              </div>
              <div className="booking-mobile-card__meta">{item.customerName}</div>
              <div className="booking-mobile-card__meta muted">
                {formatDateTime(item.pickupAt)} → {formatDateTime(item.expectedReturnAt)}
              </div>
              <button
                type="button"
                className="admin-btn primary booking-mobile-card__cta"
                onClick={() => void openDetail(item)}
              >
                {t('bookings.manage')}
              </button>
            </article>
          ))
        )}
      </div>

      {detail && (
        <div className="admin-modal-backdrop admin-modal-backdrop--sheet" onClick={() => setDetail(null)} role="presentation">
          <div className="admin-modal admin-modal-wide admin-modal-booking" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-booking__header">
              <div>
                <h3>{detail.bookingCode}</h3>
                <p className="muted">
                  {detail.customerName} · {statusLabel(detail.status)}
                </p>
              </div>
              <button
                type="button"
                className="admin-modal-booking__close"
                aria-label={t('common.cancel')}
                onClick={() => setDetail(null)}
              >
                ×
              </button>
            </div>

            <div className="admin-modal-booking__body">
            {error && <div className="admin-msg error">{error}</div>}
            {success && <div className="admin-msg ok">{success}</div>}

            <section className="customer-doc-block booking-summary-compact">
              <strong>{t('bookings.chosenVehicle')}</strong>
              <p style={{ margin: '6px 0 0' }}>
                {detail.vehicleModelName}
                <br />
                {detail.licensePlate
                  ? `${detail.licensePlate}${detail.vehicleColor ? ` · ${detail.vehicleColor}` : ''}`
                  : t('common.emDash')}
              </p>
            </section>

            <div className="customer-profile-grid booking-summary-compact" style={{ marginTop: 14 }}>
              <div>
                <div className="muted">{t('bookings.pickup')}</div>
                <div>
                  {formatDateTime(detail.pickupAt)}
                  <div className="muted">{detail.pickupLocationName}</div>
                </div>
              </div>
              <div>
                <div className="muted">{t('bookings.return')}</div>
                <div>
                  {formatDateTime(detail.expectedReturnAt)}
                  <div className="muted">{detail.returnLocationName}</div>
                </div>
              </div>
              <div>
                <div className="muted">{t('bookings.quoted')}</div>
                <div>{formatMoney(detail.quotedAmount)}</div>
              </div>
              <div>
                <div className="muted">{t('bookings.deposit')}</div>
                <div>
                  {formatMoney(detail.depositPaid)} / {formatMoney(detail.depositRequired)}
                </div>
              </div>
              {detail.customerNote && (
                <div className="full-span">
                  <div className="muted">{t('bookings.customerNote')}</div>
                  <div>{detail.customerNote}</div>
                </div>
              )}
            </div>

            {detail.status === 'PENDING_DEPOSIT' && (
              <section
                className={`customer-doc-block booking-deposit-action${
                  detail.depositSubmittedAt ? ' booking-deposit-action--ready' : ''
                }`}
              >
                <strong>{t('bookings.confirmDepositTitle')}</strong>
                {detail.depositSubmittedAt ? (
                  <p className="muted" style={{ margin: '4px 0 8px' }}>
                    {t('bookings.depositSubmittedAt')}: {formatDateTime(detail.depositSubmittedAt)}
                  </p>
                ) : (
                  <p className="muted" style={{ margin: '4px 0 8px', color: '#b45309' }}>
                    {t('bookings.depositNotSubmittedYet')}
                  </p>
                )}
                <p className="muted" style={{ margin: '4px 0 8px' }}>
                  {t('bookings.confirmDepositHint')}
                </p>
                <label className="ops-form__field" style={{ maxWidth: 280 }}>
                  <span>{t('bookings.depositPaid')}</span>
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={depositPaid}
                    onChange={(e) => setDepositPaid(e.target.value)}
                  />
                </label>
                <div className="row-actions booking-deposit-action__confirm-inline" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="admin-btn primary"
                    disabled={saving || !detail.depositSubmittedAt}
                    onClick={() => void confirmDeposit()}
                  >
                    {t('bookings.confirmDeposit')}
                  </button>
                </div>
              </section>
            )}

            <BookingInspectionSection
              token={token}
              booking={detail}
              onChanged={() => void refreshDetail(detail.id)}
              onMessage={(type, text) => {
                if (type === 'success') setSuccess(text)
                else setError(text)
              }}
            />

            <BookingSettlementSection
              token={token}
              booking={detail}
              refreshKey={opsRefreshKey}
              onChanged={() => void refreshDetail(detail.id)}
              onMessage={(type, text) => {
                if (type === 'success') setSuccess(text)
                else setError(text)
              }}
            />

            <details
              className="booking-detail-more"
              open={detail.status !== 'PENDING_DEPOSIT' ? undefined : false}
            >
              <summary>Thao tác khác (hợp đồng, trạng thái…)</summary>
              <div className="booking-detail-more__body">
                <div className="row-actions booking-detail-more__contract">
                  <Link
                    to={`/ops/bookings/${detail.id}/contract`}
                    className="admin-btn primary"
                    target="_blank"
                    rel="noreferrer"
                  >
                    In hợp đồng thuê xe (A/B)
                  </Link>
                </div>

                <section className="customer-doc-block" style={{ marginTop: 14 }}>
                  <strong>{t('bookings.quickStatus')}</strong>
                  <div className="row-actions" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                    {(detail.status === 'CONFIRMED' || detail.status === 'VEHICLE_ASSIGNED') && (
                      <button
                        type="button"
                        className="admin-btn"
                        disabled={saving}
                        onClick={() => void setStatus('READY_FOR_PICKUP')}
                      >
                        {statusLabel('READY_FOR_PICKUP')}
                      </button>
                    )}
                    {!['CANCELLED', 'COMPLETED', 'EXPIRED'].includes(detail.status) && (
                      <button
                        type="button"
                        className="admin-btn danger"
                        disabled={saving}
                        onClick={() => void cancelBooking()}
                      >
                        {t('bookings.cancel')}
                      </button>
                    )}
                  </div>
                </section>

                {!['CANCELLED', 'COMPLETED', 'EXPIRED'].includes(detail.status) && (
                  <section className="customer-doc-block" style={{ marginTop: 14 }}>
                    {!showChangeVehicle ? (
                      <button type="button" className="admin-btn" onClick={() => void loadAssignable()}>
                        {t('bookings.changeVehicle')}
                      </button>
                    ) : (
                      <>
                        <strong>{t('bookings.changeVehicleTitle')}</strong>
                        <p className="muted" style={{ margin: '4px 0 8px' }}>
                          {t('bookings.changeVehicleHint')}
                        </p>
                        <select
                          value={selectedVehicleId}
                          onChange={(e) => setSelectedVehicleId(e.target.value)}
                        >
                          <option value="">{t('bookings.selectVehicle')}</option>
                          {assignable.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.licensePlate} · {v.code}
                              {v.color ? ` · ${v.color}` : ''} ({v.status})
                            </option>
                          ))}
                        </select>
                        <div className="row-actions" style={{ marginTop: 8 }}>
                          <button
                            type="button"
                            className="admin-btn primary"
                            disabled={saving || !selectedVehicleId || selectedVehicleId === detail.vehicleId}
                            onClick={() => void assignVehicle()}
                          >
                            {t('bookings.changeVehicleConfirm')}
                          </button>
                          <button
                            type="button"
                            className="admin-btn"
                            onClick={() => setShowChangeVehicle(false)}
                          >
                            {t('common.cancel')}
                          </button>
                        </div>
                      </>
                    )}
                  </section>
                )}
              </div>
            </details>
            </div>

            {detail.status === 'PENDING_DEPOSIT' && detail.depositSubmittedAt && (
              <div className="booking-deposit-sticky-bar">
                <button
                  type="button"
                  className="admin-btn primary"
                  disabled={saving}
                  onClick={() => void confirmDeposit()}
                >
                  {t('bookings.confirmDeposit')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

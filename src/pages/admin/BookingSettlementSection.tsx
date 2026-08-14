import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  bookingManagerApi,
  type BookingDto,
  type BookingSettlementDto,
  type BookingSettlementLineDto,
} from '../../api/admin'

type Props = {
  token: string
  booking: BookingDto
  refreshKey?: number
  onChanged: () => void
  onMessage?: (type: 'success' | 'error', text: string) => void
}

type LineDraft = {
  key: string
  kind: 'CHARGE' | 'DEDUCTION'
  category: string
  description: string
  amount: string
}

function formatMoney(n: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n)
}

function num(value: string) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function emptyLine(kind: LineDraft['kind']): LineDraft {
  return {
    key: crypto.randomUUID(),
    kind,
    category: kind === 'CHARGE' ? 'OTHER' : 'PROMO',
    description: '',
    amount: '',
  }
}

function mapLines(lines: BookingSettlementLineDto[]): LineDraft[] {
  if (lines.length === 0) return [emptyLine('CHARGE')]
  return lines.map((line) => ({
    key: line.id ?? crypto.randomUUID(),
    kind: line.kind,
    category: line.category,
    description: line.description,
    amount: String(line.amount),
  }))
}

export function BookingSettlementSection({ token, booking, refreshKey, onChanged, onMessage }: Props) {
  const [data, setData] = useState<BookingSettlementDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pickupOdo, setPickupOdo] = useState('')
  const [returnOdo, setReturnOdo] = useState('')
  const [extraKm, setExtraKm] = useState('')
  const [lateHours, setLateHours] = useState('')
  const [depositApplied, setDepositApplied] = useState('')
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<LineDraft[]>([emptyLine('CHARGE')])
  const [localError, setLocalError] = useState<string | null>(null)

  const readonly = data?.status === 'FINALIZED'
  const eligible = booking.status === 'IN_PROGRESS' || booking.status === 'COMPLETED'

  const notify = (type: 'success' | 'error', text: string) => {
    if (type === 'error') setLocalError(text)
    else setLocalError(null)
    onMessage?.(type, text)
  }

  const applyDto = useCallback((dto: BookingSettlementDto) => {
    setData(dto)
    setPickupOdo(dto.pickupOdometer != null ? String(dto.pickupOdometer) : '')
    setReturnOdo(dto.returnOdometer != null ? String(dto.returnOdometer) : '')
    setExtraKm(String(dto.extraKm))
    setLateHours(String(dto.lateHours))
    setDepositApplied(String(dto.depositApplied))
    setNote(dto.note ?? '')
    setLines(mapLines(dto.lines))
  }, [])

  const load = useCallback(async () => {
    if (!eligible) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      applyDto(await bookingManagerApi.getSettlement(token, booking.id))
      setLocalError(null)
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Không tải quyết toán')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, booking.id, eligible, applyDto, refreshKey])

  useEffect(() => {
    void load()
  }, [load])

  const canFinalize =
    !readonly &&
    (booking.status === 'COMPLETED' ||
      (booking.status === 'IN_PROGRESS' && returnOdo.trim().length > 0))

  const preview = useMemo(() => {
    if (!data) return null
    const pickup = pickupOdo.trim() ? num(pickupOdo) : null
    const ret = returnOdo.trim() ? num(returnOdo) : null
    let drivenKm = data.drivenKm
    let extraKmVal = num(extraKm)
    if (pickup != null && ret != null) {
      drivenKm = Math.max(0, ret - pickup)
      extraKmVal = Math.max(0, drivenKm - data.includedKm)
    }
    const extraKmAmount = extraKmVal * data.extraKmRate
    const lateHoursVal = num(lateHours)
    const lateHourAmount = lateHoursVal * data.lateHourRate
    const chargeTotal = lines
      .filter((x) => x.kind === 'CHARGE' && x.description.trim() && num(x.amount) > 0)
      .reduce((sum, x) => sum + num(x.amount), 0)
    const deductionTotal = lines
      .filter((x) => x.kind === 'DEDUCTION' && x.description.trim() && num(x.amount) > 0)
      .reduce((sum, x) => sum + num(x.amount), 0)
    const subtotal = Math.max(
      0,
      data.baseRentalAmount +
        data.deliveryFee +
        extraKmAmount +
        lateHourAmount +
        chargeTotal -
        data.discountAmount -
        deductionTotal,
    )
    const deposit = depositApplied.trim() ? num(depositApplied) : data.depositApplied
    const net = subtotal - deposit
    return {
      drivenKm,
      extraKmVal,
      extraKmAmount,
      lateHoursVal,
      lateHourAmount,
      chargeTotal,
      deductionTotal,
      subtotal,
      deposit,
      amountDue: net > 0 ? net : 0,
      refundAmount: net < 0 ? -net : 0,
    }
  }, [data, pickupOdo, returnOdo, extraKm, lateHours, depositApplied, lines])

  useEffect(() => {
    if (!data || readonly) return
    if (pickupOdo.trim() && returnOdo.trim()) {
      const driven = Math.max(0, num(returnOdo) - num(pickupOdo))
      const extra = Math.max(0, driven - data.includedKm)
      setExtraKm(String(extra))
    }
  }, [pickupOdo, returnOdo, data, readonly])

  if (!eligible) return null

  async function finalize() {
    if (!data || readonly) return
    if (!confirm('Hoàn thành chuyến? Khách sẽ thấy bảng kê và không sửa được nữa.')) return
    setBusy(true)
    try {
      const body = buildSaveBody()
      applyDto(await bookingManagerApi.saveSettlement(token, booking.id, body))
      applyDto(await bookingManagerApi.finalizeSettlement(token, booking.id))
      notify('success', 'Đã hoàn thành chuyến')
      onChanged()
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Chốt quyết toán thất bại')
    } finally {
      setBusy(false)
    }
  }

  function buildSaveBody() {
    return {
      pickupOdometer: pickupOdo.trim() ? num(pickupOdo) : null,
      returnOdometer: returnOdo.trim() ? num(returnOdo) : null,
      extraKm: num(extraKm),
      lateHours: num(lateHours),
      depositApplied: depositApplied.trim() ? num(depositApplied) : null,
      note: note.trim() || null,
      lines: lines
        .filter((x) => x.description.trim() && num(x.amount) > 0)
        .map((x, index) => ({
          kind: x.kind,
          category: x.category,
          description: x.description.trim(),
          amount: num(x.amount),
          sortOrder: index,
        })),
    }
  }

  async function save() {
    if (!data || readonly) return
    setBusy(true)
    try {
      applyDto(await bookingManagerApi.saveSettlement(token, booking.id, buildSaveBody()))
      notify('success', 'Đã lưu bản nháp quyết toán')
      onChanged()
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Lưu quyết toán thất bại')
    } finally {
      setBusy(false)
    }
  }

  function updateLine(key: string, patch: Partial<LineDraft>) {
    setLines((prev) => prev.map((x) => (x.key === key ? { ...x, ...patch } : x)))
  }

  function addLine(kind: LineDraft['kind']) {
    setLines((prev) => [...prev, emptyLine(kind)])
  }

  function removeLine(key: string) {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((x) => x.key !== key)))
  }

  return (
    <section className="customer-doc-block settlement-block" style={{ marginTop: 14 }}>
      <strong>Quyết toán sau chuyến</strong>
      {data?.status === 'FINALIZED' && (
        <span className="status-pill" style={{ marginLeft: 8 }}>
          Đã chốt
        </span>
      )}
      {data?.status === 'DRAFT' && (
        <span className="muted" style={{ marginLeft: 8 }}>
          Bản nháp
        </span>
      )}

      {loading && <p className="muted">Đang tải…</p>}
      {localError && <p className="auth-card__error">{localError}</p>}

      {!loading && data && preview && (
        <>
          <p className="muted" style={{ margin: '6px 0 10px' }}>
            Tự tính từ biên bản nhận/trả xe: km vượt ({data.includedKmPerDay} km/ngày ×{' '}
            {data.rentalDays} ngày = {data.includedKm} km), trễ giờ (miễn 15 phút).
          </p>

          <div className="settlement-layout">
            <div className="settlement-layout__main">
          <div className="ops-form__grid">
            <label className="ops-form__field">
              <span>Odo nhận xe</span>
              <input
                type="number"
                min={0}
                value={pickupOdo}
                disabled={readonly || busy}
                onChange={(e) => setPickupOdo(e.target.value)}
              />
            </label>
            <label className="ops-form__field">
              <span>Odo trả xe</span>
              <input
                type="number"
                min={0}
                value={returnOdo}
                disabled={readonly || busy}
                onChange={(e) => setReturnOdo(e.target.value)}
              />
            </label>
            <div className="ops-form__field">
              <span>Km đã chạy</span>
              <div>{preview.drivenKm} km</div>
            </div>
            <div className="ops-form__field">
              <span>Km vượt</span>
              <div>
                {preview.extraKmVal} km × {formatMoney(data.extraKmRate)} ={' '}
                {formatMoney(preview.extraKmAmount)}
              </div>
            </div>
            <label className="ops-form__field">
              <span>Giờ trễ (sau miễn 15 phút)</span>
              <input
                type="number"
                min={0}
                value={lateHours}
                disabled={readonly || busy}
                onChange={(e) => setLateHours(e.target.value)}
              />
            </label>
            <div className="ops-form__field">
              <span>Phí trễ giờ</span>
              <div>
                {preview.lateHoursVal} giờ × {formatMoney(data.lateHourRate)} ={' '}
                {formatMoney(preview.lateHourAmount)}
              </div>
            </div>
            <label className="ops-form__field">
              <span>Trừ cọc đã thu</span>
              <input
                type="number"
                min={0}
                step="1000"
                value={depositApplied}
                disabled={readonly || busy}
                onChange={(e) => setDepositApplied(e.target.value)}
              />
            </label>
            <label className="ops-form__field ops-form__field--full">
              <span>Ghi chú nội bộ</span>
              <textarea
                rows={3}
                placeholder="Ghi chú quyết toán (khách không thấy)"
                value={note}
                disabled={readonly || busy}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>

          <div className="settlement-lines" style={{ marginTop: 12 }}>
            <strong>Chi phí / khấu trừ thêm</strong>
            {lines.map((line) => (
              <div key={line.key} className="settlement-line-row">
                <select
                  value={line.kind}
                  disabled={readonly || busy}
                  onChange={(e) =>
                    updateLine(line.key, { kind: e.target.value as LineDraft['kind'] })
                  }
                >
                  <option value="CHARGE">Phí phát sinh</option>
                  <option value="DEDUCTION">Khấu trừ</option>
                </select>
                <input
                  placeholder="Mô tả (sửa chữa, rửa xe, phí cầu đường…)"
                  value={line.description}
                  disabled={readonly || busy}
                  onChange={(e) => updateLine(line.key, { description: e.target.value })}
                />
                <input
                  type="number"
                  min={0}
                  step="1000"
                  placeholder="Số tiền"
                  value={line.amount}
                  disabled={readonly || busy}
                  onChange={(e) => updateLine(line.key, { amount: e.target.value })}
                />
                {!readonly && (
                  <button
                    type="button"
                    className="admin-btn"
                    disabled={busy}
                    onClick={() => removeLine(line.key)}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {!readonly && (
              <div className="row-actions" style={{ marginTop: 8 }}>
                <button type="button" className="admin-btn" disabled={busy} onClick={() => addLine('CHARGE')}>
                  + Phí phát sinh
                </button>
                <button
                  type="button"
                  className="admin-btn"
                  disabled={busy}
                  onClick={() => addLine('DEDUCTION')}
                >
                  + Khấu trừ
                </button>
              </div>
            )}
          </div>
            </div>

            <aside className="settlement-layout__summary">
          <h4 className="settlement-summary__title">Bảng kê</h4>
          <dl className="settlement-totals">
            <dt>Tiền thuê (đã báo giá)</dt>
            <dd>{formatMoney(data.baseRentalAmount)}</dd>
            {data.deliveryFee > 0 && (
              <>
                <dt>Phí giao nhận</dt>
                <dd>{formatMoney(data.deliveryFee)}</dd>
              </>
            )}
            {preview.extraKmAmount > 0 && (
              <>
                <dt>Km vượt</dt>
                <dd>{formatMoney(preview.extraKmAmount)}</dd>
              </>
            )}
            {preview.lateHourAmount > 0 && (
              <>
                <dt>Trễ giờ</dt>
                <dd>{formatMoney(preview.lateHourAmount)}</dd>
              </>
            )}
            {preview.chargeTotal > 0 && (
              <>
                <dt>Phí phát sinh khác</dt>
                <dd>{formatMoney(preview.chargeTotal)}</dd>
              </>
            )}
            {data.discountAmount > 0 && (
              <>
                <dt>Giảm giá</dt>
                <dd>-{formatMoney(data.discountAmount)}</dd>
              </>
            )}
            {preview.deductionTotal > 0 && (
              <>
                <dt>Khấu trừ</dt>
                <dd>-{formatMoney(preview.deductionTotal)}</dd>
              </>
            )}
            <div className="settlement-totals__divider" aria-hidden />
            <dt className="settlement-totals__emphasis">Tổng cộng</dt>
            <dd className="settlement-totals__emphasis">{formatMoney(preview.subtotal)}</dd>
            <dt>Đã trừ cọc</dt>
            <dd>-{formatMoney(preview.deposit)}</dd>
            <dt className="settlement-totals__due">Khách cần thanh toán</dt>
            <dd className="settlement-totals__due">{formatMoney(preview.amountDue)}</dd>
            {preview.refundAmount > 0 && (
              <>
                <dt>Hoàn cọc cho khách</dt>
                <dd>{formatMoney(preview.refundAmount)}</dd>
              </>
            )}
          </dl>

          {!readonly && (
            <div className="row-actions settlement-summary__actions">
              <button type="button" className="admin-btn" disabled={busy} onClick={() => void save()}>
                Lưu nháp
              </button>
              <button
                type="button"
                className="admin-btn primary"
                disabled={busy || !canFinalize}
                onClick={() => void finalize()}
              >
                Hoàn thành chuyến
              </button>
            </div>
          )}
          {!readonly && canFinalize && booking.status === 'IN_PROGRESS' && (
            <p className="muted settlement-summary__hint">
              Bấm Hoàn thành chuyến để duyệt quyết toán và kết thúc đơn.
            </p>
          )}
          {!readonly && !canFinalize && booking.status === 'IN_PROGRESS' && (
            <p className="muted settlement-summary__hint">
              Gửi biên bản trả xe (check-out) trước — km và giờ trễ sẽ tự điền vào đây.
            </p>
          )}
            </aside>
          </div>
        </>
      )}
    </section>
  )
}

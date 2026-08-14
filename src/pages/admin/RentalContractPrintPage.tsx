import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { bookingManagerApi, type RentalContractDto } from '../../api/admin'
import './admin.css'
import './rental-contract.css'

function money(n: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n)
}

function dt(value: string) {
  const d = new Date(value)
  if (!Number.isFinite(d.getTime())) return value
  return d.toLocaleString('vi-VN')
}

export function RentalContractPrintPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const token = user!.token
  const [data, setData] = useState<RentalContractDto | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    bookingManagerApi
      .getRentalContract(token, id)
      .then((c) => {
        if (!cancelled) setData(c)
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Không tải được hợp đồng')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, token])

  if (loading) return <p className="muted">Đang tải hợp đồng…</p>
  if (error || !data) {
    return (
      <div className="admin-page">
        <p className="error">{error || 'Không tìm thấy'}</p>
        <Link to="/ops/bookings">← Quay lại đơn thuê</Link>
      </div>
    )
  }

  const a = data.partyA
  const b = data.partyB

  return (
    <div className="contract-page">
      <div className="contract-toolbar no-print">
        <Link to="/ops/bookings" className="admin-btn">
          ← Đơn thuê
        </Link>
        <button type="button" className="admin-btn primary" onClick={() => window.print()}>
          In biên bản hợp đồng
        </button>
      </div>

      <article className="contract-sheet">
        <header className="contract-sheet__head">
          <div>
            <p className="contract-sheet__nation">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
            <p className="contract-sheet__motto">Độc lập – Tự do – Hạnh phúc</p>
          </div>
          <div className="contract-sheet__meta">
            <div>
              Số: <strong>{data.contractNo}</strong>
            </div>
            <div>Ngày lập: {dt(data.issuedAt)}</div>
          </div>
        </header>

        <h1 className="contract-sheet__title">HỢP ĐỒNG THUÊ XE Ô TÔ</h1>
        <p className="contract-sheet__sub">
          (Bàn giao khi check-in nhận xe · Mã đơn {data.bookingCode})
        </p>

        <section className="contract-block">
          <h2>BÊN A – BÊN CHO THUÊ (Chủ xe / Đơn vị)</h2>
          <ul>
            <li>
              Tên đơn vị: <strong>{a.name}</strong>
            </li>
            {a.taxCode && (
              <li>
                Mã số thuế: <strong>{a.taxCode}</strong>
              </li>
            )}
            {a.address && (
              <li>
                Địa chỉ: <strong>{a.address}</strong>
              </li>
            )}
            {a.phone && (
              <li>
                Điện thoại: <strong>{a.phone}</strong>
              </li>
            )}
            {a.email && (
              <li>
                Email: <strong>{a.email}</strong>
              </li>
            )}
            {(a.representativeName || a.representativeTitle) && (
              <li>
                Đại diện: <strong>{a.representativeName}</strong>
                {a.representativeTitle ? ` — ${a.representativeTitle}` : ''}
              </li>
            )}
            {(a.bankName || a.bankAccountNumber) && (
              <li>
                Tài khoản: <strong>{a.bankAccountName || a.name}</strong>
                {a.bankAccountNumber ? ` · STK ${a.bankAccountNumber}` : ''}
                {a.bankName ? ` · ${a.bankName}` : ''}
              </li>
            )}
          </ul>
        </section>

        <section className="contract-block">
          <h2>BÊN B – BÊN THUÊ (Khách hàng)</h2>
          <ul>
            <li>
              Họ tên: <strong>{b.name}</strong>
              {b.customerCode ? ` (${b.customerCode})` : ''}
            </li>
            {b.phone && (
              <li>
                Điện thoại: <strong>{b.phone}</strong>
              </li>
            )}
            {b.email && (
              <li>
                Email: <strong>{b.email}</strong>
              </li>
            )}
            {b.address && (
              <li>
                Địa chỉ: <strong>{b.address}</strong>
              </li>
            )}
            {b.identityNumber && (
              <li>
                CCCD/CMND: <strong>{b.identityNumber}</strong>
              </li>
            )}
            {(b.driverLicenseNumber || b.driverLicenseClass) && (
              <li>
                GPLX: <strong>{b.driverLicenseNumber || '—'}</strong>
                {b.driverLicenseClass ? ` · Hạng ${b.driverLicenseClass}` : ''}
              </li>
            )}
          </ul>
        </section>

        <section className="contract-block">
          <h2>NỘI DUNG THUÊ XE</h2>
          <ul>
            <li>
              Xe: <strong>{data.vehicleModelName}</strong>
              {data.licensePlate ? ` · Biển số ${data.licensePlate}` : ''}
              {data.vehicleColor ? ` · Màu ${data.vehicleColor}` : ''}
            </li>
            <li>
              Thời gian nhận: <strong>{dt(data.pickupAt)}</strong> — Bãi:{' '}
              <strong>{data.pickupLocationName}</strong>
            </li>
            <li>
              Thời gian trả: <strong>{dt(data.expectedReturnAt)}</strong> — Bãi:{' '}
              <strong>{data.returnLocationName}</strong>
            </li>
            <li>
              Số ngày thuê: <strong>{data.rentalDays}</strong>
            </li>
            <li>
              Tiền thuê tạm tính: <strong>{money(data.quotedAmount)}</strong>
            </li>
            <li>
              Tiền cọc: <strong>{money(data.depositRequired)}</strong>
              {data.depositPaid > 0 ? ` (đã nhận ${money(data.depositPaid)})` : ''}
            </li>
            {data.deliveryFee > 0 && (
              <li>
                Phí giao xe: <strong>{money(data.deliveryFee)}</strong>
              </li>
            )}
            {data.discountAmount > 0 && (
              <li>
                Giảm giá: <strong>{money(data.discountAmount)}</strong>
              </li>
            )}
            {data.customerNote && (
              <li>
                Ghi chú khách: <strong>{data.customerNote}</strong>
              </li>
            )}
          </ul>
        </section>

        <section className="contract-block">
          <h2>ĐIỀU KHOẢN CHÍNH</h2>
          <ol className="contract-terms">
            <li>
              Bên B nhận xe đúng tình trạng đã kiểm tra khi check-in; chịu trách nhiệm bảo quản trong
              thời gian thuê.
            </li>
            <li>
              Bên B sử dụng xe đúng mục đích, không cầm cố/thế chấp, không giao cho người không đủ
              điều kiện điều khiển.
            </li>
            <li>
              Chi phí nhiên liệu, cầu đường, phạt giao thông trong thời gian thuê do Bên B chịu.
            </li>
            <li>
              Khi trả xe (check-out), hai bên đối chiếu tình trạng với biên bản nhận; hư hỏng phát
              sinh do Bên B gây ra được bồi thường theo thỏa thuận / báo giá sửa chữa.
            </li>
            <li>
              Tiền cọc được hoàn/cấn trừ sau khi hoàn tất check-out và không còn nghĩa vụ phát sinh.
            </li>
          </ol>
        </section>

        <section className="contract-sign">
          <div>
            <p>
              <strong>BÊN A</strong>
            </p>
            <p className="muted">(Ký, ghi rõ họ tên)</p>
            <div className="contract-sign__space" />
            <p>{a.representativeName || a.name}</p>
          </div>
          <div>
            <p>
              <strong>BÊN B</strong>
            </p>
            <p className="muted">(Ký, ghi rõ họ tên)</p>
            <div className="contract-sign__space" />
            <p>{b.name}</p>
          </div>
        </section>
      </article>
    </div>
  )
}

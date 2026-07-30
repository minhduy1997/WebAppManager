import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { customerManagerApi, type CustomerProfileDto } from '../../api/admin'
import './admin.css'

export function CustomersPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [items, setItems] = useState<CustomerProfileDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [detail, setDetail] = useState<CustomerProfileDto | null>(null)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const list = await customerManagerApi.getCustomers(token, {
        search: search.trim() || undefined,
        verificationStatus: statusFilter || undefined,
      })
      setItems(list)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [token, t, search, statusFilter])

  useEffect(() => {
    void load()
  }, [load])

  async function toggleBlacklist(item: CustomerProfileDto) {
    const next = !item.isBlacklisted
    const reason = next
      ? prompt(t('customers.blacklistReasonPrompt'), item.blacklistReason ?? '') ?? ''
      : ''
    if (next && !reason.trim()) return
    try {
      await customerManagerApi.setBlacklist(token, item.id, {
        isBlacklisted: next,
        blacklistReason: next ? reason.trim() : null,
      })
      setSuccess(next ? t('customers.blacklisted') : t('customers.unblacklisted'))
      await load()
      if (detail?.id === item.id) {
        setDetail(await customerManagerApi.getCustomer(token, item.id))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveFailed'))
    }
  }

  function statusLabel(status: string) {
    const key = `customers.verification.${status}`
    const translated = t(key)
    return translated === key ? status : translated
  }

  return (
    <div className="admin-page">
      <h2>{t('customers.title')}</h2>
      <p className="subtitle">{t('customers.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
        <input
          style={{ minWidth: 220 }}
          placeholder={t('customers.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">{t('customers.allStatuses')}</option>
          {['NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'].map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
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
                <th>{t('customers.code')}</th>
                <th>{t('common.fullName')}</th>
                <th>{t('common.email')}</th>
                <th>{t('customers.phone')}</th>
                <th>{t('common.status')}</th>
                <th>{t('customers.documents')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7}>{t('customers.empty')}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <code>{item.customerCode}</code>
                    </td>
                    <td>{item.fullName}</td>
                    <td>{item.email}</td>
                    <td>{item.phoneNumber}</td>
                    <td>
                      <span
                        className={`badge ${
                          item.verificationStatus === 'VERIFIED'
                            ? 'ok'
                            : item.verificationStatus === 'REJECTED' || item.isBlacklisted
                              ? 'off'
                              : ''
                        }`}
                      >
                        {statusLabel(item.verificationStatus)}
                      </span>
                      {item.isBlacklisted && (
                        <span className="badge off">{t('customers.blacklistedBadge')}</span>
                      )}
                    </td>
                    <td>{item.documents?.length ?? 0}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="admin-btn"
                          onClick={() => void customerManagerApi.getCustomer(token, item.id).then(setDetail)}
                        >
                          {t('customers.view')}
                        </button>
                        <button
                          type="button"
                          className={`admin-btn ${item.isBlacklisted ? '' : 'danger'}`}
                          onClick={() => void toggleBlacklist(item)}
                        >
                          {item.isBlacklisted
                            ? t('customers.unblacklist')
                            : t('customers.blacklist')}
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

      {detail && (
        <div className="admin-modal-backdrop" onClick={() => setDetail(null)} role="presentation">
          <div className="admin-modal admin-modal-wide" onClick={(e) => e.stopPropagation()}>
            <h3>
              {detail.fullName} <code>{detail.customerCode}</code>
            </h3>
            <p className="muted">
              {detail.email} · {detail.phoneNumber} · {statusLabel(detail.verificationStatus)}
            </p>
            {detail.addressLine && (
              <p>
                {detail.addressLine}
                {detail.ward ? `, ${detail.ward}` : ''}
                {detail.province ? `, ${detail.province}` : ''}
              </p>
            )}
            <div className="vehicle-image-grid" style={{ marginTop: 12 }}>
              {(detail.documents ?? []).map((doc) => (
                <div key={doc.id} className="vehicle-image-card" style={{ aspectRatio: 'auto', padding: 8 }}>
                  <strong style={{ fontSize: 12 }}>{doc.documentType}</strong>
                  <div className="muted" style={{ fontSize: 11 }}>
                    {doc.documentNumber || t('common.emDash')} · {statusLabel(doc.verificationStatus)}
                  </div>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="admin-btn" onClick={() => setDetail(null)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

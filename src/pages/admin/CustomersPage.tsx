import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { resolveFileUrl } from '../../api/auth'
import {
  customerManagerApi,
  type CustomerDocumentDto,
  type CustomerProfileDto,
} from '../../api/admin'
import './admin.css'

function formatDate(value?: string | null) {
  if (!value) return '—'
  return value.slice(0, 10)
}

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
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({})
  const [reviewingId, setReviewingId] = useState<string | null>(null)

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

  async function openDetail(item: CustomerProfileDto) {
    try {
      setDetail(await customerManagerApi.getCustomer(token, item.id))
      setRejectReasons({})
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
    }
  }

  async function refreshDetail(customerId: string) {
    const next = await customerManagerApi.getCustomer(token, customerId)
    setDetail(next)
    await load()
  }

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

  async function reviewDoc(doc: CustomerDocumentDto, status: 'VERIFIED' | 'REJECTED') {
    if (!detail) return
    if (status === 'REJECTED' && !(rejectReasons[doc.id] ?? '').trim()) {
      setError(t('customerDocuments.rejectReasonRequired'))
      return
    }
    setReviewingId(doc.id)
    setError('')
    try {
      await customerManagerApi.reviewDocument(token, doc.id, {
        status,
        rejectionReason: status === 'REJECTED' ? rejectReasons[doc.id].trim() : undefined,
      })
      setSuccess(status === 'VERIFIED' ? t('customers.docApproved') : t('customers.docRejected'))
      await refreshDetail(detail.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveFailed'))
    } finally {
      setReviewingId(null)
    }
  }

  function statusLabel(status: string) {
    const key = `customers.verification.${status}`
    const translated = t(key)
    return translated === key ? status : translated
  }

  function docTypeLabel(type: string) {
    const key = `customerDocuments.types.${type}`
    const translated = t(key)
    return translated === key ? type : translated
  }

  function genderLabel(gender?: string | null) {
    if (!gender) return t('common.emDash')
    const key = `customers.gender.${gender}`
    const translated = t(key)
    return translated === key ? gender : translated
  }

  function openPreview(url?: string | null) {
    const resolved = resolveFileUrl(url)
    if (resolved) setPreviewUrl(resolved)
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
                          onClick={() => void openDetail(item)}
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

            <div className="customer-profile-grid">
              <div>
                <div className="muted">{t('common.email')}</div>
                <div>{detail.email}</div>
              </div>
              <div>
                <div className="muted">{t('customers.phone')}</div>
                <div>{detail.phoneNumber}</div>
              </div>
              <div>
                <div className="muted">{t('customers.dateOfBirth')}</div>
                <div>{formatDate(detail.dateOfBirth)}</div>
              </div>
              <div>
                <div className="muted">{t('customers.genderLabel')}</div>
                <div>{genderLabel(detail.gender)}</div>
              </div>
              <div>
                <div className="muted">{t('common.status')}</div>
                <div>{statusLabel(detail.verificationStatus)}</div>
              </div>
              <div className="full-span">
                <div className="muted">{t('customers.address')}</div>
                <div>
                  {[detail.addressLine, detail.ward, detail.province]
                    .filter(Boolean)
                    .join(', ') || t('common.emDash')}
                </div>
              </div>
              {detail.note && (
                <div className="full-span">
                  <div className="muted">{t('customers.note')}</div>
                  <div>{detail.note}</div>
                </div>
              )}
            </div>

            <h4 style={{ margin: '16px 0 8px' }}>{t('customers.documents')}</h4>
            {(detail.documents ?? []).length === 0 ? (
              <p className="muted">{t('customers.noDocuments')}</p>
            ) : (
              (detail.documents as CustomerDocumentDto[]).map((doc) => (
                <div key={doc.id} className="customer-doc-block">
                  <div className="customer-doc-block__head">
                    <strong>{docTypeLabel(doc.documentType)}</strong>
                    <span className="badge">{statusLabel(doc.verificationStatus)}</span>
                  </div>
                  <p className="muted" style={{ margin: '4px 0 10px' }}>
                    {t('customerDocuments.documentNumber')}:{' '}
                    {doc.documentNumber || t('common.emDash')}
                    {doc.issuedDate
                      ? ` · ${t('customers.issuedDate')}: ${formatDate(doc.issuedDate)}`
                      : ''}
                    {doc.expiredAt
                      ? ` · ${t('customers.expiredAt')}: ${formatDate(doc.expiredAt)}`
                      : ''}
                  </p>
                  {doc.rejectionReason && (
                    <p className="admin-msg error" style={{ marginBottom: 8 }}>
                      {doc.rejectionReason}
                    </p>
                  )}
                  <div className="doc-preview-grid">
                    {doc.frontImageUrl ? (
                      <button
                        type="button"
                        className="doc-preview-card"
                        onClick={() => openPreview(doc.frontImageUrl)}
                      >
                        <img
                          src={resolveFileUrl(doc.frontImageUrl) ?? ''}
                          alt={t('customerDocuments.front')}
                        />
                        <span className="image-badge">{t('customerDocuments.front')}</span>
                      </button>
                    ) : (
                      <div className="doc-preview-empty">{t('customers.noFrontImage')}</div>
                    )}
                    {doc.backImageUrl ? (
                      <button
                        type="button"
                        className="doc-preview-card"
                        onClick={() => openPreview(doc.backImageUrl)}
                      >
                        <img
                          src={resolveFileUrl(doc.backImageUrl) ?? ''}
                          alt={t('customerDocuments.back')}
                        />
                        <span className="image-badge">{t('customerDocuments.back')}</span>
                      </button>
                    ) : (
                      <div className="doc-preview-empty">{t('customers.noBackImage')}</div>
                    )}
                  </div>

                  {doc.verificationStatus === 'PENDING' && (
                    <div className="customer-doc-review">
                      <textarea
                        value={rejectReasons[doc.id] ?? ''}
                        onChange={(e) =>
                          setRejectReasons((prev) => ({ ...prev, [doc.id]: e.target.value }))
                        }
                        placeholder={t('customers.rejectReasonPlaceholder')}
                        rows={2}
                      />
                      <div className="row-actions">
                        <button
                          type="button"
                          className="admin-btn primary"
                          disabled={reviewingId === doc.id}
                          onClick={() => void reviewDoc(doc, 'VERIFIED')}
                        >
                          {t('customers.approveDoc')}
                        </button>
                        <button
                          type="button"
                          className="admin-btn danger"
                          disabled={reviewingId === doc.id}
                          onClick={() => void reviewDoc(doc, 'REJECTED')}
                        >
                          {t('customers.rejectDoc')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}

            <div className="modal-actions">
              <button type="button" className="admin-btn" onClick={() => setDetail(null)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {previewUrl && (
        <div
          className="admin-modal-backdrop image-lightbox"
          onClick={() => setPreviewUrl(null)}
          role="presentation"
        >
          <img src={previewUrl} alt="" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  )
}

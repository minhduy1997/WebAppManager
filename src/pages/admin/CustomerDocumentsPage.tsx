import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { useOpsNotifications } from '../../context/OpsNotificationsContext'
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

export function CustomerDocumentsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { refresh: refreshNotifications } = useOpsNotifications()
  const [items, setItems] = useState<CustomerDocumentDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selected, setSelected] = useState<CustomerDocumentDto | null>(null)
  const [customer, setCustomer] = useState<CustomerProfileDto | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const token = user!.token

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await customerManagerApi.getPendingDocuments(token))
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

  async function openReview(item: CustomerDocumentDto) {
    setSelected(item)
    setRejectReason('')
    setError('')
    setCustomer(null)
    try {
      setCustomer(await customerManagerApi.getCustomer(token, item.customerId))
    } catch {
      /* profile optional for review */
    }
  }

  async function review(status: 'VERIFIED' | 'REJECTED') {
    if (!selected) return
    if (status === 'REJECTED' && !rejectReason.trim()) {
      setError(t('customerDocuments.rejectReasonRequired'))
      return
    }
    setSaving(true)
    setError('')
    try {
      await customerManagerApi.reviewDocument(token, selected.id, {
        status,
        rejectionReason: status === 'REJECTED' ? rejectReason.trim() : undefined,
      })
      setSuccess(
        status === 'VERIFIED'
          ? t('customerDocuments.approved')
          : t('customerDocuments.rejected'),
      )
      setSelected(null)
      setCustomer(null)
      setRejectReason('')
      await load()
      await refreshNotifications()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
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

  function statusLabel(status: string) {
    const key = `customers.verification.${status}`
    const translated = t(key)
    return translated === key ? status : translated
  }

  return (
    <div className="admin-page">
      <h2>{t('customerDocuments.title')}</h2>
      <p className="subtitle">{t('customerDocuments.subtitle')}</p>

      {error && !selected && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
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
                <th>{t('customerDocuments.documentType')}</th>
                <th>{t('customerDocuments.documentNumber')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6}>{t('customerDocuments.empty')}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <code>{item.customerCode}</code>
                    </td>
                    <td>{item.customerName}</td>
                    <td>{docTypeLabel(item.documentType)}</td>
                    <td>{item.documentNumber || t('common.emDash')}</td>
                    <td>
                      <span className="badge">{item.verificationStatus}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn primary"
                        onClick={() => void openReview(item)}
                      >
                        {t('customerDocuments.review')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal admin-modal-wide">
            <h3>
              {t('customerDocuments.reviewTitle')} — {selected.customerName}
            </h3>

            {customer && (
              <div className="customer-profile-grid" style={{ marginBottom: 14 }}>
                <div>
                  <div className="muted">{t('customers.code')}</div>
                  <div>
                    <code>{customer.customerCode}</code>
                  </div>
                </div>
                <div>
                  <div className="muted">{t('customers.phone')}</div>
                  <div>{customer.phoneNumber}</div>
                </div>
                <div>
                  <div className="muted">{t('common.email')}</div>
                  <div>{customer.email}</div>
                </div>
                <div>
                  <div className="muted">{t('customers.dateOfBirth')}</div>
                  <div>{formatDate(customer.dateOfBirth)}</div>
                </div>
                <div>
                  <div className="muted">{t('customers.genderLabel')}</div>
                  <div>{genderLabel(customer.gender)}</div>
                </div>
                <div>
                  <div className="muted">{t('common.status')}</div>
                  <div>{statusLabel(customer.verificationStatus)}</div>
                </div>
                <div className="full-span">
                  <div className="muted">{t('customers.address')}</div>
                  <div>
                    {[customer.addressLine, customer.ward, customer.province]
                      .filter(Boolean)
                      .join(', ') || t('common.emDash')}
                  </div>
                </div>
              </div>
            )}

            <p className="muted">
              {docTypeLabel(selected.documentType)} ·{' '}
              {selected.documentNumber || t('common.emDash')}
              {selected.issuedDate
                ? ` · ${t('customers.issuedDate')}: ${formatDate(selected.issuedDate)}`
                : ''}
              {selected.expiredAt
                ? ` · ${t('customers.expiredAt')}: ${formatDate(selected.expiredAt)}`
                : ''}
            </p>
            {error && <div className="admin-msg error">{error}</div>}

            <div className="doc-preview-grid">
              {selected.frontImageUrl ? (
                <button
                  type="button"
                  className="doc-preview-card"
                  onClick={() => setPreviewUrl(resolveFileUrl(selected.frontImageUrl))}
                >
                  <img
                    src={resolveFileUrl(selected.frontImageUrl) ?? ''}
                    alt={t('customerDocuments.front')}
                  />
                  <span className="image-badge">{t('customerDocuments.front')}</span>
                </button>
              ) : (
                <div className="doc-preview-empty">{t('customers.noFrontImage')}</div>
              )}
              {selected.backImageUrl ? (
                <button
                  type="button"
                  className="doc-preview-card"
                  onClick={() => setPreviewUrl(resolveFileUrl(selected.backImageUrl))}
                >
                  <img
                    src={resolveFileUrl(selected.backImageUrl) ?? ''}
                    alt={t('customerDocuments.back')}
                  />
                  <span className="image-badge">{t('customerDocuments.back')}</span>
                </button>
              ) : (
                <div className="doc-preview-empty">{t('customers.noBackImage')}</div>
              )}
            </div>

            <label className="full-span" style={{ display: 'block', marginTop: 12 }}>
              {t('customerDocuments.rejectReason')}
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('customerDocuments.rejectReasonPlaceholder')}
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="admin-btn primary"
                disabled={saving}
                onClick={() => void review('VERIFIED')}
              >
                {t('customerDocuments.approve')}
              </button>
              <button
                type="button"
                className="admin-btn danger"
                disabled={saving}
                onClick={() => void review('REJECTED')}
              >
                {t('customerDocuments.reject')}
              </button>
              <button
                type="button"
                className="admin-btn"
                onClick={() => {
                  setSelected(null)
                  setCustomer(null)
                }}
              >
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

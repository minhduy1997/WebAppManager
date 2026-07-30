import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { resolveFileUrl } from '../../api/auth'
import { customerManagerApi, type CustomerDocumentDto } from '../../api/admin'
import './admin.css'

export function CustomerDocumentsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [items, setItems] = useState<CustomerDocumentDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selected, setSelected] = useState<CustomerDocumentDto | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [saving, setSaving] = useState(false)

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
      setRejectReason('')
      await load()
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
                        onClick={() => {
                          setSelected(item)
                          setRejectReason('')
                          setError('')
                        }}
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
            <p className="muted">
              {docTypeLabel(selected.documentType)} · {selected.documentNumber || t('common.emDash')}
              {selected.expiredAt ? ` · exp ${selected.expiredAt}` : ''}
            </p>
            {error && <div className="admin-msg error">{error}</div>}

            <div className="vehicle-image-grid">
              {selected.frontImageUrl && (
                <a
                  className="vehicle-image-card"
                  href={resolveFileUrl(selected.frontImageUrl) ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    src={resolveFileUrl(selected.frontImageUrl) ?? ''}
                    alt={t('customerDocuments.front')}
                  />
                  <span className="image-badge">{t('customerDocuments.front')}</span>
                </a>
              )}
              {selected.backImageUrl && (
                <a
                  className="vehicle-image-card"
                  href={resolveFileUrl(selected.backImageUrl) ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    src={resolveFileUrl(selected.backImageUrl) ?? ''}
                    alt={t('customerDocuments.back')}
                  />
                  <span className="image-badge">{t('customerDocuments.back')}</span>
                </a>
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
              <button type="button" className="admin-btn" onClick={() => setSelected(null)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

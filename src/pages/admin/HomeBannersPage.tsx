import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { resolveFileUrl } from '../../api/auth'
import { homeBannerApi, type HomeBannerDto, type HomeBannerRequest } from '../../api/admin'
import './admin.css'

const emptyForm: HomeBannerRequest = {
  title: '',
  subtitle: '',
  linkUrl: '',
  sortOrder: 0,
  isActive: true,
}

export function HomeBannersPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const token = user!.token
  const fileRef = useRef<HTMLInputElement>(null)
  const uploadTargetId = useRef<string | null>(null)

  const [items, setItems] = useState<HomeBannerDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<HomeBannerDto | null>(null)
  const [form, setForm] = useState<HomeBannerRequest>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await homeBannerApi.getAll(token))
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
    const nextOrder = items.length === 0 ? 0 : Math.max(...items.map((x) => x.sortOrder)) + 1
    setEditing(null)
    setForm({ ...emptyForm, sortOrder: nextOrder })
    setModal(true)
    setError('')
    setSuccess('')
  }

  function openEdit(item: HomeBannerDto) {
    setEditing(item)
    setForm({
      title: item.title ?? '',
      subtitle: item.subtitle ?? '',
      linkUrl: item.linkUrl ?? '',
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    })
    setModal(true)
    setError('')
    setSuccess('')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const body: HomeBannerRequest = {
        title: form.title?.trim() || null,
        subtitle: form.subtitle?.trim() || null,
        linkUrl: form.linkUrl?.trim() || null,
        sortOrder: form.sortOrder,
        isActive: form.isActive,
      }
      if (editing) {
        await homeBannerApi.update(token, editing.id, body)
        setSuccess(t('homeBanners.updated'))
      } else {
        await homeBannerApi.create(token, body)
        setSuccess(t('homeBanners.created'))
      }
      setModal(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(item: HomeBannerDto) {
    if (!confirm(t('homeBanners.confirmDelete'))) return
    setError('')
    try {
      await homeBannerApi.delete(token, item.id)
      setSuccess(t('homeBanners.deleted'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.deleteFailed'))
    }
  }

  function triggerUpload(id: string) {
    uploadTargetId.current = id
    fileRef.current?.click()
  }

  async function onFileSelected(file: File | undefined) {
    const id = uploadTargetId.current
    uploadTargetId.current = null
    if (!id || !file) return

    setUploading(true)
    setError('')
    try {
      await homeBannerApi.uploadImage(token, id, file)
      setSuccess(t('homeBanners.imageUploaded'))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('homeBanners.uploadFailed'))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="admin-page">
      <h2>{t('homeBanners.title')}</h2>
      <p className="subtitle">{t('homeBanners.subtitle')}</p>

      {error && <div className="admin-msg error">{error}</div>}
      {success && <div className="admin-msg ok">{success}</div>}

      <div className="admin-toolbar">
        <button type="button" className="admin-btn primary" onClick={openCreate}>
          {t('homeBanners.add')}
        </button>
        <button type="button" className="admin-btn" onClick={() => void load()} disabled={loading || uploading}>
          {t('common.refresh')}
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(e) => void onFileSelected(e.target.files?.[0])}
      />

      <div className="admin-table-wrap">
        {loading ? (
          <p style={{ padding: 16 }}>{t('common.loading')}</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t('homeBanners.preview')}</th>
                <th>{t('homeBanners.slideTitle')}</th>
                <th>{t('common.status')}</th>
                <th>{t('homeBanners.sortOrder')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5}>{t('homeBanners.empty')}</td>
                </tr>
              ) : (
                items.map((item) => {
                  const src = resolveFileUrl(item.imageUrl)
                  return (
                    <tr key={item.id}>
                      <td>
                        {src ? (
                          <img
                            src={src}
                            alt=""
                            className="home-banner-thumb"
                          />
                        ) : (
                          <span className="muted">{t('homeBanners.noImage')}</span>
                        )}
                      </td>
                      <td>
                        <div>{item.title || t('common.emDash')}</div>
                        {item.subtitle && <div className="muted">{item.subtitle}</div>}
                      </td>
                      <td>{item.isActive ? t('common.active') : t('common.inactive')}</td>
                      <td>{item.sortOrder}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="admin-btn" onClick={() => openEdit(item)}>
                            {t('common.edit')}
                          </button>
                          <button
                            type="button"
                            className="admin-btn"
                            disabled={uploading}
                            onClick={() => triggerUpload(item.id)}
                          >
                            {t('homeBanners.upload')}
                          </button>
                          <button type="button" className="admin-btn danger" onClick={() => void onDelete(item)}>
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
        <div className="admin-modal-backdrop" onClick={() => setModal(false)} role="presentation">
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? t('homeBanners.editTitle') : t('homeBanners.addTitle')}</h3>
            <form className="admin-form" onSubmit={(e) => void onSubmit(e)}>
              <label>
                {t('homeBanners.slideTitle')}
                <input
                  value={form.title ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder={t('homeBanners.titlePlaceholder')}
                />
              </label>
              <label>
                {t('homeBanners.slideSubtitle')}
                <textarea
                  rows={3}
                  value={form.subtitle ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                  placeholder={t('homeBanners.subtitlePlaceholder')}
                />
              </label>
              <label>
                {t('homeBanners.linkUrl')}
                <input
                  value={form.linkUrl ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))}
                  placeholder="#search hoặc https://..."
                />
              </label>
              <label>
                {t('homeBanners.sortOrder')}
                <input
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))}
                />
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                {t('common.active')}
              </label>
              <div className="row-actions" style={{ marginTop: 16 }}>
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

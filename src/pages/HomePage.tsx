import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { opsDashboardApi, type OpsDashboard } from '../api/admin'
import { displayName } from '../utils/userDisplay'
import './admin/admin.css'
import './HomePage.css'

function formatMoney(n: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n)
}

function monthInputValue(year: number, month: number) {
  return `${year}-${String(month).padStart(2, '0')}`
}

function parseMonthInput(value: string) {
  const [y, m] = value.split('-').map(Number)
  return { year: y, month: m }
}

function monthLabel(year: number, month: number) {
  return `${String(month).padStart(2, '0')}/${year}`
}

function isOpsUser(roles: string[]) {
  return roles.some((r) => r === 'Admin' || r === 'Staff')
}

export function HomePage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const now = new Date()
  const [monthValue, setMonthValue] = useState(
    monthInputValue(now.getFullYear(), now.getMonth() + 1),
  )
  const [dashboard, setDashboard] = useState<OpsDashboard | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const showDashboard = user != null && isOpsUser(user.roles)

  const load = useCallback(async () => {
    if (!user?.token || !showDashboard) return
    const { year, month } = parseMonthInput(monthValue)
    setLoading(true)
    setError('')
    try {
      setDashboard(await opsDashboardApi.getDashboard(user.token, year, month))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.loadFailed'))
      setDashboard(null)
    } finally {
      setLoading(false)
    }
  }, [user?.token, showDashboard, monthValue, t])

  useEffect(() => {
    void load()
  }, [load])

  const selected = dashboard?.selectedMonth
  const maxRevenue = useMemo(() => {
    if (!dashboard?.recentMonths.length) return 1
    return Math.max(1, ...dashboard.recentMonths.map((x) => x.totalRevenue))
  }, [dashboard])

  return (
    <div className="home-page">
      <header className="home-page__intro">
        <div>
          <h2>{t('home.welcome')}, {user ? displayName(user.email, user.fullName) : ''}</h2>
          <p className="home-page__meta muted">
            {user?.roles.join(', ') || t('common.user')}
          </p>
        </div>
      </header>

      {showDashboard ? (
        <section className="home-dashboard">
          <div className="home-dashboard__toolbar">
            <h3>{t('home.dashboardTitle')}</h3>
            <label className="home-dashboard__month">
              <span className="muted">{t('home.selectMonth')}</span>
              <input
                type="month"
                value={monthValue}
                onChange={(e) => setMonthValue(e.target.value)}
              />
            </label>
          </div>

          {error && <div className="admin-msg error">{error}</div>}
          {loading && !dashboard && <p className="muted">{t('common.loading')}</p>}

          {selected && (
            <>
              <p className="home-dashboard__period muted">
                {t('home.periodLabel', {
                  period: monthLabel(selected.year, selected.month),
                })}
              </p>

              <div className="home-dashboard__cards">
                <article className="home-stat-card home-stat-card--primary">
                  <span className="home-stat-card__label">{t('home.totalRevenue')}</span>
                  <strong className="home-stat-card__value">
                    {formatMoney(selected.totalRevenue)}
                  </strong>
                  <span className="home-stat-card__hint">{t('home.revenueHint')}</span>
                </article>

                <article className="home-stat-card">
                  <span className="home-stat-card__label">{t('home.completedTrips')}</span>
                  <strong className="home-stat-card__value">{selected.completedTrips}</strong>
                  <span className="home-stat-card__hint">{t('home.completedTripsHint')}</span>
                </article>

                <article className="home-stat-card">
                  <span className="home-stat-card__label">{t('home.newBookings')}</span>
                  <strong className="home-stat-card__value">{selected.newBookings}</strong>
                </article>

                <article className="home-stat-card">
                  <span className="home-stat-card__label">{t('home.cancelledBookings')}</span>
                  <strong className="home-stat-card__value">{selected.cancelledBookings}</strong>
                </article>
              </div>

              {dashboard.recentMonths.length > 0 && (
                <div className="home-dashboard__chart">
                  <h4>{t('home.revenueTrend')}</h4>
                  <div className="home-chart" role="img" aria-label={t('home.revenueTrend')}>
                    {dashboard.recentMonths.map((item) => {
                      const height = Math.max(8, (item.totalRevenue / maxRevenue) * 100)
                      const active =
                        item.year === selected.year && item.month === selected.month
                      return (
                        <div key={`${item.year}-${item.month}`} className="home-chart__col">
                          <div
                            className={`home-chart__bar${active ? ' home-chart__bar--active' : ''}`}
                            style={{ height: `${height}%` }}
                            title={`${monthLabel(item.year, item.month)}: ${formatMoney(item.totalRevenue)}`}
                          />
                          <span className="home-chart__label">{String(item.month).padStart(2, '0')}</span>
                          <span className="home-chart__count">{item.completedTrips}</span>
                        </div>
                      )
                    })}
                  </div>
                  <p className="muted home-chart__legend">{t('home.chartLegend')}</p>
                </div>
              )}

              <div className="home-dashboard__links">
                <Link to="/ops/bookings" className="admin-btn primary">
                  {t('home.viewBookings')}
                </Link>
              </div>
            </>
          )}
        </section>
      ) : (
        <div className="home-page__basic">
          <p>{t('home.signedInAs')} <strong>{user ? displayName(user.email, user.fullName) : ''}</strong></p>
          <p>{t('home.email')} <strong>{user?.email}</strong></p>
          <p>{t('home.role')} <strong>{user?.roles.join(', ') || t('common.user')}</strong></p>
        </div>
      )}
    </div>
  )
}

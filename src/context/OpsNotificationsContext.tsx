import {

  createContext,

  useCallback,

  useContext,

  useEffect,

  useRef,

  useState,

  type ReactNode,

} from 'react'

import type { HubConnection } from '@microsoft/signalr'

import { useAuth } from './AuthContext'

import { opsNotificationsApi, type OpsPendingSummary } from '../api/admin'

import {

  createOpsNotificationConnection,

  startOpsNotificationConnection,

} from '../api/opsNotificationHub'



const FALLBACK_POLL_MS = 5 * 60_000

const NOTIFY_KEY = 'webapp_ops_notify'



type OpsNotificationsContextValue = {

  summary: OpsPendingSummary | null

  loading: boolean

  liveConnected: boolean

  refresh: () => Promise<void>

  browserNotifyEnabled: boolean

  setBrowserNotifyEnabled: (enabled: boolean) => void

}



const OpsNotificationsContext = createContext<OpsNotificationsContextValue | null>(null)



function canUseBrowserNotify() {

  return typeof window !== 'undefined' && 'Notification' in window

}



function readNotifyPref(): boolean {

  try {

    return localStorage.getItem(NOTIFY_KEY) === '1'

  } catch {

    return false

  }

}



function writeNotifyPref(enabled: boolean) {

  try {

    localStorage.setItem(NOTIFY_KEY, enabled ? '1' : '0')

  } catch {

    /* ignore */

  }

}



function isStaffOrAdmin(roles: string[]) {

  return roles.some((r) => r === 'Admin' || r === 'Staff')

}



function notifyBrowser(summary: OpsPendingSummary) {

  if (!canUseBrowserNotify() || Notification.permission !== 'granted') return

  const lines: string[] = []

  if (summary.bookingsDepositToConfirm > 0) {

    lines.push(`${summary.bookingsDepositToConfirm} đơn chờ xác nhận cọc`)

  }

  if (summary.bookingsNew > 0) {

    lines.push(`${summary.bookingsNew} đơn mới chờ cọc`)

  }

  if (summary.customerDocumentsPending > 0) {

    lines.push(`${summary.customerDocumentsPending} giấy tờ cần duyệt`)

  }

  if (summary.returnsToConfirm > 0) {

    lines.push(`${summary.returnsToConfirm} chuyến chờ hoàn thành quyết toán`)

  }

  if (lines.length === 0) return



  try {

    new Notification('My Drive — cần xử lý', {

      body: lines.join('\n'),

      tag: 'ops-pending',

    })

  } catch {

    /* ignore */

  }

}



export function OpsNotificationsProvider({ children }: { children: ReactNode }) {

  const { user } = useAuth()

  const [summary, setSummary] = useState<OpsPendingSummary | null>(null)

  const [loading, setLoading] = useState(false)

  const [liveConnected, setLiveConnected] = useState(false)

  const [browserNotifyEnabled, setBrowserNotifyEnabledState] = useState(readNotifyPref)

  const prevTotalRef = useRef<number | null>(null)

  const hubRef = useRef<HubConnection | null>(null)



  const applySummary = useCallback(

    (next: OpsPendingSummary, fromPush = false) => {

      setSummary(next)



      const prev = prevTotalRef.current

      if (

        prev != null &&

        next.total > prev &&

        browserNotifyEnabled &&

        (fromPush || document.hidden)

      ) {

        notifyBrowser(next)

      }

      prevTotalRef.current = next.total

    },

    [browserNotifyEnabled],

  )



  const refresh = useCallback(async () => {

    if (!user?.token || !isStaffOrAdmin(user.roles)) {

      setSummary(null)

      return

    }

    setLoading(true)

    try {

      applySummary(await opsNotificationsApi.getPendingSummary(user.token))

    } catch {

      /* keep last summary on transient errors */

    } finally {

      setLoading(false)

    }

  }, [user?.token, user?.roles, applySummary])



  useEffect(() => {

    void refresh()

    if (!user?.token || !isStaffOrAdmin(user.roles)) return



    const timer = window.setInterval(() => void refresh(), FALLBACK_POLL_MS)

    return () => window.clearInterval(timer)

  }, [refresh, user?.token, user?.roles])



  useEffect(() => {

    if (!user?.token || !isStaffOrAdmin(user.roles)) {

      setLiveConnected(false)

      return

    }



    let cancelled = false

    const connection = createOpsNotificationConnection(user.token)

    hubRef.current = connection



    connection.onreconnected(() => {

      if (!cancelled) setLiveConnected(true)

    })

    connection.onclose(() => {

      if (!cancelled) setLiveConnected(false)

    })



    void (async () => {

      try {

        await startOpsNotificationConnection(connection, (next) => {

          if (!cancelled) applySummary(next, true)

        })

        if (!cancelled) setLiveConnected(true)

      } catch {

        if (!cancelled) setLiveConnected(false)

      }

    })()



    return () => {

      cancelled = true

      setLiveConnected(false)

      void connection.stop()

      hubRef.current = null

    }

  }, [user?.token, user?.roles, applySummary])



  useEffect(() => {

    if (!user?.token || !isStaffOrAdmin(user.roles)) return

    function onFocus() {

      void refresh()

    }

    window.addEventListener('focus', onFocus)

    return () => window.removeEventListener('focus', onFocus)

  }, [refresh, user?.token, user?.roles])



  async function setBrowserNotifyEnabled(enabled: boolean) {

    if (enabled && canUseBrowserNotify() && Notification.permission === 'default') {

      const result = await Notification.requestPermission()

      if (result !== 'granted') {

        setBrowserNotifyEnabledState(false)

        writeNotifyPref(false)

        return

      }

    }

    if (enabled && canUseBrowserNotify() && Notification.permission === 'denied') {

      setBrowserNotifyEnabledState(false)

      writeNotifyPref(false)

      return

    }

    setBrowserNotifyEnabledState(enabled)

    writeNotifyPref(enabled)

  }



  return (

    <OpsNotificationsContext.Provider

      value={{

        summary,

        loading,

        liveConnected,

        refresh,

        browserNotifyEnabled,

        setBrowserNotifyEnabled,

      }}

    >

      {children}

    </OpsNotificationsContext.Provider>

  )

}



export function useOpsNotifications() {

  const ctx = useContext(OpsNotificationsContext)

  if (!ctx) {

    throw new Error('useOpsNotifications must be used within OpsNotificationsProvider')

  }

  return ctx

}



export function badgeCountForPath(path: string, summary: OpsPendingSummary | null): number {

  if (!summary) return 0

  if (path === '/ops/bookings') {

    return summary.bookingsDepositToConfirm + summary.bookingsNew + summary.returnsToConfirm

  }

  if (path === '/ops/customer-documents') return summary.customerDocumentsPending

  return 0

}



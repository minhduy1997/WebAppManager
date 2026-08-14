import * as signalR from '@microsoft/signalr'
import { API_BASE_URL } from './admin'
import type { OpsPendingSummary } from './admin'

export const OPS_PENDING_SUMMARY_EVENT = 'PendingSummaryUpdated'

export function createOpsNotificationConnection(token: string) {
  return new signalR.HubConnectionBuilder()
    .withUrl(`${API_BASE_URL}/hubs/ops-notifications`, {
      accessTokenFactory: () => token,
      withCredentials: true,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(signalR.LogLevel.Warning)
    .build()
}

export type OpsSummaryHandler = (summary: OpsPendingSummary) => void

export async function startOpsNotificationConnection(
  connection: signalR.HubConnection,
  onSummary: OpsSummaryHandler,
) {
  connection.on(OPS_PENDING_SUMMARY_EVENT, onSummary)
  await connection.start()
}

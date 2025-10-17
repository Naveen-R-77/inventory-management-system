import { EventEmitter } from "events"

// Singleton Event Bus for server runtime
class NotificationBus extends EventEmitter {}
class SalesBus extends EventEmitter {}

const globalForBus = globalThis as unknown as {
  __notificationBus?: NotificationBus
  __salesBus?: SalesBus
}

export const notificationBus: NotificationBus = globalForBus.__notificationBus ?? new NotificationBus()
export const salesBus: SalesBus = globalForBus.__salesBus ?? new SalesBus()

if (!globalForBus.__notificationBus) {
  globalForBus.__notificationBus = notificationBus
}
if (!globalForBus.__salesBus) {
  globalForBus.__salesBus = salesBus
}

export type NotificationEvent =
  | { type: "created"; payload: any }
  | { type: "updated"; payload: any }
  | { type: "deleted"; payload: { id: string } }

export function emitNotificationEvent(event: NotificationEvent) {
  notificationBus.emit("notification", event)
}

export function subscribeNotifications(handler: (event: NotificationEvent) => void) {
  notificationBus.on("notification", handler)
  return () => notificationBus.off("notification", handler)
}

export type SaleEvent = { type: "created"; payload: any }

export function emitSaleEvent(event: SaleEvent) {
  salesBus.emit("sale", event)
}

export function subscribeSales(handler: (event: SaleEvent) => void) {
  salesBus.on("sale", handler)
  return () => salesBus.off("sale", handler)
}

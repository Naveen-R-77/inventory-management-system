import { NextResponse } from "next/server"
import { emitNotificationEvent, subscribeNotifications } from "@/lib/event-bus"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()
      let closed = false

      const safeEnqueue = (chunk: string) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(chunk))
        } catch {
          // controller may already be closed
        }
      }

      // Send initial comment to establish connection
      safeEnqueue(": connected\n\n")

      const send = (data: unknown) => {
        safeEnqueue(`data: ${JSON.stringify(data)}\n\n`)
      }

      const unsubscribe = subscribeNotifications((event) => {
        send(event)
      })

      // Keep-alive ping every 25s
      const ping = setInterval(() => {
        safeEnqueue(": ping\n\n")
      }, 25000)

      const cleanup = () => {
        if (closed) return
        closed = true
        clearInterval(ping)
        try {
          unsubscribe()
        } catch {}
        try {
          // close stream
          // @ts-ignore
          controller.close?.()
        } catch {}
      }

      // Close on client abort
      request.signal.addEventListener("abort", cleanup)

      // Also provide cancel handler
      // Note: cancel is called when consumer cancels the stream
      // We rely on controller.close via cleanup
      // cleanup will guard multiple calls
      // no-op body here; cancel handled below
      // but some runtimes call cancel() method, so we mirror cleanup there
      ;(controller as any)._cleanup = cleanup
    },
    cancel(reason) {
      // Attempt to call cleanup attached in start
      try {
        // @ts-ignore
        this?.controller?._cleanup?.()
      } catch {}
    },
  })

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // for some proxies
    },
  })
}

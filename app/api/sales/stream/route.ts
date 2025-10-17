import { NextResponse } from "next/server"
import { subscribeSales } from "@/lib/event-bus"

export const runtime = "nodejs"

export async function GET() {
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()

      // initial comment
      controller.enqueue(encoder.encode(": connected\n\n"))

      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      const unsubscribe = subscribeSales((event) => {
        send(event)
      })

      const ping = setInterval(() => {
        controller.enqueue(encoder.encode(": ping\n\n"))
      }, 25000)

      // @ts-ignore
      controller.signal?.addEventListener?.("abort", () => {
        clearInterval(ping)
        unsubscribe()
      })
    },
  })

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}

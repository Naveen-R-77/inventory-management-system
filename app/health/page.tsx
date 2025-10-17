"use client"

import { useEffect, useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface HealthResponse {
  ok: boolean
  mongo: {
    connected: boolean
    dbName?: string
    requiredCollections?: string[]
    missingCollections?: string[]
    counts?: Record<string, number | null>
  }
  elapsedMs: number
  timestamp: string
  error?: string
}

export default function HealthPage() {
  const [data, setData] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/health`, { cache: "no-store" })
        const json = (await res.json()) as HealthResponse
        setData(json)
        if (!json.ok) setError(json.error || "Health check failed")
      } catch (e: any) {
        setError(e?.message || "Failed to load health status")
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [])

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-4">System Health</h1>

      <Card>
        <CardHeader>
          <CardTitle>MongoDB Connectivity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && <div>Checking...</div>}
          {!loading && error && (
            <div className="text-red-600">
              <p className="font-medium">Error</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!loading && data && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span>Status:</span>
                {data.mongo.connected ? (
                  <Badge variant="default">Connected</Badge>
                ) : (
                  <Badge variant="destructive">Disconnected</Badge>
                )}
              </div>
              {data.mongo.dbName && (
                <div>
                  <span className="font-medium">Database:</span> {data.mongo.dbName}
                </div>
              )}
              {data.mongo.requiredCollections && (
                <div>
                  <span className="font-medium">Required Collections:</span>
                  <div className="mt-1 text-sm">{data.mongo.requiredCollections.join(", ")}</div>
                </div>
              )}
              {data.mongo.missingCollections && data.mongo.missingCollections.length > 0 && (
                <div className="text-orange-600">
                  <span className="font-medium">Missing Collections:</span>
                  <div className="mt-1 text-sm">{data.mongo.missingCollections.join(", ")}</div>
                </div>
              )}
              {data.mongo.counts && (
                <div>
                  <span className="font-medium">Sample Counts:</span>
                  <div className="mt-1 text-sm">
                    {Object.entries(data.mongo.counts).map(([k, v]) => (
                      <div key={k}>
                        {k}: {v ?? "-"}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="text-xs text-muted-foreground">Checked at: {new Date(data.timestamp).toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">Elapsed: {data.elapsedMs} ms</div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

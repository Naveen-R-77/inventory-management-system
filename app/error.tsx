"use client"

import { useEffect } from "react"

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("App error:", error)
  }, [error])

  return (
    <html>
      <body>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 560, width: "100%", fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu" }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Something went wrong</h1>
            <p style={{ color: "#555", marginBottom: 16 }}>
              An unexpected error occurred. Try refreshing the page. If the problem persists, click the button below to
              reset the app state.
            </p>
            <button
              onClick={reset}
              style={{
                background: "black",
                color: "white",
                padding: "10px 14px",
                borderRadius: 8,
              }}
            >
              Try again
            </button>
            {process.env.NODE_ENV !== "production" && (
              <pre style={{ marginTop: 16, padding: 12, background: "#f7f7f7", borderRadius: 8, whiteSpace: "pre-wrap" }}>
                {error.message}
                {error?.digest ? `\n\nDigest: ${error.digest}` : ""}
              </pre>
            )}
          </div>
        </div>
      </body>
    </html>
  )
}

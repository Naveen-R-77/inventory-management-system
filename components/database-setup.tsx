"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Database, Play, CheckCircle, AlertCircle, FileText } from "lucide-react"

export function DatabaseSetup() {
  const [executingScript, setExecutingScript] = useState<string | null>(null)
  const [executedScripts, setExecutedScripts] = useState<string[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

  const scripts = [
    {
      name: "01-create-tables.sql",
      description: "Create all database tables and relationships",
      required: true,
    },
    {
      name: "02-create-rls-policies.sql",
      description: "Set up Row Level Security policies",
      required: true,
    },
    {
      name: "03-seed-sample-data.sql",
      description: "Add sample data for testing (optional)",
      required: false,
    },
  ]

  const executeScript = async (scriptName: string) => {
    setExecutingScript(scriptName)
    setErrors((prev) => ({ ...prev, [scriptName]: "" }))

    try {
      const response = await fetch(`/api/execute-script`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scriptName }),
      })

      const result = await response.json()

      if (result.success) {
        setExecutedScripts((prev) => [...prev, scriptName])
      } else {
        setErrors((prev) => ({ ...prev, [scriptName]: result.error }))
      }
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        [scriptName]: error instanceof Error ? error.message : "Unknown error",
      }))
    } finally {
      setExecutingScript(null)
    }
  }

  const getScriptStatus = (scriptName: string) => {
    if (executingScript === scriptName) return "executing"
    if (executedScripts.includes(scriptName)) return "completed"
    if (errors[scriptName]) return "error"
    return "pending"
  }

  const allRequiredCompleted = scripts.filter((s) => s.required).every((s) => executedScripts.includes(s.name))

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="text-center">
        <Database className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
        <h1 className="text-3xl font-bold text-balance mb-2">Database Setup Required</h1>
        <p className="text-muted-foreground text-pretty max-w-2xl mx-auto">
          Your supermarket system database needs to be initialized. Run the setup scripts below to create the necessary
          tables and configure your system.
        </p>
      </div>

      <div className="max-w-4xl mx-auto w-full space-y-4">
        {scripts.map((script) => {
          const status = getScriptStatus(script.name)

          return (
            <Card key={script.name} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <CardTitle className="text-lg">{script.name}</CardTitle>
                      <CardDescription>{script.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {script.required && <Badge variant="secondary">Required</Badge>}
                    {status === "completed" && <CheckCircle className="h-5 w-5 text-green-500" />}
                    {status === "error" && <AlertCircle className="h-5 w-5 text-red-500" />}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    {errors[script.name] && (
                      <Alert variant="destructive" className="mb-3">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{errors[script.name]}</AlertDescription>
                      </Alert>
                    )}
                  </div>

                  <Button
                    onClick={() => executeScript(script.name)}
                    disabled={executingScript !== null || status === "completed"}
                    variant={status === "completed" ? "outline" : "default"}
                    className="ml-4"
                  >
                    {executingScript === script.name && <Play className="h-4 w-4 mr-2 animate-spin" />}
                    {status === "completed" ? "Completed" : status === "error" ? "Retry" : "Execute"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {allRequiredCompleted && (
        <Alert className="max-w-4xl mx-auto">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Setup Complete!</strong> Your database is now ready. Refresh the page to access your supermarket
            system.
          </AlertDescription>
        </Alert>
      )}

      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Need Help?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              • The setup scripts are located in the <code>/scripts</code> folder
            </p>
            <p>• Required scripts must be executed in order</p>
            <p>• Sample data script is optional but recommended for testing</p>
            <p>• If you encounter errors, check your database connection and permissions</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

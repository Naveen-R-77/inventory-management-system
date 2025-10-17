export interface SendEmailParams {
  to: string
  subject: string
  text?: string
  html?: string
  // Optional variables to forward to EmailJS templates
  templateVars?: Record<string, string | number | boolean | null | undefined>
}

export async function sendEmail({ to, subject, text, html, templateVars }: SendEmailParams) {
  // EmailJS only
  const EMAILJS_SERVICE_ID = process.env.EMAILJS_SERVICE_ID
  const EMAILJS_TEMPLATE_ID = process.env.EMAILJS_TEMPLATE_ID
  const EMAILJS_PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY

  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
    throw new Error(
      "EmailJS not configured. Please set EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, and EMAILJS_PUBLIC_KEY in your environment."
    )
  }

  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      public_key: EMAILJS_PUBLIC_KEY,
      // Template variables you define in EmailJS dashboard
      template_params: {
        to_email: to,
        subject,
        message: html || text || "",
        to_name: to,
        ...(templateVars || {}),
      },
    }),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => "")
    throw new Error(`EmailJS request failed (${res.status}): ${body}`)
  }
  return { success: true, provider: "emailjs" }
}

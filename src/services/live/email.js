// Booking confirmation e-mails through EmailJS (https://www.emailjs.com, free plan: 200 e-mails a month).
// Works only when the three VITE_EMAILJS_* variables are set; otherwise it quietly does nothing.
const SERVICE = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const TEMPLATE = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

export const emailEnabled = Boolean(SERVICE && TEMPLATE && PUBLIC_KEY);

export async function sendEmail(params) {
  if (!emailEnabled) return false;
  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ service_id: SERVICE, template_id: TEMPLATE, user_id: PUBLIC_KEY, template_params: params }),
  });
  return response.ok;
}

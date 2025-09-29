// API endpoint for receiving webhooks from external services
import { createWebhookHandler } from "../webhook-handler.js"

// Create the webhook handler
const webhookHandler = createWebhookHandler()

// Export as API route handler
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  // Add CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*")
  res.setHeader("Access-Control-Allow-Methods", "POST")
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-webhook-secret")

  // Handle the webhook
  return webhookHandler(req, res)
}

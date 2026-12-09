export async function reportWebsiteIssue(input: {
  feature: string;
  message: string;
  status?: number;
  method?: string;
}) {
  try {
    await fetch("/api/monitoring/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        feature: input.feature,
        message: input.message.slice(0, 350),
        status: input.status,
        method: input.method,
        path: window.location.pathname,
      }),
      keepalive: true,
    });
  } catch {
    // Monitoring must never interrupt the customer's normal flow.
  }
}

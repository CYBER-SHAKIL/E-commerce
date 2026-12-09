import type { Instrumentation } from "next";
import { sendWebsiteAlert } from "./lib/telegram-monitor";

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error instanceof Error ? error : new Error("Unknown server-side exception");
  const path = String(request.path || "/").split("?")[0];
  const route = String(context.routePath || path);
  const feature = route.includes("/auth") ? "Account / Authentication"
    : route.includes("/tracking") ? "Order Tracking"
    : route.includes("/api/") ? "API"
    : route.includes("/admin") ? "Admin Dashboard"
    : route.includes("/checkout") ? "Checkout"
    : route.includes("/products") ? "Product Details"
    : "Website / Server";
  await sendWebsiteAlert({
    source: "server",
    feature,
    path: route || path,
    method: request.method,
    message: err.message || "Unhandled server error",
    digest: typeof (err as Error & { digest?: unknown }).digest === "string"
      ? (err as Error & { digest: string }).digest : undefined,
    routeType: context.routeType,
  });
};

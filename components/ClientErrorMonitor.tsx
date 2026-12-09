"use client";

import { useEffect } from "react";
import { reportWebsiteIssue } from "@/lib/monitoring-client";

function featureForPath(path: string) {
  if (path.startsWith("/auth")) return "Account / Login";
  if (path.startsWith("/tracking")) return "Order Tracking";
  if (path.startsWith("/admin")) return "Admin Dashboard";
  if (path.startsWith("/products")) return "Product Loading";
  if (path.startsWith("/cart")) return "Cart";
  if (path.startsWith("/checkout")) return "Checkout";
  return "Website JavaScript";
}

export default function ClientErrorMonitor() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      void reportWebsiteIssue({
        feature: featureForPath(window.location.pathname),
        message: event.message || "Uncaught browser error",
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      void reportWebsiteIssue({
        feature: featureForPath(window.location.pathname),
        message: reason instanceof Error ? reason.message : "Unhandled asynchronous operation failed",
      });
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}

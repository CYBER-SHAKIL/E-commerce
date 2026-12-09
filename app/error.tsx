"use client";

import { useEffect } from "react";
import { reportWebsiteIssue } from "@/lib/monitoring-client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    void reportWebsiteIssue({
      feature: "Website JavaScript",
      message: error.message || "A page rendering error occurred",
    });
  }, [error]);

  return (
    <main style={{ minHeight: "65vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
      <section>
        <h1 style={{ fontSize: 26, fontWeight: 700 }}>Something went wrong</h1>
        <p style={{ margin: "12px 0 20px" }}>সমস্যাটি আমাদের monitoring system-এ পাঠানোর চেষ্টা করা হয়েছে। আবার চেষ্টা করুন।</p>
        <button onClick={() => reset()} style={{ background: "#111", color: "#fff", padding: "12px 22px", borderRadius: 8 }}>Try again</button>
      </section>
    </main>
  );
}

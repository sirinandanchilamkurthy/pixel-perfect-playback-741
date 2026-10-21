import { createFileRoute } from "@tanstack/react-router";

import OperationsDashboard from "@/components/OperationsDashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Paytm AI Interview Operations Control Center" },
      {
        name: "description",
        content:
          "Manage interview calls, candidate profiles, IST scheduling, voice-agent settings, evaluations, and operations logs.",
      },
      { property: "og:title", content: "Paytm AI Interview Operations Control Center" },
      {
        property: "og:description",
        content:
          "Manage interview calls, candidate profiles, IST scheduling, voice-agent settings, evaluations, and operations logs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OperationsDashboard,
});
window.DEMO_STAGE_DIAGRAM = {
  canvas: {
    width: 1120,
    minColWidth: 270,
    minRowHeight: 210
  },
  stages: [
    { id: "input", name: "Input", orientation: "horizontal" },
    { id: "processing", name: "Processing", orientation: "horizontal" },
    { id: "storage", name: "Storage", orientation: "horizontal" },
    { id: "client", name: "Client", orientation: "vertical" },
    { id: "edge", name: "Edge", orientation: "vertical" },
    { id: "service", name: "Service", orientation: "vertical" }
  ],
  groups: [
    { id: "ui", name: "Web client", row: 0, column: 0 },
    { id: "delivery", name: "Static delivery", row: 0, column: 1 },
    { id: "api-edge", name: "API edge", row: 1, column: 1 },
    { id: "services", name: "Core services", row: 1, column: 2 },
    { id: "telemetry", name: "Telemetry", row: 2, column: 0 },
    { id: "cache", name: "Cache layer", row: 2, column: 1 },
    { id: "data", name: "Data stores", row: 2, column: 2 }
  ],
  components: [
    {
      id: "browser",
      name: "Browser",
      subtitle: "User session",
      group: "ui",
      color: "#2563eb",
      ref: "apps/storefront/browser",
      description: "Renders the storefront shell and captures user events. Colors indicate ownership; hover a node to inspect details.",
      meta: [
        { label: "Runtime", value: "SPA" },
        { label: "Owner", value: "Web team" }
      ],
      tabs: [
        {
          id: "events",
          label: "Events",
          items: ["page:view", "cart:add", "checkout:submit"]
        }
      ]
    },
    {
      id: "router",
      name: "Router",
      subtitle: "Client-side routes",
      group: "ui",
      color: "#3b82f6",
      description: "Resolves route changes and dispatches view requests to the API edge.",
      meta: [
        { label: "Strategy", value: "Code splitting" },
        { label: "Fallback", value: "App shell" }
      ]
    },
    {
      id: "cdn",
      name: "CDN",
      subtitle: "Static assets",
      group: "delivery",
      color: "#0d9488",
      description: "Serves compiled assets, fonts, and images from the nearest edge location.",
      meta: [
        { label: "Cache TTL", value: "1 hour" },
        { label: "Origin", value: "Storage bucket" }
      ],
      tabs: [
        {
          id: "cache-policy",
          label: "Cache policy",
          fields: {
            "HTML": "no-cache",
            "JS/CSS": "immutable, 1 year",
            "Images": "7 days"
          }
        }
      ]
    },
    {
      id: "gateway",
      name: "API Gateway",
      subtitle: "Request entry",
      group: "api-edge",
      color: "#7c3aed",
      description: "Terminates TLS, applies rate limits, and routes requests to core services.",
      meta: [
        { label: "Protocol", value: "HTTPS/JSON" },
        { label: "Timeout", value: "5s" }
      ]
    },
    {
      id: "auth",
      name: "Auth Middleware",
      subtitle: "Session validation",
      group: "api-edge",
      color: "#8b5cf6",
      description: "Validates tokens and attaches identity claims to downstream requests.",
      meta: [
        { label: "Issuer", value: "identity.example" },
        { label: "Clock skew", value: "30s" }
      ]
    },
    {
      id: "catalog",
      name: "Catalog Service",
      subtitle: "Products and pricing",
      group: "services",
      color: "#f59e0b",
      description: "Serves product details, pricing, and availability for storefront views.",
      meta: [
        { label: "Language", value: "Java" },
        { label: "Replicas", value: "2" }
      ]
    },
    {
      id: "orders",
      name: "Orders Service",
      subtitle: "Checkout domain",
      group: "services",
      color: "#ea580c",
      description: "Creates orders, calculates totals, and coordinates inventory reservation.",
      meta: [
        { label: "Language", value: "Java" },
        { label: "Replicas", value: "3" }
      ],
      tabs: [
        {
          id: "endpoints",
          label: "Endpoints",
          items: [
            { label: "POST /orders", value: "create order" },
            { label: "GET /orders/{id}", value: "read order" }
          ]
        },
        {
          id: "notes",
          label: "Notes",
          content: "Writes order events to the outbox table before publishing."
        }
      ]
    },
    {
      id: "cache",
      name: "Redis Cache",
      subtitle: "Hot read path",
      group: "cache",
      color: "#dc2626",
      description: "Caches product views and order summaries to reduce database load.",
      meta: [
        { label: "Eviction", value: "allkeys-lru" },
        { label: "Max memory", value: "2 GB" }
      ]
    },
    {
      id: "ordersDb",
      name: "Orders DB",
      subtitle: "Primary store",
      group: "data",
      color: "#16a34a",
      description: "Persists orders, line items, and outbox events.",
      meta: [
        { label: "Engine", value: "PostgreSQL" },
        { label: "Backup", value: "Hourly WAL" }
      ]
    },
    {
      id: "telemetry",
      name: "Telemetry",
      subtitle: "Traces and metrics",
      group: "telemetry",
      color: "#64748b",
      description: "Collects traces, structured logs, and metrics for all services.",
      meta: [
        { label: "Retention", value: "14 days" },
        { label: "Sampler", value: "10%" }
      ],
      tabs: [
        {
          id: "signals",
          label: "Signals",
          items: ["trace spans", "request latency", "error rate"]
        }
      ]
    }
  ],
  links: [
    { id: "browser-router", from: "browser", to: "router", label: "navigates" },
    { id: "browser-cdn", from: "browser", to: "cdn", label: "assets", color: "#0d9488" },
    { id: "router-gateway", from: "router", to: "gateway", label: "API calls" },
    { id: "gateway-auth", from: "gateway", to: "auth", label: "verify" },
    { id: "gateway-orders", from: "gateway", to: "orders", label: "checkout" },
    { id: "gateway-catalog", from: "gateway", to: "catalog", label: "catalog" },
    { id: "catalog-cache", from: "catalog", to: "cache", label: "hot reads" },
    { id: "orders-cache", from: "orders", to: "cache", label: "read/write" },
    { id: "orders-db", from: "orders", to: "ordersDb", label: "persist" },
    { id: "cache-db", from: "cache", to: "ordersDb", label: "fallback" },
    { id: "router-telemetry", from: "router", to: "telemetry", label: "page views" },
    { id: "cache-telemetry", from: "cache", to: "telemetry", label: "stats" }
  ],
  steps: [
    {
      id: "step-1",
      label: "User opens the storefront and loads static assets",
      components: ["browser", "cdn"],
      links: ["browser-cdn"]
    },
    {
      id: "step-2",
      label: "Router sends API calls to the edge gateway",
      components: ["router", "gateway"],
      links: ["browser-router", "router-gateway"]
    },
    {
      id: "step-3",
      label: "Gateway verifies the session through auth middleware",
      components: ["gateway", "auth"],
      links: ["gateway-auth"]
    },
    {
      id: "step-4",
      label: "Core services handle catalog and order requests",
      components: ["orders", "catalog", "cache"],
      links: ["gateway-orders", "gateway-catalog", "catalog-cache", "orders-cache"]
    },
    {
      id: "step-5",
      label: "Orders persist and telemetry records traffic",
      components: ["ordersDb", "telemetry"],
      links: ["orders-db", "cache-db", "cache-telemetry", "router-telemetry"]
    }
  ]
};

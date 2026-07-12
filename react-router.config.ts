import type { Config } from "@react-router/dev/config";

export default {
  // Rendered as an SPA: auth lives in the browser and the app talks to a
  // separate Laravel API, so there is nothing to server-render.
  ssr: false,
} satisfies Config;

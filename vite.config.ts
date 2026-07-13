import { reactRouter } from "@react-router/dev/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Netlify injects into process.env at build time; loadEnv also reads .env*.
  // Prefer process.env so Netlify UI vars always win over a local .env file.
  const fileEnv = loadEnv(mode, process.cwd(), "");
  const apiUrl = (
    process.env.VITE_API_URL ||
    process.env.API_URL ||
    fileEnv.VITE_API_URL ||
    ""
  ).trim();

  return {
    plugins: [reactRouter()],
    // Explicit define — avoids cases where Vite doesn't surface Netlify's
    // process.env into import.meta.env for the client bundle.
    define: {
      "import.meta.env.VITE_API_URL": JSON.stringify(apiUrl),
    },
  };
});

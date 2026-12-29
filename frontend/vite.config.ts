import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The browser only ever talks to this origin; /api is passed to the backend,
// so the session cookie stays first-party in development and on the server.
const proxy = { "/api": process.env.API_URL ?? "http://127.0.0.1:8000" };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: {
    proxy,
    port: Number(process.env.PORT ?? 4173),
    allowedHosts: [".up.railway.app"],
  },
});

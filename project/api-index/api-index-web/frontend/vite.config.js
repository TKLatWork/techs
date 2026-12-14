import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/api-index/",
  plugins: [react()],
  server: {
    port: 5175
  }
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/data-resource/",
  plugins: [react()],
  server: {
    port: 5175,
    proxy: {
      "/data-resource/api": "http://localhost:8080"
    }
  }
});

import type { NextConfig } from "next";
// Dockerfile đặt NEXT_OUTPUT_STANDALONE=1 để build bản tự chứa (server.js + node_modules tối thiểu, ảnh nhẹ, ít RAM).
// Railway vẫn build/chạy kiểu cũ (`next start`) nên không bật mặc định.
const config: NextConfig = {
  devIndicators: false,
  ...(process.env.NEXT_OUTPUT_STANDALONE === "1"
    ? { output: "standalone" as const }
    : {}),
};
export default config;

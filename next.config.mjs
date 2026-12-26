/** @type {import('next').NextConfig} */
const config = {
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }] },
      { source: "/", headers: [{ key: "X-Frame-Options", value: "DENY" }] },
    ];
  },
};

export default config;

const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true
  },
  webpack: (config) => {
    const stub = path.resolve(__dirname, "src/lib/firebaseStub.js");
    config.resolve.alias["firebase/database"] = stub;
    config.resolve.alias["firebase/auth"] = stub;
    config.resolve.alias["firebase/app"] = stub;
    return config;
  }
};

module.exports = nextConfig;

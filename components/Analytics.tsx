import Script from "next/script";

/**
 * Cloudflare Web Analytics: cookieless, so no consent banner is needed.
 * Renders nothing until NEXT_PUBLIC_CF_BEACON_TOKEN is set at build time
 * (Cloudflare dashboard → Analytics & Logs → Web Analytics → add site).
 */
export function Analytics() {
  const token = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN;
  if (!token) return null;
  return (
    <Script
      src="https://static.cloudflareinsights.com/beacon.min.js"
      strategy="afterInteractive"
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}

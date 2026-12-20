/**
 * DCSS servers whose files the app may fetch through /api/proxy. Shared by
 * the proxy route and by pages that decide whether a morgue link can open in
 * the /morgue viewer or must link to the raw file. Only DCSS-related servers
 * are listed, to prevent abuse of the proxy.
 */
export const ALLOWED_HOSTS: readonly string[] = [
  "crawl.akrasiac.org",
  "crawl.xtahua.com",
  "underhound.eu",
  "crawl.dcss.io",
  "cbro.berotato.org",
  "crawl.kelbi.org",
  "crawl.project357.org",
  "lazy-life.ddo.jp",
  "crawl.develz.org",
  "nemelex.cards",
  "roguelikes.gg",
];

/** True when the URL's host is an allowed host or a subdomain of one. */
export function isAllowedUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    return ALLOWED_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

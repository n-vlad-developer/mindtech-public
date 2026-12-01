import { useEffect } from "react";

/** Public origin for canonical links; the current origin when VITE_SITE_URL is not set. */
const siteOrigin = () => import.meta.env.VITE_SITE_URL || window.location.origin;

/** Absolute URL of a page path on the public site. */
export const pageUrl = (path: string) => siteOrigin() + path;

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.append(el);
  }
  el.content = content;
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.append(el);
  }
  el.href = href;
}

const JSON_LD_ID = "page-structured-data";

/**
 * Title, description, canonical URL and social tags of the current page; optional JSON-LD
 * (schema.org) that is removed when the page goes away.
 */
export function useDocumentMeta({
  title,
  description,
  path,
  structuredData,
  noindex = false,
}: {
  title: string;
  description: string;
  /** Canonical path, e.g. "/" or "/myata/" (panels like /cart are not separate pages). */
  path: string;
  structuredData?: object | null;
  /** Keep the page out of search results (e.g. a venue that does not exist). */
  noindex?: boolean;
}) {
  useEffect(() => {
    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    const url = pageUrl(path);
    setCanonical(url);
    setMeta("property", "og:url", url);
  }, [title, description, path]);

  useEffect(() => {
    if (!noindex) return;
    setMeta("name", "robots", "noindex");
    return () => document.head.querySelector('meta[name="robots"]')?.remove();
  }, [noindex]);

  const json = structuredData ? JSON.stringify(structuredData) : "";
  useEffect(() => {
    if (!json) return;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = JSON_LD_ID;
    script.textContent = json;
    document.getElementById(JSON_LD_ID)?.remove();
    document.head.append(script);
    return () => script.remove();
  }, [json]);
}

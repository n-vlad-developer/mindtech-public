import { appConfig } from "../config/app.config";
import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { useEffect, useState } from "react";
import { CommerceProvider } from "../components/commerce/CommerceProvider";
import { MenuPage } from "../pages/MenuPage";
import { Footer } from "../components/layout/Footer";
import { Header } from "../components/layout/Header";
import { Q1Loader } from "../components/ui/Q1Loader";
import { useRestaurants } from "../hooks/useRestaurants";
import { useSplash } from "../hooks/useSplash";
import { useI18n } from "../i18n/context";
import { LanguageProvider } from "../i18n/LanguageProvider";
import { HomePage } from "../pages/HomePage";
import s from "./App.module.css";

function Shell({ slug }: { slug: string }) {
  const { t } = useI18n();
  const { state, retry } = useRestaurants();
  const splash = useSplash(state.status === "loading");
  const [query, setQuery] = useState(
    () => new URLSearchParams(location.search).get("q")?.slice(0, 200) || "",
  );
  useEffect(() => {
    const navigate = () => {
      setQuery("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  return (
    <>
      <div className={s.shell} aria-hidden={splash.visible && !splash.leaving ? true : undefined}>
        <a href="#main" className={s.skip}>
          {t.skip}
        </a>
        <Header
          ready={splash.ready}
          query={query}
          onQueryChange={setQuery}
          searchMode={slug ? "dishes" : "venues"}
        />
        {slug ? (
          <MenuPage query={query} />
        ) : (
          <HomePage
            state={state}
            onRetry={retry}
            ready={splash.ready}
            query={query}
            onQueryChange={setQuery}
          />
        )}
        <Footer />
      </div>
      {splash.visible && <Q1Loader playing={splash.playing} leaving={splash.leaving} />}
    </>
  );
}

export function App() {
  const readSlug = () => {
    const hash = window.location.hash.match(/^#\/restaurant\/([^/]+)/);
    try {
      return decodeURIComponent(
        hash?.[1] || window.location.pathname.split("/").filter(Boolean)[0] || "",
      );
    } catch {
      return "";
    }
  };
  const [slug, setSlug] = useState(readSlug);
  const [previousSlug] = useState(() => {
    try {
      return localStorage.getItem(`q1:last-venue:${appConfig.apiBaseUrl}`) || "";
    } catch {
      return "";
    }
  });
  useEffect(() => {
    if (slug)
      try {
        localStorage.setItem(`q1:last-venue:${appConfig.apiBaseUrl}`, slug);
      } catch {
        /* Storage is optional for browsing. */
      }
  }, [slug]);
  const commerceSlug = slug || previousSlug;
  useEffect(() => {
    const change = () => setSlug(readSlug());
    window.addEventListener("hashchange", change);
    window.addEventListener("popstate", change);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("popstate", change);
    };
  }, []);
  return (
    <LanguageProvider>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <CommerceProvider key={commerceSlug} slug={commerceSlug}>
            <Shell slug={slug} />
          </CommerceProvider>
        </MotionConfig>
      </LazyMotion>
    </LanguageProvider>
  );
}

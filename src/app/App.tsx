import { writeLastVenue } from "../services/cartStorage";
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

/** Venue pages live at /:slug/ (optionally /:slug/cart, /order, /booking). */
function readSlug(): string {
  try {
    return decodeURIComponent(window.location.pathname.split("/").filter(Boolean)[0] || "");
  } catch {
    return "";
  }
}

export function App() {
  const [slug, setSlug] = useState(readSlug);
  // The catalog shows a "continue your cart" banner for the last venue instead of
  // mounting that venue's cart (and polling its bootstrap) on the home page.
  useEffect(() => {
    if (slug) writeLastVenue(slug);
  }, [slug]);
  useEffect(() => {
    const change = () => setSlug(readSlug());
    window.addEventListener("popstate", change);
    return () => window.removeEventListener("popstate", change);
  }, []);
  return (
    <LanguageProvider>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <CommerceProvider key={slug} slug={slug}>
            <Shell slug={slug} />
          </CommerceProvider>
        </MotionConfig>
      </LazyMotion>
    </LanguageProvider>
  );
}

import { writeLastVenue } from "../services/cartStorage";
import { LazyMotion, MotionConfig } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CommerceProvider } from "../components/commerce/CommerceProvider";
import { Footer } from "../components/layout/Footer";
import { Header } from "../components/layout/Header";
import { Q1Loader } from "../components/ui/Q1Loader";
import { Toaster } from "../components/ui/Toaster";
import { Festive } from "../festive/Festive";
import { useRestaurants } from "../hooks/useRestaurants";
import { useSplash } from "../hooks/useSplash";
import { useT } from "../i18n/strings";
import { LanguageProvider } from "../i18n/LanguageProvider";
import { HomePage } from "../pages/HomePage";
import { interceptLinks, useRoute } from "./navigation";
import { whenIdle } from "../components/commerce/lazyPanels";
import { ErrorBoundary } from "./ErrorBoundary";
import s from "./App.module.css";

/** Motion features (variants, gestures, in-view) arrive in a separate chunk after first paint. */
const loadMotionFeatures = () => import("./motionFeatures").then((m) => m.default);
const loadMenuPage = () => import("../pages/MenuPage");
const MenuPage = lazy(() => loadMenuPage().then((m) => ({ default: m.MenuPage })));

const queryFrom = (search: string) => new URLSearchParams(search).get("q")?.slice(0, 200) || "";

function Shell() {
  const tr = useT();
  const route = useRoute();
  const { slug } = route;
  // The catalog stays loaded while moving between pages.
  const { state, retry } = useRestaurants();
  const splash = useSplash(state.status === "loading");
  // The venue page is a separate chunk; fetch it once the catalog is idle.
  useEffect(() => whenIdle(() => void loadMenuPage().catch(() => undefined)), []);
  const [query, setQuery] = useState(() => queryFrom(route.search));

  // A new page (another venue or the catalog, or a ?q= link) starts with its own search
  // and at the top; opening a panel on the same venue keeps both.
  const previous = useRef({ slug, q: queryFrom(route.search) });
  useEffect(() => {
    const q = queryFrom(route.search);
    if (previous.current.slug === slug && previous.current.q === q) return;
    previous.current = { slug, q };
    setQuery(q);
    if (!route.pop) window.scrollTo(0, 0);
  }, [route, slug]);

  return (
    <>
      <div className={s.shell} aria-hidden={splash.visible && !splash.leaving ? true : undefined}>
        <a href="#main" className={s.skip}>
          {tr("К заведениям")}
        </a>
        <Header
          ready={splash.ready}
          query={query}
          onQueryChange={setQuery}
          searchMode={slug ? "dishes" : "venues"}
          venues={state.status === "success" ? state.restaurants : null}
        />
        <Festive />
        {slug ? (
          <Suspense fallback={<main id="main" className="container" aria-busy="true" />}>
            <MenuPage query={query} />
          </Suspense>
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
  const { slug, panel } = useRoute();
  // The catalog shows a "continue your cart" banner for the last venue instead of
  // mounting that venue's cart (and polling its bootstrap) on the home page.
  useEffect(() => {
    if (slug) writeLastVenue(slug);
  }, [slug]);
  useEffect(() => {
    document.addEventListener("click", interceptLinks);
    return () => document.removeEventListener("click", interceptLinks);
  }, []);
  return (
    <LanguageProvider>
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">
          <ErrorBoundary resetKey={`${slug}/${panel ?? ""}`}>
            <CommerceProvider key={slug} slug={slug}>
              <Shell />
            </CommerceProvider>
          </ErrorBoundary>
        </MotionConfig>
      </LazyMotion>
      {/* Outside the venue provider: notices survive moving between pages. */}
      <Toaster />
    </LanguageProvider>
  );
}

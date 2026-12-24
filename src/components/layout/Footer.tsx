import { ArrowUpRight, FileText, Mail } from "lucide-react";
import { useRef } from "react";
import mindtechLogo from "../../assets/logos/mindtech-logo.svg";
import { mindtechLinks } from "../../config/app.config";
import { API_ENVS, readApiEnv, switchApiEnv } from "../../config/apiEnv";
import { useT } from "../../i18n/strings";
import s from "./Footer.module.css";

/** Instagram glyph exactly as drawn in the original Q1 footer. */
function InstagramIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Hidden live <-> sandbox switch, as in the dashboard: ten taps in a row on the attribution
// line. A pause longer than TAP_GAP starts the count again: long enough for an ordinary
// finger or mouse pace, short enough that ten stray clicks over a minute do nothing.
const TAPS = 10;
const TAP_GAP = 900;
const apiEnv = readApiEnv();

/**
 * MindTech product footer — replicates the footer of guest.mindtech.kz
 * (structure, sizes, grey-blue palette and original blue MindTech mark).
 */
export function Footer() {
  const tr = useT();
  const taps = useRef({ count: 0, at: 0 });
  function secretTap() {
    const now = performance.now();
    const state = taps.current;
    state.count = now - state.at <= TAP_GAP ? state.count + 1 : 1;
    state.at = now;
    if (state.count < TAPS) return;
    state.count = 0;
    switchApiEnv(apiEnv === "sandbox" ? "production" : "sandbox");
  }
  return (
    <footer className={s.footer} data-snow="forest">
      <div className={s.inner}>
        <a
          className={s.brand}
          data-snow="logo"
          href={mindtechLinks.site}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Q1 — Engineered by MindTech"
        >
          <img src={mindtechLogo} alt="" width={40} height={40} loading="lazy" decoding="async" />
          <span className={s.wordmark}>MindTech</span>
        </a>
        <p
          className={apiEnv === "sandbox" ? `${s.attribution} ${s.sandbox}` : s.attribution}
          lang="en"
          onClick={secretTap}
          // A double or triple click would otherwise select the neighbouring footer text.
          onMouseDown={(e) => {
            if (e.detail > 1) e.preventDefault();
          }}
        >
          {apiEnv === "sandbox"
            ? `Q1 · ${API_ENVS.sandbox.label} · ${API_ENVS.sandbox.host}`
            : "Q1 · Engineered by MindTech"}
        </p>
        <div className={s.links}>
          <a href={mindtechLinks.documents} target="_blank" rel="noopener noreferrer">
            <FileText size={16} aria-hidden="true" />
            {tr("Документы")}
            <ArrowUpRight size={12} aria-hidden="true" />
          </a>
          <a href={`mailto:${mindtechLinks.email}`}>
            <Mail size={16} aria-hidden="true" />
            {mindtechLinks.email}
          </a>
          <a href={mindtechLinks.instagram} target="_blank" rel="noopener noreferrer">
            <InstagramIcon />
            Instagram
            <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        </div>
        <p className={s.copyright}>© 2026 Mind Technology LTD. {tr("Все права защищены.")}</p>
      </div>
    </footer>
  );
}

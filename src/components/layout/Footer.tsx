import { ArrowUpRight, FileText, Mail } from "lucide-react";
import mindtechLogo from "../../assets/logos/mindtech-logo.svg";
import { mindtechLinks } from "../../config/app.config";
import { useI18n } from "../../i18n/context";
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

/**
 * MindTech product footer — replicates the footer of guest.mindtech.kz
 * (structure, sizes, grey-blue palette and original blue MindTech mark).
 */
export function Footer() {
  const { t } = useI18n();
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <a
          className={s.brand}
          href={mindtechLinks.site}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Q1 — Engineered by MindTech"
        >
          <img src={mindtechLogo} alt="" width={40} height={40} loading="lazy" decoding="async" />
          <span className={s.wordmark}>MindTech</span>
        </a>
        <p className={s.attribution} lang="en">
          Q1 · Engineered by MindTech
        </p>
        <div className={s.links}>
          <a href={mindtechLinks.documents} target="_blank" rel="noopener noreferrer">
            <FileText size={16} aria-hidden="true" />
            {t.footer.documents}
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
        <p className={s.copyright}>© 2026 Mind Technology LTD. {t.footer.rights}</p>
      </div>
    </footer>
  );
}

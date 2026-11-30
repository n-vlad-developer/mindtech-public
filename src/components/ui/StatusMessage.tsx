import { m } from "motion/react";
import type { ReactNode } from "react";
import s from "./StatusMessage.module.css";

interface StatusMessageProps {
  icon: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
  tone?: "neutral" | "danger";
  role?: "status" | "alert";
}

/** Shared layout for empty / error states of the catalog. */
export function StatusMessage({
  icon,
  title,
  text,
  action,
  tone = "neutral",
  role = "status",
}: StatusMessageProps) {
  return (
    <m.div
      className={s.box}
      data-tone={tone}
      role={role}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className={s.icon} aria-hidden="true">
        {icon}
      </span>
      <div className={s.copy}>
        <h3 className={s.title}>{title}</h3>
        {text && <p className={s.text}>{text}</p>}
      </div>
      {action && <div className={s.action}>{action}</div>}
    </m.div>
  );
}

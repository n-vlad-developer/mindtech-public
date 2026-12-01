import { AlertTriangle, ArrowLeft, RotateCw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { StatusMessage } from "../components/ui/StatusMessage";
import { useT } from "../i18n/strings";
import { isStaleBuildError, reloadForNewBuild } from "./staleBuild";
import s from "../components/ui/StatusMessage.module.css";
import app from "./App.module.css";

function CrashScreen() {
  const tr = useT();
  return (
    <main id="main" className={`container ${app.crash}`}>
      <StatusMessage
        tone="danger"
        role="alert"
        icon={<AlertTriangle size={22} strokeWidth={1.9} />}
        title={tr("Что-то пошло не так")}
        text={tr("Обновите страницу — корзина сохранится.")}
        action={
          <div className={app.crashActions}>
            <button type="button" className={s.button} onClick={() => window.location.reload()}>
              <RotateCw size={16} strokeWidth={2.2} aria-hidden="true" />
              {tr("Обновить страницу")}
            </button>
            <a className={s.button} href="/">
              <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
              {tr("Все заведения")}
            </a>
          </div>
        }
      />
    </main>
  );
}

/**
 * Last line of defence: a rendering error shows a short message with "reload" instead of a
 * blank page. A file missing after a new release reloads the page once on its own.
 * `resetKey` (the address) clears the error when the guest goes to another page.
 */
export class ErrorBoundary extends Component<
  { resetKey: string; children: ReactNode },
  { failedAt: string | null }
> {
  state = { failedAt: null as string | null };

  static getDerivedStateFromError() {
    return { failedAt: "" };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    if (isStaleBuildError(error) && reloadForNewBuild()) return;
    this.setState({ failedAt: this.props.resetKey });
    console.error(error, info.componentStack);
  }

  componentDidUpdate() {
    const { failedAt } = this.state;
    if (failedAt && failedAt !== this.props.resetKey) this.setState({ failedAt: null });
  }

  render() {
    return this.state.failedAt === null ? this.props.children : <CrashScreen />;
  }
}

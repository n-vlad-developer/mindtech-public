import { ApiError, guestStatusWebSocketUrl } from "./api";
/** One coalesced read per channel; fresh tickets on reconnect, no sensitive logging. */
export function watchStatus<T>(
  read: (signal: AbortSignal) => Promise<T>,
  render: (data: T) => void,
  /** Return true to stop watching (e.g. the resource does not exist). */
  onError: (error: unknown) => boolean | void,
  terminal?: (data: T) => boolean,
  interval = 60000,
  onChanged?: () => void,
  /** Polling period while the WebSocket is not connected. */
  fallback = Math.max(15000, interval / 2),
) {
  let stopped = false,
    running = false,
    dirty = false,
    changed = false,
    socket: WebSocket | undefined,
    timer: ReturnType<typeof setTimeout>,
    retry = 1000,
    lastRead = 0;
  const abort = new AbortController();
  const schedule = (ms: number) => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(sync, ms);
  };
  async function sync() {
    if (stopped) return;
    if (document.hidden) {
      schedule(15000);
      return;
    }
    if (running) {
      dirty = true;
      return;
    }
    if (Date.now() - lastRead < 1500) {
      schedule(1500);
      return;
    }
    running = true;
    clearTimeout(timer);
    lastRead = Date.now();
    let delay = 15000;
    try {
      const data = await read(abort.signal);
      if (stopped) return;
      render(data);
      if (changed || onChanged) {
        changed = false;
        onChanged?.();
      }
      if (terminal?.(data)) {
        stop();
        return;
      }
      const ticket = (data as { live_ticket?: string }).live_ticket;
      if (!socket && ticket) {
        const ws = new WebSocket(guestStatusWebSocketUrl(), [
          "q1.status",
          ticket.replaceAll(":", "~"),
        ]);
        socket = ws;
        ws.onopen = () => {
          retry = 1000;
          schedule(1500);
        };
        ws.onmessage = (e) => {
          try {
            if (JSON.parse(e.data).type === "changed") {
              changed = true;
              schedule(300);
            }
          } catch {
            /* Ignore unknown messages. */
          }
        };
        ws.onclose = () => {
          socket = undefined;
          schedule(retry);
          retry = Math.min(30000, retry * 2);
        };
      }
      delay = socket?.readyState === WebSocket.OPEN ? interval : fallback;
    } catch (e) {
      if (!stopped) {
        if (onError(e) === true) {
          stop();
          return;
        }
        delay =
          e instanceof ApiError && e.status === 429 ? Math.max(15000, e.retryAfter * 1000) : 30000;
      }
    } finally {
      running = false;
      if (!stopped) schedule(dirty ? 1500 : delay);
      dirty = false;
    }
  }
  function wake() {
    if (!document.hidden) sync();
  }
  function stop() {
    stopped = true;
    abort.abort();
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("online", wake);
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
  }
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  void sync();
  return stop;
}

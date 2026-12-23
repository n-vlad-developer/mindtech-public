/** Short-lived particles over the garland; each removes itself when its flight ends. */
function fly(
  host: HTMLElement,
  x: number,
  y: number,
  style: Partial<CSSStyleDeclaration>,
  frames: Keyframe[],
  options: KeyframeAnimationOptions,
) {
  const piece = document.createElement("i");
  Object.assign(piece.style, {
    position: "absolute",
    left: `${x}px`,
    top: `${y}px`,
    pointerEvents: "none",
    ...style,
  });
  host.append(piece);
  const animation = piece.animate(frames, options);
  animation.onfinish = animation.oncancel = () => piece.remove();
}

/** Glass falling from a broken bulb. */
export function shatter(host: HTMLElement, x: number, y: number, color: string) {
  for (let i = 0; i < 12; i++) {
    const size = 4 + Math.random() * 5;
    const dx = (Math.random() - 0.5) * 84;
    const up = -8 - Math.random() * 20;
    const down = 60 + Math.random() * 46;
    const turn = (Math.random() - 0.5) * 900;
    fly(
      host,
      x - size / 2,
      y,
      {
        width: `${size}px`,
        height: `${size}px`,
        background: i % 4 ? color : "#fff",
        clipPath: i % 2 ? "polygon(0 0, 100% 35%, 30% 100%)" : "polygon(50% 0, 100% 80%, 0 100%)",
      },
      [
        { transform: "none", opacity: 1, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        {
          transform: `translate(${dx * 0.45}px, ${up}px) rotate(${turn * 0.35}deg)`,
          opacity: 1,
          offset: 0.28,
          easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
        },
        { transform: `translate(${dx}px, ${down}px) rotate(${turn}deg)`, opacity: 0 },
      ],
      { duration: 700 + Math.random() * 350 },
    );
  }
}

/** Sparks around a bulb that has just been mended. */
export function sparkle(host: HTMLElement, x: number, y: number, color: string) {
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const far = 22 + Math.random() * 16;
    const to = `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far}px)`;
    fly(
      host,
      x - 4,
      y - 4,
      {
        width: "8px",
        height: "8px",
        background: i % 2 ? color : "#fff",
        clipPath: "polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)",
      },
      [
        { transform: "scale(0.3)", opacity: 1 },
        { transform: `${to} scale(1.2)`, opacity: 1, offset: 0.6 },
        { transform: `${to} scale(0)`, opacity: 0 },
      ],
      { duration: 620, easing: "ease-out" },
    );
  }
}

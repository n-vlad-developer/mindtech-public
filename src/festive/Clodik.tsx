import { useT, type TextKey } from "../i18n/strings";
import s from "./Clodik.module.css";

/**
 * Clodik the little cook, in pixels: a chef's hat, an apron, a stepladder. Poses switch through
 * `data-pose` on the root (see useRepairs): run, climb, fix, cheer.
 */
export function Clodik({ say }: { say: { text: TextKey; side: "left" | "right" } | null }) {
  const tr = useT();
  return (
    <>
      <svg className={s.ladder} viewBox="0 0 20 76" shapeRendering="crispEdges">
        <path d="M2 0h3v76H2zM15 0h3v76h-3z" fill="#b98046" />
        <path d="M5 8h10v3H5zM5 22h10v3H5zM5 36h10v3H5zM5 50h10v3H5zM5 64h10v3H5z" fill="#8f5d2d" />
      </svg>
      <div className={s.figure} data-figure>
        <svg className={s.body} viewBox="0 0 24 24" shapeRendering="crispEdges">
          {/* Legs, in two alternating pairs. */}
          <path className={s.legsA} d="M6 19h2v5H6zM13 19h2v5h-2z" fill="#b85c3e" />
          <path className={s.legsB} d="M9 19h2v5H9zM16 19h2v5h-2z" fill="#b85c3e" />
          <path className={s.armLeft} d="M2 13h3v3H2z" fill="#c9694a" />
          <path className={s.armRight} d="M19 13h3v3h-3z" fill="#c9694a" />
          {/* The arm stretched to the wire, with a new bulb in the hand. */}
          <g className={s.armUp}>
            <path d="M19 4h3v11h-3z" fill="#c9694a" />
            <path d="M19 1h3v3h-3zM20 0h1v1h-1z" fill="var(--bulb, #ffc23d)" />
          </g>
          <path d="M5 8h14v12H5z" fill="#d97757" />
          <g className={s.eyes} fill="#1d1310">
            <path d="M8 11h2v3H8zM14 11h2v3h-2z" />
          </g>
          {/* Apron */}
          <path d="M5 17h14v4H5zM6 15h1v2H6zM17 15h1v2h-1z" fill="#fff" />
          <path d="M5 20h14v1H5z" fill="#e0453a" />
          {/* Chef's hat with a festive red band */}
          <path d="M7 0h10v1h2v4h-2v2H7V5H5V1h2z" fill="#fff" />
          <path d="M9 2h1v4H9zM14 2h1v4h-1z" fill="#dfe6ea" />
          <path d="M7 6h10v2H7z" fill="#e0453a" />
        </svg>
      </div>
      {say && (
        <span className={s.say} data-side={say.side}>
          {tr(say.text)}
        </span>
      )}
    </>
  );
}

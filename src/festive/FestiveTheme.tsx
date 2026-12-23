import { useEffect } from "react";
import { Garland } from "./Garland";
import { Snow } from "./Snow";
import "./decorations.css";

export function FestiveTheme() {
  // Switches on the CSS decorations (snow caps, the hat on the logo, the winter forest).
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.festive = "";
    return () => {
      delete root.dataset.festive;
    };
  }, []);
  return (
    <>
      <Snow />
      <Garland />
    </>
  );
}

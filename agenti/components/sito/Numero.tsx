"use client";

import { useMotionValueEvent, useSpring } from "motion/react";
import { useEffect, useState } from "react";

/** Un numero che "scorre" verso il nuovo valore quando cambia. */
export default function Numero({ valore, decimali = 0 }: { valore: number; decimali?: number }) {
  const molla = useSpring(valore, { stiffness: 140, damping: 24 });
  const fmt = (v: number) => v.toLocaleString("it-IT", { minimumFractionDigits: decimali, maximumFractionDigits: decimali });
  const [testo, setTesto] = useState(fmt(valore));
  useEffect(() => { molla.set(valore); }, [valore, molla]);
  useMotionValueEvent(molla, "change", (v) => setTesto(fmt(v)));
  return <span className="tabular-nums">{testo}</span>;
}

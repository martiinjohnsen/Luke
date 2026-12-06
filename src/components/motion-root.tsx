"use client";
import { useEffect } from "react";
import { installMotion } from "@/lib/motion";
/** Starter de felles bevegelsene (utfolding, lister én etter én, knappen som åpnet et vindu). */
export function MotionRoot() {
  useEffect(() => installMotion(), []);
  return null;
}

"use client";
import { useSyncExternalStore } from "react";

// Day or night over the opening. The page's own colours follow through `data-time` on <html>.
let day = false;
const subs = new Set<() => void>();
export function setDay(next: boolean) {
  day = next;
  document.documentElement.dataset.time = next ? "day" : "night";
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useDay = () => useSyncExternalStore(subscribe, () => day, () => false);

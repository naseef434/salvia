"use client";
import { useSyncExternalStore } from "react";
import { places } from "./places";

// The places a visitor has picked, shared by the map and the request form.
let picked: string[] = [];
const none: string[] = [], subs = new Set<() => void>();
export function togglePlace(id: string) {
  picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id];
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function usePicked() {
  const ids = useSyncExternalStore(subscribe, () => picked, () => none);
  return places.filter((p) => ids.includes(p.id));
}

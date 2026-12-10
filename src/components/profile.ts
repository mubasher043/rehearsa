"use client";
import { useEffect, useState } from "react";

/* Résumé and job description are shared between pages and kept in this browser only. */
export function useStored(key: string, initial = "") {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    try {
      const v = localStorage.getItem(`rehearsa:${key}`);
      if (v !== null) setValue(v);
    } catch {}
  }, [key]);
  const set = (v: string) => {
    setValue(v);
    try {
      localStorage.setItem(`rehearsa:${key}`, v);
    } catch {}
  };
  return [value, set] as const;
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

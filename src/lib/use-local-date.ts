"use client";

import { useSyncExternalStore } from "react";

import { getLocalDateString } from "./local-date";

function subscribeToLocalDate(onChange: () => void) {
  const intervalId = window.setInterval(onChange, 30_000);
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);

  return () => {
    window.clearInterval(intervalId);
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

function getLocalDateSnapshot() {
  return getLocalDateString(new Date());
}

function getServerDateSnapshot() {
  return "";
}

export function useLocalDate() {
  return useSyncExternalStore(
    subscribeToLocalDate,
    getLocalDateSnapshot,
    getServerDateSnapshot,
  );
}

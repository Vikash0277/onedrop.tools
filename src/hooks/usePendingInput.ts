"use client";

import { useEffect, useRef } from "react";
import { consumePendingFiles } from "@/lib/pendingInputStore";

/**
 * Consume files routed to a tool from the global drop target, search bar,
 * dashboard drop card, or another tool's output.
 */
export function usePendingInput(
  pendingKey: string,
  onFiles: (files: File[]) => void
) {
  const handlerRef = useRef(onFiles);
  useEffect(() => {
    handlerRef.current = onFiles;
  }, [onFiles]);

  useEffect(() => {
    const loadPending = () => {
      const pending = consumePendingFiles(pendingKey);
      if (pending.length > 0) {
        queueMicrotask(() => handlerRef.current(pending));
      }
    };

    loadPending();
    window.addEventListener("onedrop:pending-input", loadPending);
    return () =>
      window.removeEventListener("onedrop:pending-input", loadPending);
  }, [pendingKey]);
}

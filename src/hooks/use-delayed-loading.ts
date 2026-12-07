"use client";

import * as React from "react";

// Avoid flashing loading indicators for near-instant operations (< delayMs).
export function useDelayedLoading(active: boolean, delayMs = 150): boolean {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [active, delayMs]);

  return visible;
}

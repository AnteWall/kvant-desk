import { useCallback, useEffect, useState } from "react";

import { isTyping } from "@/lib/keys";
import { getSetting, saveSetting } from "@/lib/settings";

const KEY = "instrument:trade";

/** Whether the trade drawer is open: remembered across instruments and restarts, `T` toggles it. */
export function useTradeOpen() {
  const [open, setOpen] = useState(() => getSetting(KEY, false));
  const toggle = useCallback(
    () =>
      setOpen((was) => {
        void saveSetting(KEY, !was);
        return !was;
      }),
    [],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyT" && !e.altKey && !e.ctrlKey && !e.metaKey && !isTyping(e)) toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
  return [open, toggle] as const;
}

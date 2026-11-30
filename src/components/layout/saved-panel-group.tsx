import type { ComponentProps } from "react";
import { useDefaultLayout, type LayoutStorage } from "react-resizable-panels";

import { ResizablePanelGroup } from "@/components/ui/resizable";
import { getSetting, saveSetting } from "@/lib/settings";

// Layouts live in the settings database next to the other preferences.
const storage: LayoutStorage = {
  getItem: (key) => getSetting<string | null>(`layout:${key}`, null),
  setItem: (key, value) => void saveSetting(`layout:${key}`, value),
};

/**
 * A resizable group that remembers its sizes across restarts. `id` must be unique app-wide and
 * every child panel needs a stable `id`, so a saved layout maps back onto the right panels.
 * Pass `panelIds` when panels render conditionally, so each set keeps its own layout.
 * `initialLayout` (percent per panel id) is the layout before the user has saved one: a group
 * that mounts before it has a size can't resolve its panels' `defaultSize`s and splits evenly.
 */
export function SavedPanelGroup({
  id,
  panelIds,
  initialLayout,
  ...props
}: ComponentProps<typeof ResizablePanelGroup> & {
  id: string;
  panelIds?: string[];
  initialLayout?: Record<string, number>;
}) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id,
    storage,
    panelIds,
    onlySaveAfterUserInteractions: true,
  });
  return (
    <ResizablePanelGroup
      id={id}
      defaultLayout={defaultLayout ?? initialLayout}
      onLayoutChanged={onLayoutChanged}
      {...props}
    />
  );
}

/** Resize handle between panels: panels sit on the app background with a 4px gutter that is the handle. */
export const gutter =
  "w-1 bg-transparent transition-colors hover:bg-ring/40 aria-[orientation=horizontal]:h-1";

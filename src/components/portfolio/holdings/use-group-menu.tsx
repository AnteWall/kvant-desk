import { useState } from "react";

import { useSetScope } from "@/components/layout/use-set-scope";
import { GroupMenuItems } from "@/components/portfolio/holdings/group-menu-items";
import { GroupNameDialog } from "@/components/portfolio/holdings/group-name-dialog";
import { createGroup } from "@/lib/groups";
import { m } from "@/lib/i18n";

/**
 * Group items for a table's right-click menu (add to / remove from a group, New group…) and the
 * dialog New group opens. Render `dialog` next to the table; pass `menu` the selected keys.
 * A new group gets the selection and becomes the picked group.
 */
export function useGroupMenu() {
  const [newGroupKeys, setNewGroupKeys] = useState<string[]>();
  const setScope = useSetScope();
  return {
    menu: (keys: string[]) => (
      <GroupMenuItems keys={keys} onNewGroup={() => setNewGroupKeys(keys)} />
    ),
    dialog: (
      <GroupNameDialog
        open={Boolean(newGroupKeys)}
        title={m.portfolio.groups.newTitle}
        onSubmit={(name) => setScope({ group: createGroup(name, newGroupKeys ?? []) })}
        onClose={() => setNewGroupKeys(undefined)}
      />
    ),
  };
}

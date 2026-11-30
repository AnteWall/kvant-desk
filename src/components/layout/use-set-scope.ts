import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { accountScopedKeys, getAccountId, setAccount } from "@/lib/account";
import { setGroupId } from "@/lib/groups";

/**
 * Scopes the app to one account, one group or (neither) everything. The two exclude each other:
 * one picker sets both. Queries that read the account in their queryFn are reset when it changes.
 */
export function useSetScope() {
  const queryClient = useQueryClient();
  return useCallback(
    ({ account = null, group = null }: { account?: string | null; group?: string | null }) => {
      const changed = account !== getAccountId();
      setGroupId(group);
      setAccount(account);
      if (changed)
        void queryClient.resetQueries({
          predicate: (q) => accountScopedKeys.has(String(q.queryKey[0])),
        });
    },
    [queryClient],
  );
}

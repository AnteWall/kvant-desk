import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { ChevronDown, Folder, MoreHorizontal, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { useSetScope } from "@/components/layout/use-set-scope";
import { GroupNameDialog } from "@/components/portfolio/holdings/group-name-dialog";
import { useGroup, useGroups } from "@/components/portfolio/holdings/use-groups";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getAccountId, subscribeAccount } from "@/lib/account";
import { brokerAccountsQuery } from "@/lib/broker/queries";
import { formatInteger } from "@/lib/format";
import { createGroup, deleteGroup, updateGroup, type Group } from "@/lib/groups";
import { m } from "@/lib/i18n";

const all = "all";

/**
 * What the app shows: every account, one account, or one of your groups of holdings. Pages
 * scoped by account (orders, transactions…) treat a group as every account. Each group's …
 * button renames or deletes it.
 */
export function ScopePicker() {
  const { data: accounts = [] } = useQuery(brokerAccountsQuery);
  const groups = useGroups();
  const group = useGroup();
  const stored = useSyncExternalStore(subscribeAccount, getAccountId);
  // Settings from before account ids hold the bare account number.
  const account = accounts.find((a) => a.id === stored || a.number === stored);
  const setScope = useSetScope();
  const [renaming, setRenaming] = useState<Group>();
  const [deleting, setDeleting] = useState<Group>();
  const [creating, setCreating] = useState(false);

  const value = group ? `group:${group.id}` : account ? `account:${account.id}` : all;
  const pick = (v: string) => {
    const [kind, id] = v.split(/:(.*)/);
    setScope(kind === "group" ? { group: id } : kind === "account" ? { account: id } : {});
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              // A narrowed app should never pass for the whole one.
              className={cn("text-muted-foreground", group && "bg-accent text-brand")}
            />
          }
        >
          {group ? <Folder /> : <Wallet />}
          <span className={cn("max-w-40 truncate", !group && "text-foreground")}>
            {group?.name ?? account?.name ?? m.layout.accounts.all}
          </span>
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuRadioGroup value={value} onValueChange={pick}>
            <DropdownMenuRadioItem value={all}>{m.layout.accounts.all}</DropdownMenuRadioItem>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>{m.layout.accounts.list}</DropdownMenuLabel>
              {[...accounts]
                .sort((a, b) => b.value.amount.cmp(a.value.amount))
                .map((a) => (
                  <DropdownMenuRadioItem key={a.id} value={`account:${a.id}`}>
                    <span className="flex-1 truncate">{a.name}</span>
                    <span className="num sensitive text-muted-foreground text-xs">
                      {formatInteger(a.value.amount.toNumber())}
                    </span>
                  </DropdownMenuRadioItem>
                ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>{m.layout.accounts.groups}</DropdownMenuLabel>
              {groups.map((g) => (
                <div key={g.id} className="flex items-center">
                  <DropdownMenuRadioItem value={`group:${g.id}`} className="min-w-0 flex-1">
                    <span className="flex-1 truncate">{g.name}</span>
                    <span className="num text-muted-foreground text-xs">{g.keys.length}</span>
                  </DropdownMenuRadioItem>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger
                      openOnHover={false}
                      aria-label={m.portfolio.groups.options(g.name)}
                      // Just the … icon: hide the submenu chevron.
                      className="text-muted-foreground [&>svg:last-child]:hidden"
                    >
                      <MoreHorizontal />
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuItem onClick={() => setRenaming(g)}>
                        <Pencil />
                        {m.portfolio.groups.rename}
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleting(g)}>
                        <Trash2 />
                        {m.portfolio.groups.delete}
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </div>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuRadioGroup>
          {groups.length === 0 && (
            <p className="text-muted-foreground px-1.5 py-1 text-xs">{m.portfolio.groups.hint}</p>
          )}
          <DropdownMenuItem onClick={() => setCreating(true)}>
            <Plus />
            {m.portfolio.groups.newGroup}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <GroupNameDialog
        open={creating}
        title={m.portfolio.groups.newTitle}
        onSubmit={(name) => setScope({ group: createGroup(name, []) })}
        onClose={() => setCreating(false)}
      />
      <GroupNameDialog
        // Remount per group so the input starts from that group's name.
        key={renaming?.id}
        open={Boolean(renaming)}
        title={m.portfolio.groups.renameTitle}
        initial={renaming?.name}
        onSubmit={(name) => renaming && updateGroup(renaming.id, (g) => ({ ...g, name }))}
        onClose={() => setRenaming(undefined)}
      />
      <Dialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(undefined)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{m.portfolio.groups.deleteTitle(deleting?.name ?? "")}</DialogTitle>
            <DialogDescription>{m.portfolio.groups.deleteDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(undefined)}>
              {m.common.cancel}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                deleteGroup(deleting.id);
                setDeleting(undefined);
              }}
            >
              {m.portfolio.groups.deleteConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

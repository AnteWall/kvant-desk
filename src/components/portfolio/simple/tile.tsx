import { cn } from "cn";
import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { useAssistantEnabled } from "@/components/ai/use-assistant-enabled";
import { InfoTip } from "@/components/common/info-tip";
import { Button } from "@/components/ui/button";
import { askAssistant } from "@/lib/ai/ask";
import { m } from "@/lib/i18n";

/**
 * One chapter of the simple view, like Home's: a heading over a hairline (no box around it), an
 * optional ⓘ, actions, and a "Why?" that hands `ask` to the assistant (shown only when one is
 * connected).
 */
export function Tile({
  title,
  hint,
  ask,
  actions,
  className,
  children,
}: {
  title: string;
  hint?: string;
  ask?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-5", className)}>
      <header className="flex min-h-9 flex-wrap items-center gap-2 border-b pb-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {hint && <InfoTip label={title.toLowerCase()}>{hint}</InfoTip>}
        <div className="ml-auto flex items-center gap-2">
          {actions}
          {ask && <AskWhy prompt={ask} />}
        </div>
      </header>
      {children}
    </section>
  );
}

/** "Why?": sends `prompt` to the assistant. Nothing when no assistant is connected. */
export function AskWhy({ prompt }: { prompt: string }) {
  const assistant = useAssistantEnabled();
  if (!assistant) return null;
  return (
    <Button
      variant="ghost"
      size="xs"
      className="text-muted-foreground"
      onClick={() => askAssistant({ items: [], prompt, send: true })}
    >
      <Sparkles />
      {m.portfolio.simple.why}
    </Button>
  );
}

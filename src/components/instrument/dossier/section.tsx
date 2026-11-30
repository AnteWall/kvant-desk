import type { ReactNode } from "react";

/** One chapter of the instrument page, like Portfolio's: a heading over a hairline, then content. */
export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <header className="flex min-h-9 flex-wrap items-center gap-2 border-b pb-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {aside && <span className="text-muted-foreground truncate text-xs">{aside}</span>}
      </header>
      {children}
    </section>
  );
}

/** Sections side by side when the page is wide, stacked when narrow. */
export function SectionRow({ children }: { children: ReactNode }) {
  return <div className="grid gap-x-12 gap-y-16 @4xl:grid-cols-2">{children}</div>;
}

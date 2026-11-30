import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Rows3 } from "lucide-react";

import { dimensions, type Dimension } from "@/components/portfolio/use-portfolio";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { brokerAccountsQuery } from "@/lib/broker/queries";
import { m } from "@/lib/i18n";

const none = "none";

/** Splits the holdings table into sections by sector, country, account… */
export function GroupByMenu({
  value,
  onChange,
}: {
  value: Dimension | undefined;
  onChange: (value: Dimension | undefined) => void;
}) {
  const { data: accounts = [] } = useQuery(brokerAccountsQuery);
  // Broker only splits anything once there are two.
  const multiBroker = new Set(accounts.map((a) => a.broker)).size > 1;
  const labels = m.portfolio.groupBy.dimensions;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="xs" />}>
        <Rows3 />
        {value ? labels[value] : m.portfolio.groupBy.label}
        <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuRadioGroup
          value={value ?? none}
          onValueChange={(v: string) => onChange(v === none ? undefined : (v as Dimension))}
        >
          <DropdownMenuRadioItem value={none}>{m.portfolio.groupBy.none}</DropdownMenuRadioItem>
          {dimensions
            .filter((d) => d !== "broker" || multiBroker)
            .map((d) => (
              <DropdownMenuRadioItem key={d} value={d}>
                {labels[d]}
              </DropdownMenuRadioItem>
            ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

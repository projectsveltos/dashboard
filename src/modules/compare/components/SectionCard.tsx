import { ReactNode } from "react";

import { Card } from "@/lib/components/ui/data-display/card";

type SectionCardProps = {
  id: string;
  number: number;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

// One numbered section of the comparison: a heading with what the section covers, and its content.
export const SectionCard = ({
  id,
  number,
  title,
  description,
  children,
  footer,
}: SectionCardProps) => (
  <Card id={id} className="scroll-mt-4 overflow-hidden">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b bg-muted/40 px-5 py-4">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
        {number}
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="flex-1 basis-80 text-sm text-muted-foreground">
        {description}
      </p>
    </div>
    <div className="overflow-x-auto">{children}</div>
    {footer && (
      <div className="border-t px-5 py-3 text-sm text-muted-foreground">
        {footer}
      </div>
    )}
  </Card>
);

export const compareTableClass = "w-full table-fixed border-collapse text-sm";
export const compareHeadClass =
  "border-b bg-muted/30 px-5 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
export const compareCellClass = "px-5 py-3 align-top break-words";
// The line between two rows is on the row, so it goes across all the columns
export const compareRowClass = "border-b last:border-b-0";

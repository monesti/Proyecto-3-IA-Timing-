"use client";

import { AlertTriangle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  formatCalendarTime,
  findCalendarOverlaps,
} from "./calendar-validation";
import type { CalendarBlock, CalendarBlockInput } from "./types";

export function OverlapWarning({
  input,
  blocks,
  ignoredBlockId,
}: {
  input: Pick<CalendarBlockInput, "startsAtLocal" | "endsAtLocal">;
  blocks: CalendarBlock[];
  ignoredBlockId?: string;
}) {
  const overlaps = findCalendarOverlaps(input, blocks, ignoredBlockId);

  if (overlaps.length === 0) {
    return null;
  }

  return (
    <Alert>
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>Este horario se solapa con otro bloque</AlertTitle>
      <AlertDescription>
        <ul className="list-disc pl-4">
          {overlaps.map((block) => (
            <li key={block.id}>
              {block.title} ({formatCalendarTime(block.startsAtLocal)}–{formatCalendarTime(block.endsAtLocal)})
            </li>
          ))}
        </ul>
        Puedes guardar el bloque igualmente.
      </AlertDescription>
    </Alert>
  );
}

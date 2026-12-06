export type CalendarBlockType = "task" | "event";

export type CalendarBlock = {
  id: string;
  taskId: string | null;
  type: CalendarBlockType;
  title: string;
  startsAtLocal: string;
  endsAtLocal: string;
};

export type CalendarTaskOption = {
  id: string;
  title: string;
  status: string;
};

export type CalendarBlockInput = {
  type: CalendarBlockType;
  taskId: string | null;
  title: string;
  startsAtLocal: string;
  endsAtLocal: string;
};

export type CalendarBlockErrors = Partial<
  Record<"taskId" | "title" | "startsAtLocal" | "endsAtLocal" | "type", string>
>;

export type CalendarMutationResult =
  | {
      ok: true;
      message: string;
      block?: CalendarBlock;
      overlaps: CalendarBlock[];
    }
  | {
      ok: false;
      message: string;
      errors?: CalendarBlockErrors;
    };

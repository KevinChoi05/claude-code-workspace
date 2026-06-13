export type DeadlineType =
  | "assignment"
  | "exam"
  | "quiz"
  | "project"
  | "reading"
  | "other";

export interface DeadlineItem {
  title: string;
  /** One of the DeadlineType values. */
  type: DeadlineType;
  /** "YYYY-MM-DD" or the literal string "unknown". */
  dueDate: string;
  notes: string;
}

export interface ExtractResult {
  course: string;
  items: DeadlineItem[];
}

export const DEADLINE_TYPES: DeadlineType[] = [
  "assignment",
  "exam",
  "quiz",
  "project",
  "reading",
  "other",
];

import type { ExtractResult } from "./types";

/**
 * Returned by /api/extract when there is no OPENAI_API_KEY, when no syllabus
 * text was provided, or when the OpenAI call fails — so the UI always works.
 */
export const SAMPLE_RESULT: ExtractResult = {
  course: "CS 201 — Data Structures",
  items: [
    {
      title: "Homework 1 — Arrays & Big-O",
      type: "assignment",
      dueDate: "2026-09-08",
      notes: "Submit on Gradescope by 11:59 PM",
    },
    {
      title: "Quiz 1 — Complexity",
      type: "quiz",
      dueDate: "2026-09-15",
      notes: "In class, first 15 minutes",
    },
    {
      title: "Homework 2 — Linked Lists",
      type: "assignment",
      dueDate: "2026-09-22",
      notes: "",
    },
    {
      title: "Project — Stack-based Calculator",
      type: "project",
      dueDate: "2026-10-02",
      notes: "Milestone 1",
    },
    {
      title: "Midterm Exam",
      type: "exam",
      dueDate: "2026-10-15",
      notes: "6:00–8:00 PM, Room 1100",
    },
    {
      title: "Reading — Chapter 6 (Trees)",
      type: "reading",
      dueDate: "2026-10-20",
      notes: "Before lecture",
    },
    {
      title: "Homework 3 — Hash Tables",
      type: "assignment",
      dueDate: "2026-10-27",
      notes: "",
    },
    {
      title: "Final Exam",
      type: "exam",
      dueDate: "2026-12-12",
      notes: "8:00–10:00 AM, per registrar",
    },
  ],
};

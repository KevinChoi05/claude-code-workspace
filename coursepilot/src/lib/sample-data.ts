import { ExtractionResponse } from '@/types';

export const SAMPLE_DATA: ExtractionResponse = {
  course: 'CS 101 – Introduction to Computer Science',
  items: [
    {
      title: 'Assignment 1: Variables & Data Types',
      type: 'assignment',
      dueDate: '2026-09-15',
      notes: 'Submit via Gradescope',
    },
    {
      title: 'Quiz 1: Chapters 1–3',
      type: 'quiz',
      dueDate: '2026-09-22',
      notes: 'In-class, 20 minutes',
    },
    {
      title: 'Project 1: Calculator App',
      type: 'project',
      dueDate: '2026-10-15',
      notes: 'Group project (2–3 students)',
    },
    {
      title: 'Midterm Exam',
      type: 'exam',
      dueDate: '2026-10-28',
      notes: 'Covers Chapters 1–6 + Labs 1–4',
    },
    {
      title: 'Reading: Chapter 7 — Recursion',
      type: 'reading',
      dueDate: '2026-11-03',
      notes: 'Come prepared for discussion',
    },
    {
      title: 'Assignment 2: Linked Lists',
      type: 'assignment',
      dueDate: '2026-11-17',
      notes: 'Implement singly and doubly linked lists',
    },
    {
      title: 'Project 2: Final Capstone',
      type: 'project',
      dueDate: '2026-12-10',
      notes: 'Individual project — proposal due Nov 20',
    },
    {
      title: 'Final Exam',
      type: 'exam',
      dueDate: '2026-12-18',
      notes: 'Comprehensive — 2 hours',
    },
  ],
};

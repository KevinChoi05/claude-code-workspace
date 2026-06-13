// Shared types for CoursePilot

export type ItemType = 'assignment' | 'exam' | 'quiz' | 'project' | 'reading' | 'other';

export interface DeadlineItem {
  title: string;
  type: ItemType;
  dueDate: string; // "YYYY-MM-DD" or "unknown"
  notes: string;
}

export interface ExtractionResponse {
  course: string;
  items: DeadlineItem[];
}

export const ITEM_TYPES: ItemType[] = [
  'assignment',
  'exam',
  'quiz',
  'project',
  'reading',
  'other',
];

// Color mapping for calendar events by type
export const TYPE_COLORS: Record<ItemType, string> = {
  assignment: '#4285F4', // blue
  exam: '#EA4335', // red
  quiz: '#FBBC04', // yellow
  project: '#34A853', // green
  reading: '#FF6D01', // orange
  other: '#A142F4', // purple
};

// Tailwind-friendly colors for the UI table
export const TYPE_BADGE_CLASSES: Record<ItemType, string> = {
  assignment: 'bg-blue-100 text-blue-800',
  exam: 'bg-red-100 text-red-800',
  quiz: 'bg-yellow-100 text-yellow-800',
  project: 'bg-green-100 text-green-800',
  reading: 'bg-orange-100 text-orange-800',
  other: 'bg-purple-100 text-purple-800',
};

import { ExtractionResponse, ItemType, ITEM_TYPES } from '@/types';
import { SAMPLE_DATA } from './sample-data';

const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const OPENAI_API_BASE = process.env.OPENAI_API_BASE || 'https://api.openai.com/v1';

const SYSTEM_PROMPT = `You are a syllabus parser. Given syllabus text, extract every deadline (assignments, exams, quizzes, projects, readings) into a structured JSON response.

Return ONLY valid JSON matching this exact schema:
{
  "course": "Course name as it appears in the syllabus",
  "items": [
    {
      "title": "Descriptive name of the deadline/assignment",
      "type": "assignment|exam|quiz|project|reading|other",
      "dueDate": "YYYY-MM-DD" or "unknown" if date cannot be determined,
      "notes": "Any relevant notes (submission method, topics covered, etc.)"
    }
  ]
}

Rules:
- Extract ALL deadlines mentioned, even if the date is unclear (use "unknown" for those).
- Infer the type from context. If unsure, use "other".
- Include useful notes (e.g., "in-class", "submit via Gradescope", "group project").
- If a course name isn't clearly stated, use a reasonable best guess.
- Do NOT include anything outside the JSON object.`;

/**
 * Normalize and validate the AI response into our expected schema.
 * This ensures bad AI output never breaks the UI.
 */
export function normalizeExtraction(raw: unknown): ExtractionResponse {
  try {
    // Handle string responses (AI might wrap JSON in markdown code blocks)
    let parsed: Record<string, unknown>;
    if (typeof raw === 'string') {
      let cleaned = raw.trim();
      // Strip markdown code fences
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
      }
      parsed = JSON.parse(cleaned);
    } else if (typeof raw === 'object' && raw !== null) {
      parsed = raw as Record<string, unknown>;
    } else {
      throw new Error('Invalid response type');
    }

    // Validate course field
    const course = typeof parsed.course === 'string' && parsed.course.trim()
      ? parsed.course.trim()
      : 'Unknown Course';

    // Validate items array
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];

    const items = rawItems
      .map((item: Record<string, unknown>) => ({
        title: typeof item.title === 'string' && item.title.trim()
          ? item.title.trim()
          : 'Untitled',
        type: normalizeType(item.type),
        dueDate: normalizeDate(item.dueDate),
        notes: typeof item.notes === 'string' ? item.notes.trim() : '',
      }))
      .filter((item) => item.title !== 'Untitled' || item.dueDate !== 'unknown');

    return { course, items };
  } catch {
    // If normalization fails, return empty result rather than crashing
    return { course: 'Unknown Course', items: [] };
  }
}

function normalizeType(type: unknown): ItemType {
  if (typeof type === 'string') {
    const lower = type.toLowerCase().trim();
    if ((ITEM_TYPES as string[]).includes(lower)) {
      return lower as ItemType;
    }
    // Handle common variations
    if (lower === 'homework' || lower === 'hw') return 'assignment';
    if (lower === 'test' || lower === 'midterm' || lower === 'final') return 'exam';
    if (lower === 'lab') return 'assignment';
    if (lower === 'essay' || lower === 'paper') return 'assignment';
  }
  return 'other';
}

function normalizeDate(date: unknown): string {
  if (typeof date !== 'string') return 'unknown';
  const trimmed = date.trim();
  if (!trimmed || trimmed.toLowerCase() === 'unknown' || trimmed.toLowerCase() === 'tbd') {
    return 'unknown';
  }
  // Validate YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(trimmed + 'T00:00:00');
    if (!isNaN(d.getTime())) return trimmed;
  }
  // Try to parse other date formats
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return 'unknown';
}

/**
 * Extract deadlines from syllabus text using OpenAI.
 * Falls back to sample data if no API key is configured.
 */
export async function extractDeadlines(text: string): Promise<ExtractionResponse> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    // No API key — return sample data
    return SAMPLE_DATA;
  }

  try {
    const response = await fetch(`${OPENAI_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: text },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, await response.text());
      return SAMPLE_DATA; // Fallback on API error
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error('OpenAI returned empty response');
      return SAMPLE_DATA;
    }

    return normalizeExtraction(content);
  } catch (error) {
    console.error('Extraction error:', error);
    return SAMPLE_DATA; // Fallback on any error
  }
}

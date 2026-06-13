import { NextResponse } from "next/server";
import type { DeadlineItem, DeadlineType, ExtractResult } from "@/lib/types";
import { DEADLINE_TYPES } from "@/lib/types";
import { SAMPLE_RESULT } from "@/lib/sample";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You extract academic deadlines from a course syllabus.
Return ONLY a JSON object with this exact shape:
{
  "course": "string (course name/number, or empty string if unknown)",
  "items": [
    {
      "title": "string (short name of the assignment/exam/quiz/etc.)",
      "type": "assignment | exam | quiz | project | reading | other",
      "dueDate": "YYYY-MM-DD, or the string \\"unknown\\" if no resolvable date is given",
      "notes": "string (time, location, submission details, or empty string)"
    }
  ]
}
Rules:
- Include every graded item or deadline you can find.
- Use "unknown" for dueDate when the syllabus gives no resolvable calendar date.
- Never invent dates. Keep titles concise.
- Output valid JSON only — no markdown, no commentary.`;

function normalizeType(value: unknown): DeadlineType {
  const v = String(value ?? "").toLowerCase().trim();
  return (DEADLINE_TYPES as string[]).includes(v) ? (v as DeadlineType) : "other";
}

function normalizeResult(raw: unknown): ExtractResult {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: DeadlineItem[] = rawItems.map((entry) => {
    const it = (entry ?? {}) as Record<string, unknown>;
    return {
      title: String(it.title ?? "").trim() || "Untitled",
      type: normalizeType(it.type),
      dueDate: String(it.dueDate ?? "unknown").trim() || "unknown",
      notes: String(it.notes ?? "").trim(),
    };
  });
  return {
    course: String(obj.course ?? "").trim(),
    items,
  };
}

async function extractWithOpenAI(text: string): Promise<ExtractResult> {
  const apiKey = process.env.OPENAI_API_KEY as string;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Syllabus:\n\n${text}` },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`OpenAI request failed (${res.status}): ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? "{}";
  return normalizeResult(JSON.parse(content));
}

export async function POST(req: Request) {
  let text = "";
  try {
    const body = await req.json();
    if (typeof body?.text === "string") text = body.text;
  } catch {
    // Malformed/empty body — treat as no text.
  }

  const hasKey = Boolean(process.env.OPENAI_API_KEY);

  // No key, or nothing to extract from → return sample data so the UI works.
  if (!hasKey || text.trim().length === 0) {
    return NextResponse.json({
      ...SAMPLE_RESULT,
      source: hasKey ? "sample (no syllabus text provided)" : "sample (no OPENAI_API_KEY set)",
    });
  }

  try {
    const result = await extractWithOpenAI(text);
    return NextResponse.json({ ...result, source: "openai" });
  } catch (err) {
    // Fall back to sample data, but tell the client what went wrong.
    return NextResponse.json({
      ...SAMPLE_RESULT,
      source: "sample (OpenAI error)",
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

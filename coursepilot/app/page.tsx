"use client";

import { useState, type ChangeEvent } from "react";
import type { ExtractResult } from "@/lib/types";
import { DeadlinesTable } from "@/components/DeadlinesTable";

type ApiResult = ExtractResult & { source?: string; error?: string };

export default function Home() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExtract() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data: ApiResult = await res.json();
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setFileName(f ? f.name : null);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight">CoursePilot</h1>
        <p className="mt-2 text-lg text-slate-500">
          Upload your syllabus. Get your deadlines.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label htmlFor="syllabus" className="block text-sm font-medium text-slate-700">
          Paste your syllabus text
        </label>
        <textarea
          id="syllabus"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          placeholder="Paste the schedule / important dates section of your syllabus here…"
          className="mt-2 w-full resize-y rounded-lg border border-slate-300 p-3 text-sm shadow-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
        />

        <div className="mt-4">
          <label className="block text-sm font-medium text-slate-700">
            Or upload a PDF
          </label>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFile}
            className="mt-2 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-700"
          />
          {fileName && (
            <p className="mt-2 text-xs text-amber-600">
              “{fileName}” selected — PDF parsing isn’t wired up yet, so extraction
              uses the pasted text (or sample data). Paste the text for now.
            </p>
          )}
        </div>

        <button
          onClick={handleExtract}
          disabled={loading}
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Extracting…" : "Extract Deadlines"}
        </button>
      </section>

      {error && (
        <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result && (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              {result.course || "Deadlines"}
            </h2>
            {result.source && (
              <span className="text-xs text-slate-400">source: {result.source}</span>
            )}
          </div>
          <DeadlinesTable result={result} />
          {result.error && (
            <p className="mt-2 text-xs text-amber-600">Note: {result.error}</p>
          )}
        </section>
      )}
    </main>
  );
}

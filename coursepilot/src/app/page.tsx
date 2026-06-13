'use client';

import { useState, useCallback } from 'react';
import { ExtractionResponse, DeadlineItem, ItemType } from '@/types';

type ExtractState = 'idle' | 'loading' | 'success' | 'error';

export default function HomePage() {
  const [syllabusText, setSyllabusText] = useState('');
  const [state, setState] = useState<ExtractState>('idle');
  const [result, setResult] = useState<ExtractionResponse | null>(null);
  const [error, setError] = useState('');
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [dragActive, setDragActive] = useState(false);

  const handleExtract = useCallback(async () => {
    if (!syllabusText.trim()) {
      setError('Please paste some syllabus text first.');
      setState('error');
      return;
    }

    setState('loading');
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: syllabusText }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${res.status})`);
      }

      const data: ExtractionResponse = await res.json();
      setResult(data);
      setSelectedRows(new Set(data.items.map((_, i) => i)));
      setState('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setState('error');
    }
  }, [syllabusText]);

  const handlePdfUpload = useCallback(async (file: File | undefined) => {
    if (!file) return;

    setState('loading');
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/extract-pdf', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${res.status})`);
      }

      const data: ExtractionResponse = await res.json();
      setResult(data);
      setSelectedRows(new Set(data.items.map((_, i) => i)));
      setState('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process PDF');
      setState('error');
    }
  }, []);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const files = e.dataTransfer?.files;
    if (files?.[0]) {
      handlePdfUpload(files[0]);
    }
  }, [handlePdfUpload]);

  const handleDeleteRow = useCallback((index: number) => {
    if (!result) return;
    setResult({
      ...result,
      items: result.items.filter((_, i) => i !== index),
    });
    setSelectedRows((prev) => {
      const next = new Set<number>();
      prev.forEach((i) => {
        if (i < index) next.add(i);
        if (i > index) next.add(i - 1);
      });
      return next;
    });
  }, [result]);

  const handleEditRow = useCallback((index: number, field: keyof DeadlineItem, value: string) => {
    if (!result) return;
    const items = [...result.items];
    items[index] = { ...items[index], [field]: value };
    setResult({ ...result, items });
  }, [result]);

  const toggleSelectRow = useCallback((index: number) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (!result) return;
    if (selectedRows.size === result.items.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(result.items.map((_, i) => i)));
    }
  }, [result, selectedRows]);

  const handleReset = useCallback(() => {
    setState('idle');
    setResult(null);
    setError('');
    setSyllabusText('');
    setSelectedRows(new Set());
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <button onClick={handleReset} className="text-2xl font-bold text-gray-900 hover:opacity-80 transition-opacity">
            <span className="text-blue-600">Course</span>Pilot
          </button>
          <span className="text-sm text-gray-500 hidden sm:block">
            Turn any syllabus into a calendar — in seconds
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Hero section — only show when idle */}
        {state === 'idle' && !result && (
          <section className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
              Never miss a deadline again
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Paste your course syllabus or upload a PDF. We&apos;ll extract every deadline
              and sync them to your Google Calendar — color-coded, with reminders.
            </p>
          </section>
        )}

        {/* Input Section */}
        <section className="bg-white rounded-xl shadow-sm border p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold">{result ? 'New Extraction' : 'Paste your syllabus'}</h3>
              {!result && (
                <p className="text-sm text-gray-500 mt-0.5">
                  Copy-paste syllabus text below, or upload a PDF file
                </p>
              )}
            </div>
            {result && (
              <button
                onClick={handleReset}
                className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
              >
                ← Start over
              </button>
            )}
          </div>

          <label htmlFor="syllabus-input" className="sr-only">Syllabus text input</label>
          <textarea
            id="syllabus-input"
            value={syllabusText}
            onChange={(e) => setSyllabusText(e.target.value)}
            placeholder={`Paste your course syllabus text here...\n\nExample:\nCS 101 - Introduction to Computer Science\nFall 2026\n\nAssignment 1: Variables & Data Types — Due September 15\nQuiz 1: Chapters 1-3 — September 22 (in-class)\nMidterm Exam — October 28\n...`}
            className="w-full h-56 p-4 border rounded-lg text-sm font-mono resize-y focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            aria-label="Syllabus text input"
          />

          {/* PDF Upload with drag & drop */}
          <div className="mt-4">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`p-4 border-2 border-dashed rounded-lg text-center transition-colors ${
                dragActive
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50/50'
              }`}
              role="button"
              tabIndex={0}
              aria-label="Upload PDF"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  document.getElementById('pdf-file-input')?.click();
                }
              }}
            >
              <label htmlFor="pdf-file-input" className="cursor-pointer">
                <p className="text-sm text-gray-600">
                  📄 <span className="font-medium">Upload a PDF</span> or drag & drop
                </p>
                <p className="text-xs text-gray-400 mt-1">Max 5MB, text-based PDFs only (scanned docs not supported)</p>
                <input
                  id="pdf-file-input"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => handlePdfUpload(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <button
              onClick={handleExtract}
              disabled={state === 'loading'}
              className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              {state === 'loading' ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Extracting...
                </span>
              ) : (
                'Extract Deadlines'
              )}
            </button>

            <span className="text-xs text-gray-500">
              Works with or without an API key
            </span>
          </div>

          {/* Error state */}
          {state === 'error' && error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm" role="alert">
              <strong className="font-medium">Error:</strong> {error}
            </div>
          )}
        </section>

        {/* Results Section */}
        {state === 'loading' && (
          <section className="bg-white rounded-xl shadow-sm border p-12 text-center" aria-label="Loading">
            <div className="animate-pulse space-y-4 max-w-md mx-auto">
              <div className="h-6 bg-gray-200 rounded w-2/3 mx-auto" />
              <div className="h-4 bg-gray-100 rounded w-1/2 mx-auto" />
              <div className="mt-6 space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-10 bg-gray-100 rounded" />
                ))}
              </div>
            </div>
            <p className="text-gray-500 mt-4">Parsing your syllabus...</p>
          </section>
        )}

        {result && result.items.length > 0 && (
          <section className="bg-white rounded-xl shadow-sm border" aria-label="Extracted deadlines">
            {/* Results Header */}
            <div className="p-6 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{result.course}</h2>
                <p className="text-sm text-gray-500">
                  {result.items.length} deadline{result.items.length !== 1 ? 's' : ''} found
                  {selectedRows.size > 0 && (
                    <span className="ml-1">— <span className="text-blue-600 font-medium">{selectedRows.size} selected</span></span>
                  )}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={toggleSelectAll}
                  className="text-sm px-3 py-1.5 border rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {selectedRows.size === result.items.length ? 'Deselect All' : 'Select All'}
                </button>
                <button
                  disabled={selectedRows.size === 0}
                  className="text-sm px-4 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                  title="Google Calendar sync coming in a future update"
                >
                  📅 Sync to Calendar
                </button>
              </div>
            </div>

            {/* Results Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm" role="table" aria-label="Extracted deadlines">
                <thead>
                  <tr className="bg-gray-50 text-left border-b">
                    <th className="p-3 w-10">
                      <input
                        type="checkbox"
                        checked={result.items.length > 0 && selectedRows.size === result.items.length}
                        onChange={toggleSelectAll}
                        className="rounded accent-blue-600"
                        aria-label="Select all rows"
                      />
                    </th>
                    <th className="p-3 font-medium text-gray-700">Title</th>
                    <th className="p-3 font-medium text-gray-700">Type</th>
                    <th className="p-3 font-medium text-gray-700">Due Date</th>
                    <th className="p-3 font-medium text-gray-700 hidden md:table-cell">Notes</th>
                    <th className="p-3 w-10"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((item, index) => (
                    <ResultRow
                      key={`${item.title}-${index}`}
                      item={item}
                      index={index}
                      selected={selectedRows.has(index)}
                      onToggleSelect={() => toggleSelectRow(index)}
                      onDelete={() => handleDeleteRow(index)}
                      onEdit={(field, value) => handleEditRow(index, field, value)}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer hint */}
            <div className="p-4 border-t text-xs text-gray-400 text-center">
              Click any cell to edit • Click ✕ to delete • Calendar sync available after sign-in
            </div>
          </section>
        )}

        {result && result.items.length === 0 && (
          <section className="bg-white rounded-xl shadow-sm border p-12 text-center" role="status">
            <p className="text-3xl mb-3">📋</p>
            <p className="text-gray-700 font-medium">No deadlines found</p>
            <p className="text-sm text-gray-500 mt-2">
              The text didn&apos;t contain recognizable deadlines. Try pasting more syllabus content.
            </p>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t mt-12">
        <div className="max-w-5xl mx-auto px-4 py-6 text-center text-sm text-gray-400">
          <p>CoursePilot — Built for students, by students.</p>
        </div>
      </footer>
    </div>
  );
}

// ---- Row Component ----

const TYPE_OPTIONS: ItemType[] = ['assignment', 'exam', 'quiz', 'project', 'reading', 'other'];

const BADGE_COLORS: Record<ItemType, string> = {
  assignment: 'bg-blue-100 text-blue-800',
  exam: 'bg-red-100 text-red-800',
  quiz: 'bg-yellow-100 text-yellow-800',
  project: 'bg-green-100 text-green-800',
  reading: 'bg-orange-100 text-orange-800',
  other: 'bg-purple-100 text-purple-800',
};

interface ResultRowProps {
  item: DeadlineItem;
  index: number;
  selected: boolean;
  onToggleSelect: () => void;
  onDelete: () => void;
  onEdit: (field: keyof DeadlineItem, value: string) => void;
}

function ResultRow({ item, index, selected, onToggleSelect, onDelete, onEdit }: ResultRowProps) {
  const [editing, setEditing] = useState<keyof DeadlineItem | null>(null);

  const formatDate = (dateStr: string) => {
    if (dateStr === 'unknown') return null;
    try {
      return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <tr
      className={`border-t transition-colors ${selected ? 'bg-blue-50/50' : 'hover:bg-gray-50'}`}
      role="row"
    >
      <td className="p-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="rounded accent-blue-600"
          aria-label={`Select "${item.title}"`}
        />
      </td>
      <td className="p-3 font-medium">
        {editing === 'title' ? (
          <input
            autoFocus
            defaultValue={item.title}
            onBlur={(e) => { onEdit('title', e.target.value); setEditing(null); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { onEdit('title', (e.target as HTMLInputElement).value); setEditing(null); }
              if (e.key === 'Escape') setEditing(null);
            }}
            className="w-full p-1 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            aria-label="Edit title"
          />
        ) : (
          <button
            className="text-left w-full cursor-pointer hover:bg-gray-100 px-1 py-0.5 rounded transition-colors"
            onClick={() => setEditing('title')}
            title="Click to edit"
            aria-label={`Title: ${item.title}. Click to edit.`}
          >
            {item.title}
          </button>
        )}
      </td>
      <td className="p-3">
        {editing === 'type' ? (
          <select
            autoFocus
            defaultValue={item.type}
            onChange={(e) => { onEdit('type', e.target.value); setEditing(null); }}
            onBlur={() => setEditing(null)}
            className="p-1 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            aria-label="Edit type"
          >
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>
        ) : (
          <button
            className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity ${BADGE_COLORS[item.type] || BADGE_COLORS.other}`}
            onClick={() => setEditing('type')}
            title="Click to change type"
            aria-label={`Type: ${item.type}. Click to change.`}
          >
            {item.type}
          </button>
        )}
      </td>
      <td className="p-3 whitespace-nowrap">
        {editing === 'dueDate' ? (
          <input
            autoFocus
            type="date"
            defaultValue={item.dueDate !== 'unknown' ? item.dueDate : ''}
            onBlur={(e) => { onEdit('dueDate', e.target.value || 'unknown'); setEditing(null); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { onEdit('dueDate', (e.target as HTMLInputElement).value || 'unknown'); setEditing(null); }
              if (e.key === 'Escape') setEditing(null);
            }}
            className="p-1 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            aria-label="Edit due date"
          />
        ) : (
          <button
            className="cursor-pointer hover:bg-gray-100 px-1 py-0.5 rounded transition-colors"
            onClick={() => setEditing('dueDate')}
            title="Click to edit date"
            aria-label={`Due date: ${item.dueDate}. Click to edit.`}
          >
            {formatDate(item.dueDate) ? (
              formatDate(item.dueDate)
            ) : (
              <span className="text-gray-400 italic">Unknown</span>
            )}
          </button>
        )}
      </td>
      <td className="p-3 text-gray-600 hidden md:table-cell">
        {editing === 'notes' ? (
          <input
            autoFocus
            defaultValue={item.notes}
            onBlur={(e) => { onEdit('notes', e.target.value); setEditing(null); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { onEdit('notes', (e.target as HTMLInputElement).value); setEditing(null); }
              if (e.key === 'Escape') setEditing(null);
            }}
            className="w-full p-1 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            aria-label="Edit notes"
          />
        ) : (
          <button
            className="text-left w-full cursor-pointer hover:bg-gray-100 px-1 py-0.5 rounded text-sm transition-colors"
            onClick={() => setEditing('notes')}
            title="Click to edit"
            aria-label={`Notes: ${item.notes || 'none'}. Click to edit.`}
          >
            {item.notes || <span className="text-gray-300">—</span>}
          </button>
        )}
      </td>
      <td className="p-3">
        <button
          onClick={onDelete}
          className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
          title="Delete row"
          aria-label={`Delete "${item.title}"`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </td>
    </tr>
  );
}

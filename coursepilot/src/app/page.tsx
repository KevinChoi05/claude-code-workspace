'use client';

import { useState, useCallback } from 'react';
import { ExtractionResponse, DeadlineItem } from '@/types';

type ExtractState = 'idle' | 'loading' | 'success' | 'error';

export default function HomePage() {
  const [syllabusText, setSyllabusText] = useState('');
  const [state, setState] = useState<ExtractState>('idle');
  const [result, setResult] = useState<ExtractionResponse | null>(null);
  const [error, setError] = useState('');
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());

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
      setSelectedRows(new Set(data.items.map((_, i) => i))); // select all by default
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            <span className="text-blue-600">Course</span>Pilot
          </h1>
          <span className="text-sm text-gray-500 hidden sm:block">
            Turn any syllabus into a calendar — in seconds
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Input Section */}
        <section className="bg-white rounded-xl shadow-sm border p-6 mb-8">
          <h2 className="text-lg font-semibold mb-1">Paste your syllabus</h2>
          <p className="text-sm text-gray-500 mb-4">
            Copy-paste syllabus text below and we&apos;ll extract every deadline.
          </p>

          <textarea
            value={syllabusText}
            onChange={(e) => setSyllabusText(e.target.value)}
            placeholder="Paste your course syllabus text here...&#10;&#10;Example:&#10;CS 101 - Introduction to Computer Science&#10;Fall 2026&#10;&#10;Assignment 1: Variables & Data Types — Due September 15&#10;Quiz 1: Chapters 1-3 — September 22 (in-class)&#10;Midterm Exam — October 28&#10;..."
            className="w-full h-64 p-4 border rounded-lg text-sm font-mono resize-y focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            aria-label="Syllabus text input"
          />

          {/* PDF Upload */}
          <div className="mt-4">
            <label className="block">
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => handlePdfUpload(e.target.files?.[0])}
                className="hidden"
              />
              <div className="p-4 border-2 border-dashed rounded-lg text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-colors">
                <p className="text-sm text-gray-600">
                  📄 <span className="font-medium">Upload a PDF</span> or drag & drop
                </p>
                <p className="text-xs text-gray-400 mt-1">Max 5MB, text-based PDFs only</p>
              </div>
            </label>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <button
              onClick={handleExtract}
              disabled={state === 'loading'}
              className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {state === 'loading' ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Extracting...
                </span>
              ) : (
                'Extract Deadlines'
              )}
            </button>

            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                Paste syllabus text then click Extract
              </span>
          </div>

          {/* Error state */}
          {state === 'error' && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm" role="alert">
              ⚠️ {error}
            </div>
          )}
        </section>

        {/* Results Section */}
        {state === 'loading' && (
          <section className="bg-white rounded-xl shadow-sm border p-12 text-center">
            <div className="animate-pulse space-y-4">
              <div className="h-6 bg-gray-200 rounded w-1/3 mx-auto" />
              <div className="h-32 bg-gray-100 rounded" />
            </div>
          </section>
        )}

        {result && result.items.length > 0 && (
          <section className="bg-white rounded-xl shadow-sm border">
            {/* Results Header */}
            <div className="p-6 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{result.course}</h2>
                <p className="text-sm text-gray-500">
                  {result.items.length} deadline{result.items.length !== 1 ? 's' : ''} found —{' '}
                  {selectedRows.size} selected for sync
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={toggleSelectAll}
                  className="text-sm px-3 py-1.5 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  {selectedRows.size === result.items.length ? 'Deselect All' : 'Select All'}
                </button>
                <button
                  disabled={selectedRows.size === 0}
                  className="text-sm px-4 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Sync to Google Calendar
                </button>
              </div>
            </div>

            {/* Results Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm" role="table">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    <th className="p-3 w-10">
                      <input
                        type="checkbox"
                        checked={selectedRows.size === result.items.length}
                        onChange={toggleSelectAll}
                        className="rounded"
                        aria-label="Select all rows"
                      />
                    </th>
                    <th className="p-3 font-medium text-gray-700">Course</th>
                    <th className="p-3 font-medium text-gray-700">Title</th>
                    <th className="p-3 font-medium text-gray-700">Type</th>
                    <th className="p-3 font-medium text-gray-700">Due Date</th>
                    <th className="p-3 font-medium text-gray-700">Notes</th>
                    <th className="p-3 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((item, index) => (
                    <ResultRow
                      key={index}
                      item={item}
                      course={result.course}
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
          </section>
        )}

        {result && result.items.length === 0 && (
          <section className="bg-white rounded-xl shadow-sm border p-12 text-center">
            <p className="text-gray-500">No deadlines could be extracted from the provided text.</p>
            <p className="text-sm text-gray-400 mt-2">Try pasting more syllabus content or check the format.</p>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t mt-12">
        <div className="max-w-5xl mx-auto px-4 py-6 text-center text-sm text-gray-400">
          CoursePilot — Never miss a deadline again.
        </div>
      </footer>
    </div>
  );
}

// ---- Row Component ----

interface ResultRowProps {
  item: DeadlineItem;
  course: string;
  index: number;
  selected: boolean;
  onToggleSelect: () => void;
  onDelete: () => void;
  onEdit: (field: keyof DeadlineItem, value: string) => void;
}

function ResultRow({ item, course, index, selected, onToggleSelect, onDelete, onEdit }: ResultRowProps) {
  const [editing, setEditing] = useState<keyof DeadlineItem | null>(null);

  const badgeColor: Record<string, string> = {
    assignment: 'bg-blue-100 text-blue-800',
    exam: 'bg-red-100 text-red-800',
    quiz: 'bg-yellow-100 text-yellow-800',
    project: 'bg-green-100 text-green-800',
    reading: 'bg-orange-100 text-orange-800',
    other: 'bg-purple-100 text-purple-800',
  };

  const typeOptions = ['assignment', 'exam', 'quiz', 'project', 'reading', 'other'];

  return (
    <tr className={`border-t hover:bg-gray-50 transition-colors ${selected ? 'bg-blue-50/50' : ''}`}>
      <td className="p-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="rounded"
          aria-label={`Select row ${index + 1}`}
        />
      </td>
      <td className="p-3 text-gray-600 max-w-[120px] truncate" title={course}>
        {course.split('–')[0].split('—')[0].trim().split(' ').slice(0, 2).join(' ')}
      </td>
      <td className="p-3">
        {editing === 'title' ? (
          <input
            autoFocus
            defaultValue={item.title}
            onBlur={(e) => { onEdit('title', e.target.value); setEditing(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { onEdit('title', (e.target as HTMLInputElement).value); setEditing(null); } }}
            className="w-full p-1 border rounded text-sm"
          />
        ) : (
          <span
            className="cursor-pointer hover:bg-gray-100 px-1 py-0.5 rounded"
            onClick={() => setEditing('title')}
            title="Click to edit"
          >
            {item.title}
          </span>
        )}
      </td>
      <td className="p-3">
        {editing === 'type' ? (
          <select
            autoFocus
            defaultValue={item.type}
            onChange={(e) => { onEdit('type', e.target.value); setEditing(null); }}
            onBlur={() => setEditing(null)}
            className="p-1 border rounded text-sm"
          >
            {typeOptions.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        ) : (
          <span
            className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer ${badgeColor[item.type] || badgeColor.other}`}
            onClick={() => setEditing('type')}
            title="Click to change type"
          >
            {item.type}
          </span>
        )}
      </td>
      <td className="p-3 whitespace-nowrap">
        {editing === 'dueDate' ? (
          <input
            autoFocus
            type="date"
            defaultValue={item.dueDate !== 'unknown' ? item.dueDate : ''}
            onBlur={(e) => { onEdit('dueDate', e.target.value || 'unknown'); setEditing(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { onEdit('dueDate', (e.target as HTMLInputElement).value || 'unknown'); setEditing(null); } }}
            className="p-1 border rounded text-sm"
          />
        ) : (
          <span
            className="cursor-pointer hover:bg-gray-100 px-1 py-0.5 rounded"
            onClick={() => setEditing('dueDate')}
            title="Click to edit date"
          >
            {item.dueDate === 'unknown' ? (
              <span className="text-gray-400 italic">Unknown</span>
            ) : (
              new Date(item.dueDate + 'T00:00:00').toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            )}
          </span>
        )}
      </td>
      <td className="p-3 text-gray-600 max-w-[200px]">
        {editing === 'notes' ? (
          <input
            autoFocus
            defaultValue={item.notes}
            onBlur={(e) => { onEdit('notes', e.target.value); setEditing(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { onEdit('notes', (e.target as HTMLInputElement).value); setEditing(null); } }}
            className="w-full p-1 border rounded text-sm"
          />
        ) : (
          <span
            className="cursor-pointer hover:bg-gray-100 px-1 py-0.5 rounded text-xs"
            onClick={() => setEditing('notes')}
            title="Click to edit"
          >
            {item.notes || <span className="text-gray-300">—</span>}
          </span>
        )}
      </td>
      <td className="p-3">
        <button
          onClick={onDelete}
          className="text-gray-400 hover:text-red-500 transition-colors"
          title="Delete row"
          aria-label={`Delete ${item.title}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </td>
    </tr>
  );
}

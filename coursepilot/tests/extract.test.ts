import { describe, it, expect } from 'vitest';
import { normalizeExtraction } from '../src/lib/extract';

describe('normalizeExtraction', () => {
  it('normalizes a valid AI response', () => {
    const raw = {
      course: 'CS 101 - Intro to Computer Science',
      items: [
        {
          title: 'Assignment 1',
          type: 'assignment',
          dueDate: '2026-09-15',
          notes: 'Submit via Gradescope',
        },
        {
          title: 'Midterm Exam',
          type: 'exam',
          dueDate: '2026-10-28',
          notes: 'Covers chapters 1-6',
        },
      ],
    };

    const result = normalizeExtraction(raw);
    expect(result.course).toBe('CS 101 - Intro to Computer Science');
    expect(result.items).toHaveLength(2);
    expect(result.items[0].title).toBe('Assignment 1');
    expect(result.items[0].type).toBe('assignment');
    expect(result.items[0].dueDate).toBe('2026-09-15');
    expect(result.items[1].type).toBe('exam');
  });

  it('handles JSON string responses (from OpenAI)', () => {
    const raw = JSON.stringify({
      course: 'Math 200',
      items: [
        { title: 'Homework 1', type: 'assignment', dueDate: '2026-09-10', notes: '' },
      ],
    });

    const result = normalizeExtraction(raw);
    expect(result.course).toBe('Math 200');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].title).toBe('Homework 1');
  });

  it('strips markdown code fences from AI responses', () => {
    const raw = '```json\n{"course":"PHY 101","items":[{"title":"Lab 1","type":"assignment","dueDate":"2026-09-05","notes":"Bring goggles"}]}\n```';

    const result = normalizeExtraction(raw);
    expect(result.course).toBe('PHY 101');
    expect(result.items[0].title).toBe('Lab 1');
  });

  it('normalizes type variations', () => {
    const raw = {
      course: 'Test',
      items: [
        { title: 'HW', type: 'homework', dueDate: '2026-09-01', notes: '' },
        { title: 'Test', type: 'midterm', dueDate: '2026-10-01', notes: '' },
        { title: 'Lab', type: 'lab', dueDate: '2026-09-15', notes: '' },
        { title: 'Essay', type: 'essay', dueDate: '2026-11-01', notes: '' },
        { title: 'Random', type: 'something-weird', dueDate: '2026-09-20', notes: '' },
      ],
    };

    const result = normalizeExtraction(raw);
    expect(result.items[0].type).toBe('assignment'); // homework -> assignment
    expect(result.items[1].type).toBe('exam');       // midterm -> exam
    expect(result.items[2].type).toBe('assignment'); // lab -> assignment
    expect(result.items[3].type).toBe('assignment'); // essay -> assignment
    expect(result.items[4].type).toBe('other');       // unknown -> other
  });

  it('normalizes date formats', () => {
    const raw = {
      course: 'Test',
      items: [
        { title: 'A', type: 'assignment', dueDate: '2026-09-15', notes: '' },
        { title: 'B', type: 'exam', dueDate: 'September 15, 2026', notes: '' },
        { title: 'C', type: 'quiz', dueDate: 'unknown', notes: '' },
        { title: 'D', type: 'quiz', dueDate: 'TBD', notes: '' },
        { title: 'E', type: 'quiz', dueDate: '', notes: '' },
      ],
    };

    const result = normalizeExtraction(raw);
    expect(result.items[0].dueDate).toBe('2026-09-15');
    expect(result.items[1].dueDate).toBe('2026-09-15');
    expect(result.items[2].dueDate).toBe('unknown');
    expect(result.items[3].dueDate).toBe('unknown');
    expect(result.items[4].dueDate).toBe('unknown');
  });

  it('returns empty result for invalid input', () => {
    expect(normalizeExtraction(null).items).toHaveLength(0);
    expect(normalizeExtraction(undefined).items).toHaveLength(0);
    expect(normalizeExtraction('not json at all').items).toHaveLength(0);
    expect(normalizeExtraction(42).items).toHaveLength(0);
  });

  it('handles missing course name', () => {
    const raw = {
      items: [
        { title: 'Assignment 1', type: 'assignment', dueDate: '2026-09-15', notes: '' },
      ],
    };

    const result = normalizeExtraction(raw);
    expect(result.course).toBe('Unknown Course');
  });

  it('handles missing or empty items array', () => {
    const result1 = normalizeExtraction({ course: 'Math 101' });
    expect(result1.items).toHaveLength(0);

    const result2 = normalizeExtraction({ course: 'Math 101', items: [] });
    expect(result2.items).toHaveLength(0);

    const result3 = normalizeExtraction({ course: 'Math 101', items: 'not an array' });
    expect(result3.items).toHaveLength(0);
  });

  it('trims whitespace from strings', () => {
    const raw = {
      course: '  CS 101  ',
      items: [
        { title: '  Assignment 1  ', type: '  assignment  ', dueDate: '  2026-09-15  ', notes: '  Notes  ' },
      ],
    };

    const result = normalizeExtraction(raw);
    expect(result.course).toBe('CS 101');
    expect(result.items[0].title).toBe('Assignment 1');
    expect(result.items[0].type).toBe('assignment');
    expect(result.items[0].dueDate).toBe('2026-09-15');
    expect(result.items[0].notes).toBe('Notes');
  });
});

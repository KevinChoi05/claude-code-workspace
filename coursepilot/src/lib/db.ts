import { createClient, Client } from '@libsql/client';

let client: Client | null = null;

export function getDb(): Client {
  if (client) return client;

  const url = process.env.DATABASE_URL || 'file:local.db';

  client = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

  return client;
}

// Schema initialization — call this on first request or in a setup script
export async function initDb(): Promise<void> {
  const db = getDb();

  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT,
      image TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      calendar_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS deadlines (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'other',
      due_date TEXT NOT NULL DEFAULT 'unknown',
      notes TEXT DEFAULT '',
      google_event_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_courses_user ON courses(user_id);
    CREATE INDEX IF NOT EXISTS idx_deadlines_course ON deadlines(course_id);
  `);
}

// --- User operations ---

export interface User {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  created_at: string;
}

export async function upsertUser(data: {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
}): Promise<User> {
  const db = getDb();
  await db.execute({
    sql: `INSERT INTO users (id, email, name, image)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            email = excluded.email,
            name = COALESCE(excluded.name, users.name),
            image = COALESCE(excluded.image, users.image),
            updated_at = datetime('now')`,
    args: [data.id, data.email, data.name || null, data.image || null],
  });

  const result = await db.execute({
    sql: 'SELECT * FROM users WHERE id = ?',
    args: [data.id],
  });

  return result.rows[0] as unknown as User;
}

// --- Course operations ---

export interface Course {
  id: string;
  user_id: string;
  name: string;
  calendar_id: string | null;
  created_at: string;
  deadline_count?: number;
}

export async function createCourse(userId: string, name: string): Promise<Course> {
  const db = getDb();
  const id = crypto.randomUUID();

  await db.execute({
    sql: 'INSERT INTO courses (id, user_id, name) VALUES (?, ?, ?)',
    args: [id, userId, name],
  });

  return {
    id,
    user_id: userId,
    name,
    calendar_id: null,
    created_at: new Date().toISOString(),
  };
}

export async function getCoursesForUser(userId: string): Promise<Course[]> {
  const db = getDb();
  const result = await db.execute({
    sql: `SELECT c.*, COUNT(d.id) as deadline_count
          FROM courses c
          LEFT JOIN deadlines d ON d.course_id = c.id
          WHERE c.user_id = ?
          GROUP BY c.id
          ORDER BY c.created_at DESC`,
    args: [userId],
  });

  return result.rows as unknown as Course[];
}

export async function updateCourseCalendarId(courseId: string, calendarId: string): Promise<void> {
  const db = getDb();
  await db.execute({
    sql: "UPDATE courses SET calendar_id = ?, updated_at = datetime('now') WHERE id = ?",
    args: [calendarId, courseId],
  });
}

export async function deleteCourse(courseId: string): Promise<void> {
  const db = getDb();
  await db.execute({
    sql: 'DELETE FROM deadlines WHERE course_id = ?',
    args: [courseId],
  });
  await db.execute({
    sql: 'DELETE FROM courses WHERE id = ?',
    args: [courseId],
  });
}

// --- Deadline operations ---

export interface Deadline {
  id: string;
  course_id: string;
  title: string;
  type: string;
  due_date: string;
  notes: string;
  google_event_id: string | null;
  created_at: string;
}

export async function saveDeadlines(
  courseId: string,
  items: Array<{ title: string; type: string; dueDate: string; notes: string }>
): Promise<Deadline[]> {
  const db = getDb();
  const deadlines: Deadline[] = [];

  for (const item of items) {
    const id = crypto.randomUUID();
    await db.execute({
      sql: 'INSERT INTO deadlines (id, course_id, title, type, due_date, notes) VALUES (?, ?, ?, ?, ?, ?)',
      args: [id, courseId, item.title, item.type, item.dueDate, item.notes],
    });
    deadlines.push({
      id,
      course_id: courseId,
      title: item.title,
      type: item.type,
      due_date: item.dueDate,
      notes: item.notes,
      google_event_id: null,
      created_at: new Date().toISOString(),
    });
  }

  return deadlines;
}

export async function getDeadlinesForCourse(courseId: string): Promise<Deadline[]> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM deadlines WHERE course_id = ? ORDER BY due_date ASC',
    args: [courseId],
  });
  return result.rows as unknown as Deadline[];
}

export async function updateDeadlineEventId(deadlineId: string, eventId: string): Promise<void> {
  const db = getDb();
  await db.execute({
    sql: "UPDATE deadlines SET google_event_id = ?, updated_at = datetime('now') WHERE id = ?",
    args: [eventId, deadlineId],
  });
}

'use client';

import { useState, useEffect } from 'react';

interface Course {
  id: string;
  name: string;
  calendar_id: string | null;
  created_at: string;
  deadline_count: number;
}

interface DashboardData {
  courses: Course[];
  isAuthenticated: boolean;
  user?: {
    name: string | null;
    email: string | null;
    image: string | null;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch('/api/courses');
        if (!res.ok) throw new Error('Failed to load courses');
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <Header />
        <main className="max-w-5xl mx-auto px-4 py-12 text-center">
          <div className="animate-pulse space-y-4 max-w-md mx-auto">
            <div className="h-8 bg-gray-200 rounded w-1/2 mx-auto" />
            <div className="h-40 bg-gray-100 rounded" />
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <Header />
        <main className="max-w-5xl mx-auto px-4 py-12">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700" role="alert">
            ⚠️ {error}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Header user={data?.user} />

      <main className="max-w-5xl mx-auto px-4 py-8">
        {!data?.isAuthenticated ? (
          <section className="bg-white rounded-xl shadow-sm border p-8 text-center">
            <h2 className="text-2xl font-bold mb-3">Welcome to CoursePilot</h2>
            <p className="text-gray-600 mb-6">
              Sign in with Google to save your courses and sync deadlines to Google Calendar.
            </p>
            <a
              href="/api/auth/signin/google"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Sign in with Google
            </a>
          </section>
        ) : (
          <>
            {/* User greeting */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900">
                Welcome back, {data.user?.name?.split(' ')[0] || 'Student'}
              </h2>
              <p className="text-gray-500 mt-1">Your saved courses and deadlines</p>
            </section>

            {/* Courses grid */}
            {data.courses.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            ) : (
              <section className="bg-white rounded-xl shadow-sm border p-8 text-center">
                <p className="text-3xl mb-3">📚</p>
                <p className="text-gray-700 font-medium">No courses yet</p>
                <p className="text-sm text-gray-500 mt-2">
                  Go to the home page, extract some deadlines, and save them here.
                </p>
                <a
                  href="/"
                  className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Extract Deadlines
                </a>
              </section>
            )}
          </>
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

function Header({ user }: { user?: DashboardData['user'] }) {
  return (
    <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
        <a href="/" className="text-2xl font-bold text-gray-900 hover:opacity-80 transition-opacity">
          <span className="text-blue-600">Course</span>Pilot
        </a>
        <div className="flex items-center gap-4">
          {user ? (
            <>
              {user.image && (
                <img src={user.image} alt="" className="w-8 h-8 rounded-full" />
              )}
              <span className="text-sm text-gray-700 hidden sm:block">{user.name}</span>
              <a
                href="/api/auth/signout"
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Sign out
              </a>
            </>
          ) : (
            <a
              href="/api/auth/signin/google"
              className="text-sm px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Sign in
            </a>
          )}
        </div>
      </div>
    </header>
  );
}

function CourseCard({ course }: { course: Course }) {
  const date = new Date(course.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="bg-white rounded-lg shadow-sm border p-5 hover:shadow-md transition-shadow">
      <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2" title={course.name}>
        {course.name}
      </h3>
      <div className="flex items-center gap-3 text-sm text-gray-500">
        <span>{course.deadline_count || 0} deadlines</span>
        <span>•</span>
        <span>{date}</span>
      </div>
      {course.calendar_id && (
        <div className="mt-2">
          <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
            ✓ Synced to Calendar
          </span>
        </div>
      )}
    </div>
  );
}

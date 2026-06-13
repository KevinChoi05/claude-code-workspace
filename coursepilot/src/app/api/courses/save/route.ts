import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { initDb, saveDeadlines, type Deadline } from '@/lib/db';

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.user?.email) {
    return NextResponse.json(
      { error: 'Not authenticated. Sign in to save courses.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { courseId, items } = body as {
      courseId: string;
      items: Array<{ title: string; type: string; dueDate: string; notes: string }>;
    };

    if (!courseId || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: 'Missing courseId or items.' },
        { status: 400 }
      );
    }

    await initDb();
    const deadlines = await saveDeadlines(courseId, items);

    return NextResponse.json({ deadlines });
  } catch (error) {
    console.error('Save deadlines error:', error);
    return NextResponse.json(
      { error: 'Failed to save deadlines.' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { syncToGoogleCalendar, isGoogleCalendarConfigured } from '@/lib/google-calendar';

interface SyncRequestItem {
  id: string;
  title: string;
  type: string;
  dueDate: string;
  notes: string;
}

export async function POST(request: NextRequest) {
  // Check if Google Calendar is configured
  if (!isGoogleCalendarConfigured()) {
    return NextResponse.json(
      { error: 'Google Calendar integration is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables.' },
      { status: 503 }
    );
  }

  // Check authentication
  const session = await auth();
  if (!session?.accessToken) {
    return NextResponse.json(
      { error: 'Not authenticated. Please sign in with Google first.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { course, items, existingEventIds } = body as {
      course?: string;
      items?: SyncRequestItem[];
      existingEventIds?: Record<string, string>;
    };

    if (!course || typeof course !== 'string') {
      return NextResponse.json(
        { error: 'Missing "course" field.' },
        { status: 400 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'No items to sync.' },
        { status: 400 }
      );
    }

    // Validate items
    const validItems = items
      .filter(
        (item) =>
          item.title &&
          typeof item.title === 'string' &&
          item.dueDate &&
          typeof item.dueDate === 'string' &&
          item.id &&
          typeof item.id === 'string'
      )
      .map((item) => ({
        ...item,
        type: item.type as 'assignment' | 'exam' | 'quiz' | 'project' | 'reading' | 'other',
      }));

    if (validItems.length === 0) {
      return NextResponse.json(
        { error: 'No valid items to sync.' },
        { status: 400 }
      );
    }

    const result = await syncToGoogleCalendar(
      session.accessToken,
      course,
      validItems,
      existingEventIds || {}
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('Calendar sync error:', error);
    return NextResponse.json(
      { error: 'Failed to sync to Google Calendar.' },
      { status: 500 }
    );
  }
}

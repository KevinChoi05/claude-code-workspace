import { google, calendar_v3 } from 'googleapis';
import { DeadlineItem, ItemType } from '@/types';

// Google Calendar color IDs mapped to our item types
const GOOGLE_CALENDAR_COLOR_MAP: Record<ItemType, string> = {
  assignment: '5',
  exam: '11',
  quiz: '10',
  project: '2',
  reading: '6',
  other: '7',
};

function getCalendarClient(accessToken: string): calendar_v3.Calendar {
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });
  return google.calendar({ version: 'v3', auth: oauth2Client });
}

interface SyncItem {
  id: string;
  title: string;
  type: ItemType;
  dueDate: string;
  notes: string;
}

interface SyncResult {
  success: boolean;
  calendarId?: string;
  synced: number;
  errors: string[];
  eventIds: Record<string, string>; // item.id -> google eventId
}

/**
 * Create or find a dedicated calendar for a course.
 */
async function getOrCreateCourseCalendar(
  calendar: calendar_v3.Calendar,
  courseName: string
): Promise<string> {
  try {
    // Try to find existing calendar
    const list = await calendar.calendarList.list();
    const existing = list.data.items?.find(
      (cal) => cal.summary?.includes(`[CoursePilot] ${courseName}`)
    );

    if (existing?.id) {
      return existing.id;
    }

    // Create a new calendar
    const created = await calendar.calendars.insert({
      requestBody: {
        summary: `[CoursePilot] ${courseName}`,
        description: `Deadlines for ${courseName} — created by CoursePilot`,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
      },
    });

    return created.data.id || 'primary';
  } catch (error) {
    console.error('Calendar creation error:', error);
    return 'primary'; // Fallback to primary calendar
  }
}

/**
 * Sync deadline items to Google Calendar.
 * - Creates events for new items
 * - Updates existing events if eventIds are provided
 * - Adds reminders and color-coding
 */
export async function syncToGoogleCalendar(
  accessToken: string,
  courseName: string,
  items: SyncItem[],
  existingEventIds: Record<string, string> = {}
): Promise<SyncResult> {
  const calendar = getCalendarClient(accessToken);
  const errors: string[] = [];
  const eventIds: Record<string, string> = { ...existingEventIds };
  let synced = 0;

  try {
    // Get or create course calendar
    const calendarId = await getOrCreateCourseCalendar(calendar, courseName);

    // Process each item
    for (const item of items) {
      if (item.dueDate === 'unknown') {
        errors.push(`Skipped "${item.title}" — no due date`);
        continue;
      }

      try {
        const colorId = GOOGLE_CALENDAR_COLOR_MAP[item.type] || '1';
        const existingEventId = eventIds[item.id];

        // Build event
        const event: calendar_v3.Schema$Event = {
          summary: `[${item.type.toUpperCase()}] ${item.title}`,
          description: item.notes
            ? `${item.notes}\n\n— Created by CoursePilot`
            : 'Created by CoursePilot',
          start: {
            date: item.dueDate,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
          },
          end: {
            date: item.dueDate, // All-day event
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
          },
          colorId,
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'popup', minutes: 60 * 24 },     // 1 day before
              { method: 'popup', minutes: 60 * 24 * 3 },   // 3 days before
              { method: 'popup', minutes: 60 },              // 1 hour before (morning of)
            ],
          },
        };

        if (existingEventId) {
          // Update existing event
          await calendar.events.update({
            calendarId,
            eventId: existingEventId,
            requestBody: event,
          });
        } else {
          // Create new event
          const created = await calendar.events.insert({
            calendarId,
            requestBody: event,
          });
          if (created.data.id) {
            eventIds[item.id] = created.data.id;
          }
        }

        synced++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        errors.push(`Failed to sync "${item.title}": ${msg}`);
      }
    }

    return {
      success: errors.length === 0,
      calendarId,
      synced,
      errors,
      eventIds,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      synced,
      errors: [`Calendar sync failed: ${msg}`],
      eventIds,
    };
  }
}

/**
 * Check if Google Calendar is configured (credentials present).
 */
export function isGoogleCalendarConfigured(): boolean {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

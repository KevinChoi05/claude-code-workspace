import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { initDb, getCoursesForUser, upsertUser, type Course } from '@/lib/db';

export async function GET() {
  const session = await auth();

  if (!session?.user?.email) {
    return NextResponse.json({ courses: [], isAuthenticated: false });
  }

  try {
    await initDb();

    // Ensure user exists in DB
    const user = await upsertUser({
      id: session.user.id || session.user.email,
      email: session.user.email,
      name: session.user.name,
      image: session.user.image,
    });

    const courses = await getCoursesForUser(user.id);

    return NextResponse.json({
      courses,
      isAuthenticated: true,
      user: {
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      },
    });
  } catch (error) {
    console.error('Courses API error:', error);
    return NextResponse.json(
      { error: 'Failed to load courses.' },
      { status: 500 }
    );
  }
}

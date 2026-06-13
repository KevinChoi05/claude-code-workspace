import { NextRequest, NextResponse } from 'next/server';
import { extractDeadlines } from '@/lib/extract';
import { checkRateLimit, getClientIp, EXTRACT_RATE_LIMIT } from '@/lib/rate-limit';

const MAX_TEXT_LENGTH = 100_000; // 100KB max input

export async function POST(request: NextRequest) {
  // Rate limiting
  const clientIp = getClientIp(request.headers);
  const rateLimit = checkRateLimit(`extract:${clientIp}`, EXTRACT_RATE_LIMIT);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute and try again.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(rateLimit.resetMs / 1000)),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.ceil((Date.now() + rateLimit.resetMs) / 1000)),
        },
      }
    );
  }

  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid JSON body. Send { "text": "..." } in the request body.' },
        { status: 400 }
      );
    }

    const { text } = body as { text?: unknown };

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid "text" field. Provide syllabus text as a string.' },
        { status: 400 }
      );
    }

    if (text.trim().length === 0) {
      return NextResponse.json(
        { error: 'Text cannot be empty.' },
        { status: 400 }
      );
    }

    if (text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: `Text too long. Maximum ${MAX_TEXT_LENGTH.toLocaleString()} characters allowed.` },
        { status: 413 }
      );
    }

    const result = await extractDeadlines(text);

    return NextResponse.json(result, {
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining),
      },
    });
  } catch (error) {
    console.error('Extract API error:', error);
    return NextResponse.json(
      { error: 'Internal server error.' },
      { status: 500 }
    );
  }
}

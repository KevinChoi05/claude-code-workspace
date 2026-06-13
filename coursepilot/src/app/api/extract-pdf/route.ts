import { NextRequest, NextResponse } from 'next/server';
import { parsePdf } from '@/lib/pdf';
import { extractDeadlines } from '@/lib/extract';
import { checkRateLimit, getClientIp, PDF_RATE_LIMIT } from '@/lib/rate-limit';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  // Rate limiting
  const clientIp = getClientIp(request.headers);
  const rateLimit = checkRateLimit(`pdf:${clientIp}`, PDF_RATE_LIMIT);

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
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file uploaded. Please attach a PDF file.' },
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload a PDF file.' },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB.` },
        { status: 413 }
      );
    }

    // Validate minimum file size (PDFs should be at least a few hundred bytes)
    if (file.size < 100) {
      return NextResponse.json(
        { error: 'File too small to be a valid PDF.' },
        { status: 400 }
      );
    }

    // Read file into buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse PDF
    const pdfResult = await parsePdf(buffer, file.type);

    if (!pdfResult.success) {
      return NextResponse.json(
        { error: pdfResult.error },
        { status: 400 }
      );
    }

    // Extract deadlines from PDF text
    const result = await extractDeadlines(pdfResult.text);

    return NextResponse.json(result, {
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining),
      },
    });
  } catch (error) {
    console.error('Extract PDF API error:', error);
    return NextResponse.json(
      { error: 'Internal server error while processing PDF.' },
      { status: 500 }
    );
  }
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const PdfParser = require('pdf2json');

const MAX_PDF_SIZE = 5 * 1024 * 1024; // 5MB
const MIN_TEXT_LENGTH = 50; // Minimum extracted text chars to consider valid

interface PdfSuccess {
  success: true;
  text: string;
  numPages: number;
}

interface PdfError {
  success: false;
  error: string;
}

type PdfResult = PdfSuccess | PdfError;

/**
 * Extract text from a PDF buffer using pdf2json.
 * Returns the text content or an error message.
 */
export async function parsePdf(buffer: Buffer, mimeType?: string): Promise<PdfResult> {
  // Validate it's actually a PDF
  if (mimeType && !mimeType.includes('pdf')) {
    return { success: false, error: 'File is not a PDF. Please upload a PDF file.' };
  }

  // Check magic bytes for PDF
  if (buffer.length < 5 || buffer.toString('utf-8', 0, 5) !== '%PDF-') {
    return { success: false, error: 'File does not appear to be a valid PDF.' };
  }

  // Check file size
  if (buffer.length > MAX_PDF_SIZE) {
    return { success: false, error: `PDF too large. Maximum size is ${MAX_PDF_SIZE / 1024 / 1024}MB.` };
  }

  try {
    const pdfParser = new PdfParser();

    return new Promise<PdfResult>((resolve) => {
      pdfParser.on('pdfParser_dataError', (err: { parserError: string }) => {
        console.error('PDF parse error:', err.parserError);
        resolve({
          success: false,
          error: 'Failed to parse PDF. The file may be corrupted, password-protected, or a scanned document.',
        });
      });

      pdfParser.on('pdfParser_dataReady', (pdfData: {
        Pages: Array<{
          Texts: Array<{
            R: Array<{ T: string }>;
          }>;
        }>;
      }) => {
        try {
          // Extract text from all pages
          const pages = pdfData.Pages || [];
          const textParts: string[] = [];

          for (const page of pages) {
            const pageTexts = page.Texts || [];
            for (const textItem of pageTexts) {
              const runs = textItem.R || [];
              for (const run of runs) {
                if (run.T) {
                  // pdf2json URL-encodes text, so decode it
                  textParts.push(decodeURIComponent(run.T));
                }
              }
              textParts.push(' ');
            }
            textParts.push('\n');
          }

          const text = textParts.join('').trim();

          // Check if we got meaningful text (scanned PDFs often have very little)
          if (!text || text.length < MIN_TEXT_LENGTH) {
            resolve({
              success: false,
              error: 'Could not extract enough text from this PDF. It may be a scanned document — try pasting the text directly instead.',
            });
            return;
          }

          resolve({
            success: true,
            text,
            numPages: pages.length,
          });
        } catch (err) {
          console.error('PDF text extraction error:', err);
          resolve({
            success: false,
            error: 'Failed to extract text from PDF.',
          });
        }
      });

      pdfParser.loadPDFBuffer(buffer);
    });
  } catch (err) {
    console.error('PDF parse error:', err);
    return {
      success: false,
      error: 'Failed to parse PDF. The file may be corrupted or password-protected.',
    };
  }
}

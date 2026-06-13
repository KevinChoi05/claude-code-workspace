import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CoursePilot — Syllabus to Calendar',
  description: 'Turn any course syllabus into a Google Calendar in seconds. Paste text, extract deadlines, sync to calendar.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

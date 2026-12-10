import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CardScan',
  description: 'Scan and save office and student ID cards.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

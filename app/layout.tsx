import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { MemberHeader } from '../components/member-header';
import './globals.css';

export const metadata: Metadata = { title: 'Member benefits' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MemberHeader />
        {children}
      </body>
    </html>
  );
}

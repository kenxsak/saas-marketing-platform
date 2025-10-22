
import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { CurrencyProvider } from '@/contexts/currency-context';
import { AuthProvider } from '@/contexts/auth-context';
import AuthGuard from '@/components/auth/auth-guard';

const geistSans = GeistSans;

export const metadata: Metadata = {
  title: 'OmniFlow - Business Automation',
  description: 'Your All-in-One Business Automation Platform, powered by AI.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} font-sans antialiased`}>
        {/* The top-level layout only sets up the providers. 
            AuthGuard will decide whether to render the AppShell or just the children. */}
        <AuthProvider>
          <CurrencyProvider>
            <AuthGuard>
              {children}
            </AuthGuard>
            <Toaster />
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

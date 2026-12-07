import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import ResumeBackground from '@/components/layout/ResumeBackground';
import PageTransition from '@/components/layout/PageTransition';

export const metadata = {
  title: 'AI Resume Analyzer',
  description: 'Bulk resume parsing, candidate screening, and structured Excel report generation',
  icons: {
    icon: '/logo.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="font-sans antialiased bg-[#fafafa] text-[#171717] selection:bg-[#2563eb] selection:text-white min-h-screen relative"
        suppressHydrationWarning
      >
        <ResumeBackground />
        <div className="relative z-10 min-h-screen">
          <AuthProvider>
            <PageTransition>{children}</PageTransition>
          </AuthProvider>
        </div>
      </body>
    </html>
  );
}

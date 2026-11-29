import { Toaster } from 'sonner';
import { AuthProvider } from '@/lib/auth';
import { LayoutShell } from '@/components/LayoutShell';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import './globals.css';

export const metadata = {
  title: 'Sahara — Verified aid, closer to people',
  description: 'Report, verify, and coordinate humanitarian cases with trusted organizations.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthProvider>
          <LayoutShell>{children}</LayoutShell>
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </body>
    </html>
  );
}
